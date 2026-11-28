import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

/**
 * Скрывает пароли из DATABASE_URL для безопасного отображения без утечки учетных данных.
 */
export function sanitizeUrl(urlStr: string): string {
  try {
    const parsed = new URL(urlStr);
    if (parsed.password) {
      parsed.password = '***';
    }
    return parsed.toString();
  } catch {
    return '[НЕКОРРЕКТНЫЙ_URL]';
  }
}

/**
 * Строгая проверка строки подключения: разрешает ТОЛЬКО локальную базу 'alias_desk' на порту 5433.
 * Не раскрывает пароли и учетные данные при возникновении ошибок.
 */
export function validateLocalDatabaseConfig(urlStr: string): void {
  if (!urlStr) {
    throw new Error('⛔ КРИТИЧЕСКАЯ ОШИБКА: Переменная DATABASE_URL не обнаружена в ENV/окружении!');
  }

  let host = '';
  let port = '';
  let dbName = '';

  try {
    const parsed = new URL(urlStr);
    host = parsed.hostname;
    port = parsed.port;
    dbName = parsed.pathname.replace(/^\//, '').split('?')[0];
  } catch {
    throw new Error('⛔ КРИТИЧЕСКАЯ ОШИБКА: Некорректный формат строки подключения DATABASE_URL.');
  }

  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  const isPort5433 = port === '5433';
  const isAliasDeskDb = dbName === 'alias_desk';

  if (!isLocalHost || !isPort5433 || !isAliasDeskDb) {
    throw new Error(
      `⛔ БЛОКИРОВКА БЕЗОПАСНОСТИ: Подключение к базе строго ограничено локальным экземпляром!\n` +
      `Разрешено только: host=localhost/127.0.0.1, port=5433, database=alias_desk.\n` +
      `Текущие параметры: host="${host}", port="${port}", database="${dbName}".`
    );
  }
}

// Список возможных путей к конфигурационным файлам .env
const candidateEnvPaths = [
  path.resolve(process.cwd(), 'backend/.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
];

let loadedEnvPath: string | null = null;
let resolvedDbUrl: string = '';

// Однозначный приоритет DATABASE_URL:
// 1. Системное окружение процесса (process.env.DATABASE_URL), если оно уже было явно передано
const systemDbUrl = process.env.DATABASE_URL?.trim() || '';

// 2. Поиск в файлах конфигурации: ищем первый .env файл, содержащий переменную DATABASE_URL.
// Загрузка выполняется БЕЗ override: true, чтобы не перезаписывать другие переменные окружения процесса.
for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    try {
      const content = fs.readFileSync(envPath, 'utf-8');
      const parsed = dotenv.parse(content);
      if (parsed.DATABASE_URL && parsed.DATABASE_URL.trim().length > 0) {
        dotenv.config({ path: envPath }); // Без override: true во избежание перезаписи других переменных
        loadedEnvPath = envPath;
        if (!systemDbUrl) {
          resolvedDbUrl = parsed.DATABASE_URL.trim();
        }
        break;
      }
    } catch {
      // Игнорируем ошибки чтения отдельных файлов и продолжаем проверку остальных кандидатов
    }
  }
}

// Резервный поиск: если ни в одном файле DATABASE_URL явно не найден, загружаем первый существующий .env без override
if (!loadedEnvPath) {
  for (const envPath of candidateEnvPaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath }); // Без override: true
      loadedEnvPath = envPath;
      break;
    }
  }
}

// Загрузка дефолтных переменных окружения без перезаписи уже установленных
dotenv.config();

// Определение итогового URL согласно однозначному приоритету
if (systemDbUrl) {
  resolvedDbUrl = systemDbUrl;
} else if (!resolvedDbUrl && process.env.DATABASE_URL) {
  resolvedDbUrl = process.env.DATABASE_URL.trim();
}

// Гарантированная синхронизация: process.env.DATABASE_URL и ENV.DATABASE_URL строго идентичны
if (resolvedDbUrl) {
  process.env.DATABASE_URL = resolvedDbUrl;
}

export const LOADED_ENV_PATH = loadedEnvPath || '[СИСТЕМНОЕ_ОКРУЖЕНИЕ]';

// Безопасный вывод источника конфигурации без утечки паролей
console.log(`[Конфигурация окружения] Загружен: ${LOADED_ENV_PATH}`);
console.log(`[Конфигурация окружения] DATABASE_URL: ${sanitizeUrl(resolvedDbUrl)}`);

export const ENV = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
  // DATABASE_URL берется строго из окружения/.env без дефолтного порта 5432 во избежание маскировки ошибок
  DATABASE_URL: process.env.DATABASE_URL || '',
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
