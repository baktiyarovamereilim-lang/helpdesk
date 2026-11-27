import { Request, Response, NextFunction } from 'express';

export type AllowedRole = 'OWNER' | 'ADMIN' | 'DEVELOPER' | 'CLIENT';

export function requireRole(allowedRoles: AllowedRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Пользователь не аутентифицирован',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role as AllowedRole)) {
      res.status(403).json({
        success: false,
        message: `Доступ запрещён. Для данного действия требуются права: ${allowedRoles.join(', ')}`,
      });
      return;
    }

    next();
  };
}
