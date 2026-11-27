import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { ENV } from './config/env.js';
import routes from './routes/index.js';
import { checkDatabaseConnection } from './config/db.js';

export function createApp(): Express {
  const app = express();

  // Middleware
  app.use(cors({
    origin: [ENV.FRONTEND_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  }));

  app.use(express.json({ limit: '20mb' }));
  app.use(express.urlencoded({ extended: true, limit: '20mb' }));

  // Static files for attachments
  app.use('/uploads', express.static(ENV.LOCAL_UPLOAD_DIR));

  // Health check endpoint
  app.get('/api/health', async (_req: Request, res: Response) => {
    const dbConnected = await checkDatabaseConnection();
    res.json({
      status: 'online',
      service: 'ALIAS DESK API',
      version: '1.0.0',
      database: dbConnected ? 'connected' : 'disconnected (pending PostgreSQL migration or external credentials)',
      timestamp: new Date().toISOString(),
    });
  });

  // Mount API routes
  app.use('/api', routes);

  // Global Error Handler
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error('Unhandled Server Error:', err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Внутренняя ошибка сервера',
    });
  });

  return app;
}
