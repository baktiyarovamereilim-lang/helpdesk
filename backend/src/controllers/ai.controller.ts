import { Request, Response } from 'express';
import { prisma } from '../config/db.js';
import { processAIChat } from '../services/ai.service.js';

export async function askAI(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const { message, conversationId } = req.body;

    if (!message || !message.trim()) {
      res.status(400).json({ success: false, message: 'Сообщение не может быть пустым' });
      return;
    }

    // Find or create conversation
    let convId = conversationId;
    if (!convId) {
      const newConv = await prisma.aIConversation.create({
        data: {
          userId: user.userId,
          title: message.trim().slice(0, 40),
        },
      });
      convId = newConv.id;
    }

    // Save user message
    await prisma.aIMessage.create({
      data: {
        conversationId: convId,
        role: 'USER',
        content: message.trim(),
      },
    });

    // Process with ALIAS AI engine
    const aiResult = await processAIChat(message.trim());

    // Save assistant message
    const savedAIMessage = await prisma.aIMessage.create({
      data: {
        conversationId: convId,
        role: 'ASSISTANT',
        content: aiResult.answer,
        suggestedDraft: aiResult.suggestedTicketDraft as any,
      },
    });

    res.json({
      success: true,
      conversationId: convId,
      message: savedAIMessage,
      sourceDocs: aiResult.sourceDocs,
      suggestedTicketDraft: aiResult.suggestedTicketDraft,
      needsHumanSupport: aiResult.needsHumanSupport,
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({ success: false, message: 'Ошибка обработки запроса ALIAS AI' });
  }
}

export async function getAIHistory(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const conversations = await prisma.aIConversation.findMany({
      where: { userId: user.userId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: 10,
    });

    res.json({ success: true, data: conversations });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка загрузки истории ALIAS AI' });
  }
}

export async function getKnowledgeBase(_req: Request, res: Response): Promise<void> {
  try {
    const articles = await prisma.aIKnowledgeBase.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, data: articles });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка базы знаний' });
  }
}
