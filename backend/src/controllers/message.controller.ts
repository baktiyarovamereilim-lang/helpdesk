import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { broadcastTicketMessage } from '../sockets/chat.handler.js';

export async function getTicketMessages(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    const ticketId = String(req.params.ticketId);

    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { companyId: true },
    });

    if (!ticket) {
      res.status(404).json({ success: false, message: 'Заявка не найдена' });
      return;
    }

    if (user.role === 'CLIENT' && ticket.companyId !== user.companyId) {
      res.status(403).json({ success: false, message: 'Доступ запрещён' });
      return;
    }

    const whereClause: any = { ticketId };
    // Clients NEVER see internal notes
    if (user.role === 'CLIENT') {
      whereClause.isInternal = false;
    }

    const messages = await prisma.ticketMessage.findMany({
      where: whereClause,
      include: {
        sender: {
          select: { id: true, fullName: true, role: true, avatarUrl: true },
        },
        attachments: true,
      },
      orderBy: { createdAt: 'asc' },
    });

    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка загрузки сообщений' });
  }
}

export async function sendTicketMessage(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    const ticketId = String(req.params.ticketId);
    const { content, isInternal = false, attachmentIds = [] } = req.body;

    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    if (!content && (!attachmentIds || attachmentIds.length === 0)) {
      res.status(400).json({ success: false, message: 'Сообщение не может быть пустым' });
      return;
    }

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { client: true, assignedDeveloper: true },
    });

    if (!ticket) {
      res.status(404).json({ success: false, message: 'Заявка не найдена' });
      return;
    }

    if (user.role === 'CLIENT' && ticket.companyId !== user.companyId) {
      res.status(403).json({ success: false, message: 'Доступ запрещён' });
      return;
    }

    // SECURITY ENFORCEMENT: Clients cannot create internal notes
    const safeIsInternal = user.role === 'CLIENT' ? false : Boolean(isInternal);

    const message = await prisma.ticketMessage.create({
      data: {
        ticketId,
        senderId: user.userId,
        content: content ? content.trim() : '',
        isInternal: safeIsInternal,
      },
      include: {
        sender: {
          select: { id: true, fullName: true, role: true, avatarUrl: true },
        },
        attachments: true,
      },
    });

    // Link uploaded attachments if provided
    if (attachmentIds && attachmentIds.length > 0) {
      await prisma.attachment.updateMany({
        where: { id: { in: attachmentIds } },
        data: { messageId: message.id, ticketId },
      });
    }

    // Broadcast real-time
    broadcastTicketMessage(ticketId, message);

    // Create in-app notification
    if (!safeIsInternal) {
      const recipientId = user.role === 'CLIENT' ? ticket.assignedDeveloperId : ticket.clientId;
      if (recipientId && recipientId !== user.userId) {
        await prisma.notification.create({
          data: {
            userId: recipientId,
            title: `Новое сообщение по заявке ${ticket.id}`,
            message: `${user.fullName}: ${content.slice(0, 100)}`,
            type: 'NEW_MESSAGE',
            link: `/tickets/${ticket.id}`,
          },
        });
      }
    }

    res.status(201).json({ success: true, data: message });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ success: false, message: 'Ошибка отправки сообщения' });
  }
}
