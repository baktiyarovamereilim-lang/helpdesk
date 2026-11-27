import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config(); // fallback to current dir

export const ENV = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/alias_desk?schema=public',
  JWT_SECRET: process.env.JWT_SECRET || 'alias_desk_dev_jwt_secret_key_2026',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  OTP_CODE_EXPIRATION_HOURS: parseInt(process.env.OTP_CODE_EXPIRATION_HOURS || '24', 10),
  STORAGE_PROVIDER: process.env.STORAGE_PROVIDER || 'local',
  LOCAL_UPLOAD_DIR: process.env.LOCAL_UPLOAD_DIR || path.resolve(process.cwd(), 'uploads'),
  MAX_FILE_SIZE_MB: parseInt(process.env.MAX_FILE_SIZE_MB || '15', 10),
  AI_PROVIDER: process.env.AI_PROVIDER || 'gemini',
  AI_API_KEY: process.env.AI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || 'gemini-2.5-flash',
};
