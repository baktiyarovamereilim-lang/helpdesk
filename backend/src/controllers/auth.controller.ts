import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { generateToken } from '../utils/token.js';
import { verifyAccessCode } from '../utils/otp.js';
import { comparePassword, hashPassword } from '../utils/password.js';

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

/**
 * Check whether the system has an initial OWNER configured.
 * Used by frontend to determine whether to show the First-Run Setup Wizard.
 */
export async function getSetupStatus(req: Request, res: Response): Promise<void> {
  try {
    const ownerCount = await prisma.user.count({
      where: { role: 'OWNER' },
    });

    res.json({
      success: true,
      hasOwner: ownerCount > 0,
      ownerCount,
    });
  } catch (error) {
    console.error('getSetupStatus error:', error);
    res.status(500).json({ success: false, message: 'Ошибка проверки статуса настройки' });
  }
}

/**
 * First-Run Setup Wizard: Create initial OWNER account.
 * Strictly blocked if ANY owner already exists in PostgreSQL.
 */
export async function setupInitialOwner(req: Request, res: Response): Promise<void> {
  try {
    const existingOwner = await prisma.user.findFirst({
      where: { role: 'OWNER' },
    });

    if (existingOwner) {
      res.status(403).json({
        success: false,
        message: 'Владелец системы уже настроен. Создание дополнительных владельцев через мастер первичной настройки заблокировано.',
      });
      return;
    }

    const { email, password, fullName, phone } = req.body;

    if (!email || !password || !fullName) {
      res.status(400).json({
        success: false,
        message: 'Пожалуйста, заполните все обязательные поля (ФИО, Email, пароль)',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanPassword = String(password).trim();
    const cleanName = String(fullName).trim();

    if (cleanPassword.length < 8) {
      res.status(400).json({
        success: false,
        message: 'Пароль должен содержать минимум 8 символов',
      });
      return;
    }

    const passwordHash = await hashPassword(cleanPassword);

    const owner = await prisma.user.create({
      data: {
        email: cleanEmail,
        fullName: cleanName,
        phone: phone ? String(phone).trim() : null,
        role: 'OWNER',
        passwordHash,
        isActive: true,
      },
    });

    await prisma.activityLog.create({
      data: {
        userId: owner.id,
        action: 'INITIAL_OWNER_SETUP',
        entityType: 'USER',
        entityId: owner.id,
        details: { email: cleanEmail, fullName: cleanName, role: 'OWNER' },
        ipAddress: req.ip,
      },
    });

    const token = generateToken({
      userId: owner.id,
      email: owner.email,
      role: owner.role,
      fullName: owner.fullName,
    });

    res.status(201).json({
      success: true,
      message: 'Учетная запись Владельца успешно создана!',
      token,
      user: {
        id: owner.id,
        email: owner.email,
        fullName: owner.fullName,
        role: owner.role,
        company: null,
      },
    });
  } catch (error: any) {
    console.error('setupInitialOwner error:', error);
    res.status(500).json({
      success: false,
      message: error?.message || 'Ошибка при создании владельца системы',
    });
  }
}

