import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { Role } from '@prisma/client';
import { generateAccessCode } from '../utils/otp.js';
import { hashPassword } from '../utils/password.js';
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

/**
 * Create Admin or Developer staff account with password authentication
 */
export async function createStaffUser(req: Request, res: Response): Promise<void> {
  try {
    const currentUser = req.user;
    if (!currentUser || (currentUser.role !== 'OWNER' && currentUser.role !== 'ADMIN')) {
      res.status(403).json({ success: false, message: 'Недостаточно прав для добавления сотрудников' });
      return;
    }

    const { fullName, email, password, role, phone } = req.body;

    if (!fullName || !email || !password || !role) {
      res.status(400).json({
        success: false,
        message: 'ФИО, email, пароль и роль обязательны',
      });
      return;
    }

    if (role !== 'ADMIN' && role !== 'DEVELOPER') {
      res.status(400).json({
        success: false,
        message: 'Разрешено создавать только роли ADMIN или DEVELOPER',
      });
      return;
    }

    // Only OWNER can create another ADMIN
    if (role === 'ADMIN' && currentUser.role !== 'OWNER') {
      res.status(403).json({
        success: false,
        message: 'Только Владелец может создавать Администраторов',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPassword = String(password).trim();

    if (cleanPassword.length < 8) {
      res.status(400).json({
        success: false,
        message: 'Пароль должен содержать не менее 8 символов',
      });
      return;
    }

    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      res.status(409).json({ success: false, message: 'Пользователь с таким email уже зарегистрирован' });
      return;
    }

    const passwordHash = await hashPassword(cleanPassword);

    const newUser = await prisma.user.create({
      data: {
        fullName: String(fullName).trim(),
        email: cleanEmail,
        passwordHash,
        role: role as Role,
        phone: phone ? String(phone).trim() : null,
        isActive: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: currentUser.userId,
        action: 'STAFF_CREATED',
        entityType: 'USER',
        entityId: newUser.id,
        details: { targetRole: role, email: cleanEmail },
        ipAddress: req.ip,
      },
    });

    res.status(201).json({
      success: true,
      message: `${role === 'ADMIN' ? 'Администратор' : 'Специалист'} успешно создан`,
      data: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: newUser.role,
        phone: newUser.phone,
        isActive: newUser.isActive,
      },
    });
  } catch (error) {
    console.error('Error creating staff user:', error);
    res.status(500).json({ success: false, message: 'Ошибка создания сотрудника' });
  }
}

/**
 * Edit user details or toggle active status (deactivation)
 */
export async function updateUser(req: Request, res: Response): Promise<void> {
  try {
    const userId = String(req.params.userId || req.params.id);
    const currentUser = req.user;

    if (!currentUser) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const targetUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      res.status(404).json({ success: false, message: 'Пользователь не найден' });
      return;
    }

    // Role checks: CLIENT can't edit other users
    if (currentUser.role === 'CLIENT' && currentUser.userId !== userId) {
      res.status(403).json({ success: false, message: 'Недостаточно прав' });
      return;
    }

    // Cannot modify OWNER unless you are OWNER
    if (targetUser.role === 'OWNER' && currentUser.role !== 'OWNER') {
      res.status(403).json({ success: false, message: 'Нельзя изменять учетную запись Владельца' });
      return;
    }

    const { fullName, email, phone, companyId, role, isActive, password } = req.body;
    const dataToUpdate: any = {};

    if (fullName !== undefined) dataToUpdate.fullName = String(fullName).trim();
    if (phone !== undefined) dataToUpdate.phone = phone ? String(phone).trim() : null;
    if (companyId !== undefined) dataToUpdate.companyId = companyId || null;
    if (isActive !== undefined && (currentUser.role === 'OWNER' || currentUser.role === 'ADMIN')) {
      dataToUpdate.isActive = Boolean(isActive);
    }

    if (email !== undefined) {
      const cleanEmail = String(email).trim().toLowerCase();
      if (cleanEmail !== targetUser.email) {
        const emailTaken = await prisma.user.findUnique({ where: { email: cleanEmail } });
        if (emailTaken) {
          res.status(409).json({ success: false, message: 'Этот email уже занят другим пользователем' });
          return;
        }
        dataToUpdate.email = cleanEmail;
      }
    }

    if (role !== undefined && (currentUser.role === 'OWNER' || currentUser.role === 'ADMIN')) {
      if (role === 'OWNER' && currentUser.role !== 'OWNER') {
        res.status(403).json({ success: false, message: 'Только Владелец может назначать роль Владельца' });
        return;
      }
      dataToUpdate.role = role as Role;
    }

    if (password && String(password).trim().length >= 8) {
      dataToUpdate.passwordHash = await hashPassword(String(password).trim());
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: dataToUpdate,
      include: { company: true },
    });

    res.json({
      success: true,
      message: 'Пользователь успешно обновлен',
      data: updated,
    });
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ success: false, message: 'Ошибка обновления пользователя' });
  }
}

