import { Request, Response } from 'express';
import { prisma } from '../config/db.js';

export async function getOverviewStats(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const whereScope: any = {};
    if (user.role === 'CLIENT') {
      whereScope.companyId = user.companyId;
    }

    const [
      totalTickets,
      newTickets,
      inProgressTickets,
      resolvedTickets,
      criticalTickets,
      totalClients,
      activeDevelopers,
      companiesCount,
    ] = await Promise.all([
      prisma.ticket.count({ where: whereScope }),
      prisma.ticket.count({ where: { ...whereScope, status: 'NEW' } }),
      prisma.ticket.count({ where: { ...whereScope, status: 'IN_PROGRESS' } }),
      prisma.ticket.count({ where: { ...whereScope, status: { in: ['RESOLVED', 'CLOSED'] } } }),
      prisma.ticket.count({ where: { ...whereScope, priority: 'CRITICAL' } }),
      prisma.user.count({ where: { role: 'CLIENT', ...(whereScope.companyId ? { companyId: whereScope.companyId } : {}) } }),
      prisma.user.count({ where: { role: 'DEVELOPER' } }),
      prisma.company.count(),
    ]);

    // 7-day dynamics computed directly from PostgreSQL
    const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
    const now = new Date();
    const past7Days: { dateStr: string; day: string; count: number }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dayIndex = (d.getDay() + 6) % 7; // 0 = Mon, 6 = Sun
      past7Days.push({
        dateStr: d.toISOString().split('T')[0],
        day: dayNames[dayIndex],
        count: 0,
      });
    }

    if (totalTickets > 0) {
      const startOf7Days = new Date(now);
      startOf7Days.setDate(startOf7Days.getDate() - 6);
      startOf7Days.setHours(0, 0, 0, 0);

      const recentTickets = await prisma.ticket.findMany({
        where: {
          ...whereScope,
          createdAt: { gte: startOf7Days },
        },
        select: { createdAt: true },
      });

      for (const t of recentTickets) {
        const ticketDate = t.createdAt.toISOString().split('T')[0];
        const match = past7Days.find(slot => slot.dateStr === ticketDate);
        if (match) {
          match.count++;
        }
      }
    }

    const chartData = past7Days.map(slot => ({
      day: slot.day,
      tickets: slot.count,
    }));

    // Calculate real average response time
    let averageResponseTime = '0 мин';
    if (totalTickets > 0) {
      const ticketsWithReplies = await prisma.ticket.findMany({
        where: {
          ...whereScope,
          messages: {
            some: {
              sender: { role: { in: ['OWNER', 'ADMIN', 'DEVELOPER'] } },
            },
          },
        },
        select: {
          createdAt: true,
          messages: {
            where: {
              sender: { role: { in: ['OWNER', 'ADMIN', 'DEVELOPER'] } },
            },
            select: { createdAt: true },
            orderBy: { createdAt: 'asc' },
            take: 1,
          },
        },
        take: 50,
      });

      if (ticketsWithReplies.length > 0) {
        const diffsInMinutes = ticketsWithReplies.map(t => {
          const firstReplyTime = t.messages[0]?.createdAt.getTime() || t.createdAt.getTime();
          const diffMs = firstReplyTime - t.createdAt.getTime();
          return Math.max(1, Math.round(diffMs / (1000 * 60)));
        });

        const avg = Math.round(diffsInMinutes.reduce((a, b) => a + b, 0) / diffsInMinutes.length);
        averageResponseTime = `${avg} мин`;
      }
    }

    // Tickets by company
    const companies = await prisma.company.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { tickets: true } },
      },
      take: 6,
    });

    const companyStats = companies.map(c => ({
      name: c.name,
      count: c._count.tickets,
    }));

    res.json({
      success: true,
      data: {
        totalTickets,
        newTickets,
        inProgressTickets,
        resolvedTickets,
        criticalTickets,
        totalClients,
        activeDevelopers,
        companiesCount,
        averageResponseTime,
        chartData,
        companyStats,
      },
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ success: false, message: 'Ошибка формирования аналитики' });
  }
}
