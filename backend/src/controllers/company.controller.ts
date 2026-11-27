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

export async function updateCompany(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { name, bin, contractNumber, phone, email, notes, status } = req.body;

    const existing = await prisma.company.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ success: false, message: 'Компания не найдена' });
      return;
    }

    const dataToUpdate: any = {};
    if (name !== undefined) dataToUpdate.name = String(name).trim();
    if (bin !== undefined) dataToUpdate.bin = bin ? String(bin).trim() : null;
    if (contractNumber !== undefined) dataToUpdate.contractNumber = contractNumber ? String(contractNumber).trim() : null;
    if (phone !== undefined) dataToUpdate.phone = phone ? String(phone).trim() : null;
    if (email !== undefined) dataToUpdate.email = email ? String(email).trim().toLowerCase() : null;
    if (notes !== undefined) dataToUpdate.notes = notes;
    if (status !== undefined) dataToUpdate.status = status;

    const updated = await prisma.company.update({
      where: { id },
      data: dataToUpdate,
    });

    res.json({
      success: true,
      message: 'Данные компании обновлены',
      data: updated,
    });
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(409).json({ success: false, message: 'Компания с таким названием или БИН уже существует' });
      return;
    }
    res.status(500).json({ success: false, message: 'Ошибка обновления компании' });
  }
}

