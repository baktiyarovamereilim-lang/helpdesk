
import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { TicketCategory, TicketPriority, TicketStatus } from '@prisma/client';
import { notifyTicketUpdate } from '../sockets/chat.handler.js';
import fs from 'fs';
import path from 'path';
import { ENV } from '../config/env.js';

export async function getTickets(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const {
      status,
      priority,
      category,
      companyId,
      assignedToMe,
      search,
      page = '1',
      limit = '20',
    } = req.query;

    const whereClause: any = {};

    if (user.role === 'CLIENT') {
      whereClause.companyId = user.companyId;
    } else {
      if (companyId) {
        whereClause.companyId = String(companyId);
      }
      if (user.role === 'DEVELOPER' && assignedToMe === 'true') {
        whereClause.assignedDeveloperId = user.userId;
      }
    }

    if (status && status !== 'ALL') {
      whereClause.status = status as TicketStatus;
    }
    if (priority && priority !== 'ALL') {
      whereClause.priority = priority as TicketPriority;
    }
    if (category && category !== 'ALL') {
      whereClause.category = category as TicketCategory;
    }

    if (search) {
      const q = String(search).trim();
      whereClause.OR = [
        { id: { contains: q, mode: 'insensitive' } },
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { company: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const pageNum = parseInt(String(page), 10) || 1;
    const limitNum = parseInt(String(limit), 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [tickets, totalCount] = await Promise.all([
      prisma.ticket.findMany({
        where: whereClause,
        include: {
          company: { select: { id: true, name: true } },
          client: { select: { id: true, fullName: true, email: true } },
          assignedDeveloper: { select: { id: true, fullName: true, email: true } },
          _count: { select: { messages: true, attachments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
      }),
      prisma.ticket.count({ where: whereClause }),
    ]);

    res.json({
      success: true,
      data: tickets,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limitNum),
      },
    });
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ success: false, message: 'Ошибка загрузки заявок' });
  }
}

export async function getTicketById(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    const ticketId = String(req.params.ticketId);

    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        company: true,
        client: { select: { id: true, fullName: true, email: true, phone: true } },
        assignedDeveloper: { select: { id: true, fullName: true, email: true } },
        attachments: true,
        messages: {
          include: {
            sender: { select: { id: true, fullName: true, role: true, avatarUrl: true } },
            attachments: true,
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      res.status(404).json({ success: false, message: 'Заявка не найдена' });
      return;
    }

    if (user.role === 'CLIENT' && ticket.companyId !== user.companyId) {
      res.status(403).json({ success: false, message: 'Доступ к заявке другой организации запрещён' });
      return;
    }

    const filteredMessages = user.role === 'CLIENT'
      ? ticket.messages.filter((m: any) => !m.isInternal)
      : ticket.messages;

    res.json({
      success: true,
      data: {
        ...ticket,
        messages: filteredMessages,
      },
    });
  } catch (error) {
    console.error('Error fetching ticket by id:', error);
    res.status(500).json({ success: false, message: 'Ошибка получения деталей заявки' });
  }
}

export async function createTicket(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const {
      title,
      description,
      category = 'ONEC_ERROR',
      priority = 'MEDIUM',
      companyId,
    } = req.body;

    if (!title || !description) {
      res.status(400).json({ success: false, message: 'Укажите тему и описание проблемы' });
      return;
    }

    let targetCompanyId = user.companyId;

    if (user.role !== 'CLIENT') {
      targetCompanyId = companyId || user.companyId;
    }

    if (!targetCompanyId) {
      res.status(400).json({ success: false, message: 'Не указана компания для заявки' });
      return;
    }

    const ticketCount = await prisma.ticket.count();
    const ticketId = `ALS-${1000 + ticketCount + 1}`;

    const newTicket = await prisma.ticket.create({
      data: {
        id: ticketId,
        title: title.trim(),
        description: description.trim(),
        category: category as TicketCategory,
        priority: priority as TicketPriority,
        status: TicketStatus.NEW,
        companyId: targetCompanyId,
        clientId: user.userId,
      },
      include: {
        company: true,
        client: { select: { id: true, fullName: true, email: true } },
      },
    });

    notifyTicketUpdate(newTicket.id, 'TICKET_CREATED', newTicket);

    res.status(201).json({
      success: true,
      message: 'Заявка успешно зарегистрирована',
      data: newTicket,
    });
  } catch (error) {
    console.error('Error creating ticket:', error);
    res.status(500).json({ success: false, message: 'Ошибка создания заявки' });
  }
}

export async function updateTicketStatus(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    const ticketId = String(req.params.ticketId);
    const { status, resolutionSummary } = req.body;

    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket) {
      res.status(404).json({ success: false, message: 'Заявка не найдена' });
      return;
    }

    if (user.role === 'CLIENT') {
      if (ticket.companyId !== user.companyId) {
        res.status(403).json({ success: false, message: 'Запрещено' });
        return;
      }
      if (status !== 'CLOSED') {
        res.status(403).json({
          success: false,
          message: 'Клиенты могут только закрывать подтверждённые заявки',
        });
        return;
      }
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        status: status as TicketStatus,
        resolutionSummary: resolutionSummary || ticket.resolutionSummary,
        closedAt: (status === 'RESOLVED' || status === 'CLOSED') ? new Date() : null,
      },
      include: {
        company: true,
        client: { select: { id: true, fullName: true } },
        assignedDeveloper: { select: { id: true, fullName: true } },
      },
    });

    notifyTicketUpdate(ticketId, 'STATUS_CHANGED', updated);

    res.json({
      success: true,
      message: `Статус заявки изменён на "${status}"`,
      data: updated,
    });
  } catch (error) {
    console.error('Error updating ticket status:', error);
    res.status(500).json({ success: false, message: 'Ошибка обновления статуса' });
  }
}

