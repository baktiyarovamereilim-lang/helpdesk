import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import path from 'path';
import fs from 'fs';
import { ENV } from '../config/env.js';

export async function uploadFile(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({ success: false, message: 'Файл не был передан' });
      return;
    }

    const { ticketId, messageId } = req.body;

    const attachment = await prisma.attachment.create({
      data: {
        ticketId: ticketId || null,
        messageId: messageId || null,
        uploaderId: user.userId,
        filename: file.filename,
        originalName: Buffer.from(file.originalname, 'latin1').toString('utf8'), // Fix Cyrillic filename encoding
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storageKey: file.path,
        url: `/api/attachments/${file.filename}`,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Файл успешно загружен',
      data: attachment,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: 'Ошибка при сохранении файла' });
  }
}

export async function getAttachmentFile(req: Request, res: Response): Promise<void> {
  try {
    const filename = String(req.params.filename);
    const filePath = path.join(ENV.LOCAL_UPLOAD_DIR, filename);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ success: false, message: 'Файл не найден' });
      return;
    }

    const attachment = await prisma.attachment.findFirst({
      where: { filename },
    });

    if (attachment) {
      res.setHeader('Content-Type', attachment.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(attachment.originalName)}"`);
    }

    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка загрузки файла' });
  }
}
