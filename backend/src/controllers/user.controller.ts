import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { Role } from '@prisma/client';
import { generateAccessCode } from '../utils/otp.js';
import { ENV } from '../config/env.js';

export async function getUsers(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const { role, companyId, search } = req.query;
    const whereClause: any = {};

    if (user.role === 'CLIENT') {
      whereClause.companyId = user.companyId;
    } else {
      if (companyId) whereClause.companyId = String(companyId);
      if (role && role !== 'ALL') whereClause.role = role as Role;
    }

    if (search) {
      const q = String(search).trim();
      whereClause.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { company: { name: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const users = await prisma.user.findMany({
      where: whereClause,
      include: {
        company: { select: { id: true, name: true } },
        receivedInvitation: {
          select: {
            codeMask: true,
            expiresAt: true,
            usedAt: true,
            isRevoked: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка получения пользователей' });
  }
}

export async function createClientUser(req: Request, res: Response): Promise<void> {
  try {
    const { fullName, email, companyId, phone, generateOtpImmediately = true } = req.body;

    if (!fullName || !email || !companyId) {
      res.status(400).json({
        success: false,
        message: 'ФИО, адрес эл. почты и компания обязательны для заполнения',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();

    // Check existing
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      res.status(409).json({ success: false, message: 'Пользователь с таким email уже существует' });
      return;
    }

    // Create client
    const newUser = await prisma.user.create({
      data: {
        fullName: fullName.trim(),
        email: cleanEmail,
        phone: phone ? String(phone).trim() : null,
        companyId,
        role: Role.CLIENT,
      },
      include: { company: true },
    });

    let generatedCodeResult = null;

    if (generateOtpImmediately) {
      const generated = await generateAccessCode(ENV.OTP_CODE_EXPIRATION_HOURS);
      await prisma.invitation.create({
        data: {
          userId: newUser.id,
          companyId,
          createdById: req.user?.userId,
          codeHash: generated.codeHash,
          codeMask: generated.codeMask,
          expiresAt: generated.expiresAt,
        },
      });
      generatedCodeResult = {
        plainCode: generated.plainCode,
        codeMask: generated.codeMask,
        expiresAt: generated.expiresAt,
      };
    }

    res.status(201).json({
      success: true,
      message: 'Клиент успешно создан',
      data: newUser,
      otp: generatedCodeResult,
    });
  } catch (error) {
    console.error('Error creating client:', error);
    res.status(500).json({ success: false, message: 'Ошибка создания клиента' });
  }
}

export async function updateUserRole(req: Request, res: Response): Promise<void> {
  try {
    const userId = String(req.params.userId);
    const { role } = req.body;
    const currentUser = req.user;

    if (!currentUser || (currentUser.role !== 'OWNER' && currentUser.role !== 'ADMIN')) {
      res.status(403).json({ success: false, message: 'Недостаточно прав' });
      return;
    }

    // Only OWNER can grant or revoke OWNER role
    if (role === 'OWNER' && currentUser.role !== 'OWNER') {
      res.status(403).json({ success: false, message: 'Только Владелец может назначать роль Владельца' });
      return;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { role: role as Role },
    });

    res.json({ success: true, message: 'Роль обновлена', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка изменения роли' });
  }
}
