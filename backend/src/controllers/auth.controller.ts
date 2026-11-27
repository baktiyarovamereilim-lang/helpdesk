import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { generateToken } from '../utils/token.js';
import { verifyAccessCode } from '../utils/otp.js';
import { comparePassword } from '../utils/password.js';

/**
 * Client authentication via One-Time Access Code (OTP)
 * Requires: email and one-time code (e.g. ALS-104928)
 */
export async function loginWithOneTimeCode(req: Request, res: Response): Promise<void> {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      res.status(400).json({
        success: false,
        message: 'Пожалуйста, укажите адрес электронной почты и разовый код доступа',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanCode = String(code).trim().toUpperCase();

    // Find client account by email
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: {
        company: true,
        receivedInvitation: true,
      },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'Пользователь с указанным email не найден. Обратитесь к администратору для получения приглашения.',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: 'Ваша учётная запись деактивирована администратором',
      });
      return;
    }

    const invitation = user.receivedInvitation;

    if (!invitation) {
      res.status(400).json({
        success: false,
        message: 'Для вашей учётной записи ещё не был сформирован разовый код доступа. Обратитесь к администратору.',
      });
      return;
    }

    if (invitation.isRevoked) {
      res.status(403).json({
        success: false,
        message: 'Данный код доступа был отозван администратором. Запросите новый код.',
      });
      return;
    }

    if (invitation.usedAt) {
      res.status(400).json({
        success: false,
        message: 'Этот разовый код уже был активирован ранее. Разовые коды действуют только один раз.',
      });
      return;
    }

    if (new Date() > new Date(invitation.expiresAt)) {
      res.status(400).json({
        success: false,
        message: 'Срок действия кода доступа истёк (срок действия: 24 часа). Обратитесь к администратору за новым кодом.',
      });
      return;
    }

    // Verify cryptographic code hash
    const isValid = await verifyAccessCode(cleanCode, invitation.codeHash);

    if (!isValid) {
      // Increment attempts
      await prisma.invitation.update({
        where: { id: invitation.id },
        data: { attempts: { increment: 1 } },
      });

      res.status(401).json({
        success: false,
        message: 'Неверный разовый код доступа. Проверьте правильность ввода.',
      });
      return;
    }

    // Mark invitation as used
    await prisma.invitation.update({
      where: { id: invitation.id },
      data: { usedAt: new Date() },
    });

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Issue JWT
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      fullName: user.fullName,
    });

    // Log activity
    await prisma.activityLog.create({
      data: {
        userId: user.id,
        action: 'OTP_LOGIN_SUCCESS',
        entityType: 'INVITATION',
        entityId: invitation.id,
        ipAddress: req.ip,
      },
    });

    res.json({
      success: true,
      message: 'Вход успешно выполнен',
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        company: user.company ? { id: user.company.id, name: user.company.name } : null,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Внутренняя ошибка сервера при авторизации',
    });
  }
}

/**
 * Standard password login for Administrator / Owner / Developer
 */
export async function loginWithPassword(req: Request, res: Response): Promise<void> {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'Укажите email и пароль',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: { company: true },
    });

    if (!user || !user.passwordHash) {
      res.status(401).json({
        success: false,
        message: 'Неверный email или пароль',
      });
      return;
    }

    const isValid = await comparePassword(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({
        success: false,
        message: 'Неверный email или пароль',
      });
      return;
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      fullName: user.fullName,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    res.json({
      success: true,
      message: 'Авторизация успешна',
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        company: user.company ? { id: user.company.id, name: user.company.name } : null,
      },
    });
  } catch (error) {
    console.error('Password login error:', error);
    res.status(500).json({
      success: false,
      message: 'Внутренняя ошибка сервера',
    });
  }
}

/**
 * Get current profile info
 */
export async function getMe(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Не авторизован' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        company: true,
        receivedInvitation: {
          select: {
            codeMask: true,
            expiresAt: true,
            usedAt: true,
            isRevoked: true,
          },
        },
      },
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'Пользователь не найден' });
      return;
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        company: user.company,
        invitation: user.receivedInvitation,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка получения профиля' });
  }
}

/**
 * Quick Role Switcher for Developer/Admin evaluation & testing
 */
export async function demoSwitchRole(req: Request, res: Response): Promise<void> {
  try {
    const { role } = req.body;
    const allowed = ['OWNER', 'ADMIN', 'DEVELOPER', 'CLIENT'];

    if (!allowed.includes(role)) {
      res.status(400).json({ success: false, message: 'Недопустимая роль' });
      return;
    }

    // Find first user with this role
    const user = await prisma.user.findFirst({
      where: { role },
      include: { company: true },
    });

    if (!user) {
      res.status(404).json({ success: false, message: `Пользователь с ролью ${role} не найден в БД` });
      return;
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId,
      fullName: user.fullName,
    });

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        company: user.company ? { id: user.company.id, name: user.company.name } : null,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка переключения роли' });
  }
}
