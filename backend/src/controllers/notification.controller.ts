import { Request, Response } from 'express';
import { prisma } from '../config/db.js';

export async function getNotifications(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const unreadCount = await prisma.notification.count({
      where: { userId: user.userId, isRead: false },
    });

    res.json({
      success: true,
      data: notifications,
      unreadCount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка получения уведомлений' });
  }
}

export async function markAsRead(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    const notificationId = String(req.params.notificationId);

    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    if (notificationId === 'all') {
      await prisma.notification.updateMany({
        where: { userId: user.userId, isRead: false },
        data: { isRead: true },
      });
    } else {
      await prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true },
      });
    }

    res.json({ success: true, message: 'Уведомление прочитано' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка обновления уведомления' });
  }
}