export async function assignDeveloper(req: Request, res: Response): Promise<void> {
  try {
    const ticketId = String(req.params.ticketId);
    const { developerId } = req.body;

    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) {
      res.status(404).json({ success: false, message: 'Заявка не найдена' });
      return;
    }

    const updated = await prisma.ticket.update({
      where: { id: ticketId },
      data: {
        assignedDeveloperId: developerId ? String(developerId) : null,
        status: developerId && ticket.status === 'NEW' ? 'ACCEPTED' : ticket.status,
      },
      include: {
        assignedDeveloper: { select: { id: true, fullName: true } },
      },
    });

    notifyTicketUpdate(ticketId, 'DEVELOPER_ASSIGNED', updated);

    res.json({
      success: true,
      message: 'Исполнитель назначен',
      data: updated,
    });
  } catch (error) {
    console.error('Error assigning developer:', error);
    res.status(500).json({ success: false, message: 'Ошибка назначения специалиста' });
  }
}

// Delete ticket
export async function deleteTicket(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    const ticketId = String(req.params.ticketId);

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Необходима авторизация',
      });
      return;
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        attachments: {
          select: { storageKey: true },
        },
        messages: {
          select: {
            attachments: {
              select: { storageKey: true },
            },
          },
        },
      },
    });

    if (!ticket) {
      res.status(404).json({
        success: false,
        message: 'Заявка не найдена',
      });
      return;
    }

    const isOwnerOrAdmin = user.role === 'OWNER' || user.role === 'ADMIN';
    const isTicketCreator = user.role === 'CLIENT' && ticket.clientId === user.userId;

    if (!isOwnerOrAdmin && !isTicketCreator) {
      res.status(403).json({
        success: false,
        message: 'У вас нет прав на удаление этой заявки',
      });
      return;
    }

    const storageKeys = [
      ...ticket.attachments.map((attachment) => attachment.storageKey),
      ...ticket.messages.flatMap((message) =>
        message.attachments.map((attachment) => attachment.storageKey)
      ),
    ];

    // Save audit record and delete the ticket in one transaction.
    await prisma.$transaction(async (tx) => {
      await tx.activityLog.create({
        data: {
          userId: user.userId,
          action: 'TICKET_DELETED',
          entityType: 'TICKET',
          entityId: ticketId,
          details: {
            title: ticket.title,
            deletedByRole: user.role,
          },
        },
      });

      await tx.ticket.delete({
        where: { id: ticketId },
      });
    });

    // Remove uploaded files only after the database transaction succeeds.
    const uploadRoot = path.resolve(ENV.LOCAL_UPLOAD_DIR);

    for (const storageKey of storageKeys) {
      const filePath = path.resolve(storageKey);
      const relativePath = path.relative(uploadRoot, filePath);

      const isInsideUploadDirectory =
        relativePath !== '' &&
        !relativePath.startsWith('..') &&
        !path.isAbsolute(relativePath);

      if (!isInsideUploadDirectory) {
        console.warn('Skipped attachment outside upload directory:', storageKey);
        continue;
      }

      try {
        await fs.promises.unlink(filePath);
      } catch (fileError: any) {
        if (fileError.code !== 'ENOENT') {
          console.error('Could not remove attachment file:', fileError);
        }
      }
    }

    notifyTicketUpdate(ticketId, 'TICKET_DELETED', { id: ticketId });

    res.json({
      success: true,
      message: 'Заявка успешно удалена',
      data: { id: ticketId },
    });
  } catch (error) {
    console.error('Error deleting ticket:', error);
    res.status(500).json({
      success: false,
      message: 'Ошибка удаления заявки',
    });
  }
}
