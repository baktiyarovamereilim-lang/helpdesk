
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

/**
 * Скрывает пароль из DATABASE_URL при выводе в консоль.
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
 * Проверяет, что конфигурация указывает именно на локальную БД.
 * Используется только там, где нужна защита локальной базы.
 */
export function validateLocalDatabaseConfig(urlStr: string): void {
  if (!urlStr) {
    throw new Error(
      'КРИТИЧЕСКАЯ ОШИБКА: Переменная DATABASE_URL не обнаружена!'
    );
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
    throw new Error(
      'КРИТИЧЕСКАЯ ОШИБКА: Некорректный формат DATABASE_URL.'
    );
  }

  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  const isPort5433 = port === '5433';
  const isAliasDeskDb = dbName === 'alias_desk';

  if (!isLocalHost || !isPort5433 || !isAliasDeskDb) {
    throw new Error(
      'БЛОКИРОВКА БЕЗОПАСНОСТИ: Разрешена только локальная база!\n' +
      'Разрешено: host=localhost/127.0.0.1, port=5433, database=alias_desk.\n' +
      `Получено: host="${host}", port="${port}", database="${dbName}".`
    );
  }
}

/**
 * Возможные расположения .env.
 */
const candidateEnvPaths = [
  path.resolve(process.cwd(), 'backend/.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
];

let loadedEnvPath: string | null = null;

/**
 * Системные переменные имеют приоритет над .env.
 */
const systemDbUrl = process.env.DATABASE_URL?.trim() || '';

/**
 * Загружаем первый .env, содержащий DATABASE_URL.
 */
for (const envPath of candidateEnvPaths) {
  if (!fs.existsSync(envPath)) {
    continue;
  }

  try {
    const content = fs.readFileSync(envPath, 'utf-8');
    const parsed = dotenv.parse(content);

    if (parsed.DATABASE_URL?.trim()) {
      dotenv.config({
        path: envPath,
        override: false,
      });

      loadedEnvPath = envPath;
      break;
    }
  } catch {
    // Продолжаем поиск следующего файла.
  }
}

/**
 * Если файл с DATABASE_URL не найден,
 * загружаем первый существующий .env.
 */
if (!loadedEnvPath) {
  for (const envPath of candidateEnvPaths) {
    if (!fs.existsSync(envPath)) {
      continue;
    }

    dotenv.config({
      path: envPath,
      override: false,
    });

    loadedEnvPath = envPath;
    break;
  }
}

/**
 * Дополнительная загрузка переменных окружения.
 * Уже существующие переменные не перезаписываются.
 */
dotenv.config({ override: false });

/**
 * Итоговый DATABASE_URL.
 */
const resolvedDbUrl =
  systemDbUrl || process.env.DATABASE_URL?.trim() || '';

if (resolvedDbUrl) {
  process.env.DATABASE_URL = resolvedDbUrl;
}

export const LOADED_ENV_PATH =
  loadedEnvPath || '[СИСТЕМНОЕ_ОКРУЖЕНИЕ]';

/**
 * Безопасное логирование конфигурации.
 * Пароль базы данных не выводится.
 */
console.log(
  `[Конфигурация окружения] Загружен: ${LOADED_ENV_PATH}`
);

console.log(
  `[Конфигурация окружения] DATABASE_URL: ${sanitizeUrl(resolvedDbUrl)}`
);

const NODE_ENV = process.env.NODE_ENV?.trim() || 'development';

const jwtSecret =
  process.env.JWT_SECRET?.trim() ||
  (NODE_ENV === 'production'
    ? ''
    : 'alias_desk_dev_jwt_secret_key_2026');

/**
 * Проверка обязательных production-настроек.
 */
if (NODE_ENV === 'production' && !jwtSecret) {
  throw new Error(
    'КРИТИЧЕСКАЯ ОШИБКА: JWT_SECRET должен быть задан в production environment!'
  );
}

if (!resolvedDbUrl) {
  throw new Error(
    'КРИТИЧЕСКАЯ ОШИБКА: DATABASE_URL не задан!'
  );
}

/**
 * Основная конфигурация приложения.
 */
export const ENV = {
  PORT: parseInt(process.env.PORT || '5000', 10),

  NODE_ENV,

  FRONTEND_URL:
    process.env.FRONTEND_URL || 'http://localhost:5173',

  DATABASE_URL: resolvedDbUrl,

  JWT_SECRET: jwtSecret,

  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',

  OTP_CODE_EXPIRATION_HOURS: parseInt(
    process.env.OTP_CODE_EXPIRATION_HOURS || '24',
    10
  ),

  STORAGE_PROVIDER: process.env.STORAGE_PROVIDER || 'local',

  LOCAL_UPLOAD_DIR:
    process.env.LOCAL_UPLOAD_DIR ||
    path.resolve(process.cwd(), 'uploads'),

  MAX_FILE_SIZE_MB: parseInt(
    process.env.MAX_FILE_SIZE_MB || '15',
    10
  ),

  AI_PROVIDER: process.env.AI_PROVIDER || 'gemini',

  AI_API_KEY: process.env.AI_API_KEY || '',

  AI_MODEL: process.env.AI_MODEL || 'gemini-2.5-flash',
};
