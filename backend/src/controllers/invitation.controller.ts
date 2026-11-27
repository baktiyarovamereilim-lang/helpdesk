import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { generateAccessCode } from '../utils/otp.js';
import { ENV } from '../config/env.js';

/**
 * Generate or recreate a one-time access code for a client
 */
export async function createOrRegenerateCode(req: Request, res: Response): Promise<void> {
  try {
    const { userId } = req.body;

    if (!userId) {
      res.status(400).json({ success: false, message: 'Не указан ID пользователя' });
      return;
    }

    const client = await prisma.user.findUnique({
      where: { id: userId },
      include: { company: true },
    });

    if (!client) {
      res.status(404).json({ success: false, message: 'Клиент не найден' });
      return;
    }

    if (!client.companyId) {
      res.status(400).json({ success: false, message: 'Клиент не привязан к компании' });
      return;
    }

    // Generate fresh cryptographic code
    const generated = await generateAccessCode(ENV.OTP_CODE_EXPIRATION_HOURS);

    // Upsert invitation
    const invitation = await prisma.invitation.upsert({
      where: { userId: client.id },
      create: {
        userId: client.id,
        companyId: client.companyId,
        createdById: req.user?.userId,
        codeHash: generated.codeHash,
        codeMask: generated.codeMask,
        expiresAt: generated.expiresAt,
        usedAt: null,
        isRevoked: false,
        attempts: 0,
      },
      update: {
        codeHash: generated.codeHash,
        codeMask: generated.codeMask,
        expiresAt: generated.expiresAt,
        usedAt: null,
        isRevoked: false,
        attempts: 0,
        createdById: req.user?.userId,
      },
    });

    // Log admin action
    await prisma.activityLog.create({
      data: {
        userId: req.user?.userId,
        action: 'OTP_GENERATED',
        entityType: 'INVITATION',
        entityId: invitation.id,
        details: { clientId: client.id, clientEmail: client.email },
      },
    });

    res.json({
      success: true,
      message: 'Разовый код успешно сгенерирован',
      // Pass plain code once to administrator
      plainCode: generated.plainCode,
      invitation: {
        id: invitation.id,
        codeMask: generated.codeMask,
        expiresAt: generated.expiresAt,
        isRevoked: false,
        usedAt: null,
      },
    });
  } catch (error) {
    console.error('Error generating OTP code:', error);
    res.status(500).json({ success: false, message: 'Ошибка генерации кода доступа' });
  }
}

/**
 * Revoke an existing invitation code
 */
export async function revokeCode(req: Request, res: Response): Promise<void> {
  try {
    const invitationId = String(req.params.invitationId);

    const invitation = await prisma.invitation.update({
      where: { id: invitationId },
      data: { isRevoked: true },
    });

    await prisma.activityLog.create({
      data: {
        userId: req.user?.userId,
        action: 'OTP_REVOKED',
        entityType: 'INVITATION',
        entityId: invitation.id,
      },
    });

    res.json({
      success: true,
      message: 'Код доступа успешно отозван',
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка отзыва кода' });
  }
}

/**
 * List all invitations for admin monitoring
 */
export async function listInvitations(_req: Request, res: Response): Promise<void> {
  try {
    const invitations = await prisma.invitation.findMany({
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
          },
        },
        company: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();
    const formatted = invitations.map(inv => {
      let statusText = 'Ожидает активации';
      let statusColor = 'blue';

      if (inv.isRevoked) {
        statusText = 'Отозван';
        statusColor = 'rose';
      } else if (inv.usedAt) {
        statusText = 'Активирован';
        statusColor = 'emerald';
      } else if (now > new Date(inv.expiresAt)) {
        statusText = 'Истёк';
        statusColor = 'slate';
      }

      return {
        id: inv.id,
        user: inv.user,
        company: inv.company,
        codeMask: inv.codeMask,
        expiresAt: inv.expiresAt,
        usedAt: inv.usedAt,
        isRevoked: inv.isRevoked,
        attempts: inv.attempts,
        createdAt: inv.createdAt,
        statusText,
        statusColor,
      };
    });

    res.json({ success: true, data: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка загрузки приглашений' });
  }
}
