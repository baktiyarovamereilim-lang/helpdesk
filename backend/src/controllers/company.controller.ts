import { Request, Response } from 'express';
import { prisma } from '../config/db.js';

export async function getCompanies(req: Request, res: Response): Promise<void> {
  try {
    const user = req.user;
    if (!user) {
      res.status(401).json({ success: false, message: 'Необходима авторизация' });
      return;
    }

    const whereClause: any = {};
    if (user.role === 'CLIENT') {
      whereClause.id = user.companyId;
    }

    const companies = await prisma.company.findMany({
      where: whereClause,
      include: {
        _count: {
          select: {
            tickets: true,
            users: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    res.json({ success: true, data: companies });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Ошибка получения списка компаний' });
  }
}

export async function createCompany(req: Request, res: Response): Promise<void> {
  try {
    const { name, bin, contractNumber, phone, email, notes } = req.body;

    if (!name) {
      res.status(400).json({ success: false, message: 'Название компании обязательно' });
      return;
    }

    const company = await prisma.company.create({
      data: {
        name: name.trim(),
        bin: bin ? bin.trim() : null,
        contractNumber: contractNumber ? contractNumber.trim() : null,
        phone,
        email,
        notes,
      },
    });

    res.status(201).json({
      success: true,
      message: 'Компания успешно зарегистрирована',
      data: company,
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(409).json({ success: false, message: 'Компания с таким названием или БИН уже существует' });
      return;
    }
    res.status(500).json({ success: false, message: 'Ошибка регистрации компании' });
  }
}
