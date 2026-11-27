import { Request, Response, NextFunction } from 'express';

/**
 * Enforces company boundary isolation.
 * If user is CLIENT:
 * - Locks query/creation to their own companyId
 * - Forbids querying other companies
 */
export function enforceTenantIsolation(req: Request, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Необходима авторизация' });
    return;
  }

  // If role is CLIENT, they are strictly locked to their own companyId
  if (req.user.role === 'CLIENT') {
    if (!req.user.companyId) {
      res.status(403).json({
        success: false,
        message: 'Учётная запись клиента не привязана к компании',
      });
      return;
    }

    // Force companyId filter on query/body
    if (req.query.companyId && req.query.companyId !== req.user.companyId) {
      res.status(403).json({
        success: false,
        message: 'Доступ к данным других компаний строго запрещён',
      });
      return;
    }

    if (req.body.companyId && req.body.companyId !== req.user.companyId) {
      res.status(403).json({
        success: false,
        message: 'Невозможно создать запись для чужой компании',
      });
      return;
    }

    // Explicitly lock to user's company
    req.body.companyId = req.user.companyId;
  }

  next();
}
