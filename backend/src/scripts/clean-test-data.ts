import path from 'path';
import fs from 'fs';
import readline from 'readline';
import { spawnSync } from 'child_process';
import { prisma } from '../config/db.js';
import { ENV, LOADED_ENV_PATH, sanitizeUrl, validateLocalDatabaseConfig } from '../config/env.js';

// Конфигурация окружения и синхронизация DATABASE_URL централизованно управляются в env.ts

const TARGET_OWNER_EMAIL = 'owner@alias-soft.kz';

/**
 * 1. Строгий валидатор строки подключения DATABASE_URL.
 * Проверяет именно тот URL, к которому подключается PrismaClient (ENV.DATABASE_URL),
 * гарантирует совпадение с process.env.DATABASE_URL и разрешает выполнение
 * ТОЛЬКО для локальной базы 'alias_desk' на порту 5433 без утечки паролей в логи.
 */
function validateDatabaseUrl(): void {
  const dbUrl = ENV.DATABASE_URL;
  if (!dbUrl) {
    throw new Error('⛔ КРИТИЧЕСКАЯ ОШИБКА: Переменная DATABASE_URL не обнаружена в ENV/окружении!');
  }

  // Проверка совпадения process.env.DATABASE_URL и ENV.DATABASE_URL
  if (process.env.DATABASE_URL && process.env.DATABASE_URL !== dbUrl) {
    throw new Error(
      '⛔ КРИТИЧЕСКАЯ ОШИБКА: Несоответствие конфигурации! process.env.DATABASE_URL не совпадает с ENV.DATABASE_URL, используемым PrismaClient.'
    );
  }

  // Централизованная строгая проверка ограничений локальной базы (localhost/127.0.0.1, 5433, alias_desk)
  validateLocalDatabaseConfig(dbUrl);

  let host = '';
  let port = '';
  let dbName = '';
  let user = '';

  try {
    const parsed = new URL(dbUrl);
    host = parsed.hostname;
    port = parsed.port;
    dbName = parsed.pathname.replace(/^\//, '').split('?')[0];
    user = parsed.username;
  } catch (err: any) {
    throw new Error('⛔ КРИТИЧЕСКАЯ ОШИБКА: Некорректный формат строки подключения DATABASE_URL. Не удалось распарсить URL.');
  }

  const isLocalHost = host === 'localhost' || host === '127.0.0.1';
  const isPort5433 = port === '5433';
  const isAliasDeskDb = dbName === 'alias_desk';

  if (!isLocalHost || !isPort5433 || !isAliasDeskDb) {
    throw new Error(
      `\n⛔ БЛОКИРОВКА БЕЗОПАСНОСТИ: Очистка базы данных строго запрещена!\n` +
      `Скрипт сконфигурирован разрешать очистку ТОЛЬКО локальной базы "alias_desk" на localhost:5433.\n` +
      `Текущие параметры подключения из DATABASE_URL (безопасное представление без паролей):\n` +
      `  • Конфиг-файл: ${LOADED_ENV_PATH}\n` +
      `  • URL:  ${sanitizeUrl(dbUrl)}\n` +
      `  • Хост: ${host} (разрешено только: localhost или 127.0.0.1)\n` +
      `  • Порт: ${port} (разрешено только: 5433)\n` +
      `  • База: ${dbName} (разрешено только: alias_desk)\n` +
      `  • Пользователь: ${user}\n` +
      `Операция отменена. Внешние базы данных и продуктивные сервера не затронуты!\n`
    );
  }

  console.log(`🔒 [Безопасность] Проверка DATABASE_URL пройдена: разрешенная локальная база (${host}:${port}/${dbName}).`);
  console.log(`   Источник конфигурации: ${LOADED_ENV_PATH}`);
  console.log(`   Подключение: ${sanitizeUrl(dbUrl)}`);
}

/**
 * 2. Активная проверка текущей сессии PostgreSQL через PrismaClient.
 * Гарантирует, что runtime-подключение Prisma указывает ровно на 'alias_desk'.
 */
async function verifyPrismaActiveConnection(): Promise<void> {
  const result: any = await prisma.$queryRaw`
    SELECT current_database() as db, current_user as usr, inet_server_port() as port
  `;
  const currentDb = result[0]?.db;
  if (currentDb !== 'alias_desk') {
    throw new Error(
      `⛔ КРИТИЧЕСКАЯ ОШИБКА: Активное подключение Prisma указывает на базу "${currentDb}", а не "alias_desk"! Очистка отменена.`
    );
  }
  console.log(`🔒 [Безопасность] Активная сессия СУБД подтверждена: база "${currentDb}", пользователь "${result[0]?.usr}".`);
}

/**
 * 2.1 Подтверждает, что Docker-контейнер alias_desk_postgres запущен и обслуживает
 * именно тот кластер и базу данных, к которой подключен PrismaClient.
 * Сверяет уникальный 64-битный system_identifier СУБД из Prisma и из Docker.
 * Если совпадение нельзя подтвердить — блокирует очистку.
 */
async function verifyDockerContainerAlignment(): Promise<void> {
  console.log('🐳 [Docker] Проверка соответствия контейнера alias_desk_postgres и сессии Prisma...');

  // 1. Проверка существования и статуса контейнера в Docker
  const inspectStatus = spawnSync(
    'docker',
    ['inspect', 'alias_desk_postgres', '--format', '{{.State.Status}}'],
    { encoding: 'utf-8' }
  );

  if (inspectStatus.status !== 0 || inspectStatus.stdout.trim() !== 'running') {
    const err = inspectStatus.stderr?.trim() || inspectStatus.stdout?.trim() || 'контейнер не найден';
    throw new Error(
      `⛔ БЛОКИРОВКА БЕЗОПАСНОСТИ: Контейнер "alias_desk_postgres" не запущен или недоступен!\n` +
      `Статус: ${err}. Очистка полностью отменена.`
    );
  }

  // 2. Получение уникального 64-битного system_identifier через PrismaClient (порт 5433)
  let prismaSystemId = '';
  try {
    const prismaClusterRes: any = await prisma.$queryRaw`
      SELECT system_identifier FROM pg_control_system()
    `;
    prismaSystemId = prismaClusterRes[0]?.system_identifier?.toString().trim();
  } catch (err: any) {
    throw new Error(
      `⛔ БЛОКИРОВКА БЕЗОПАСНОСТИ: Не удалось получить system_identifier через PrismaClient!\n` +
      `Ошибка: ${err.message || err}\n` +
      `Очистка полностью отменена. Требуется подтверждение идентичности кластера через pg_control_system().`
    );
  }

  if (!prismaSystemId) {
    throw new Error('⛔ БЛОКИРОВКА БЕЗОПАСНОСТИ: PrismaClient вернул пустой system_identifier! Очистка отменена.');
  }

  // 3. Получение system_identifier напрямую внутри контейнера alias_desk_postgres
  const dockerSysRes = spawnSync(
    'docker',
    ['exec', 'alias_desk_postgres', 'psql', '-U', 'alias_user', '-d', 'alias_desk', '-t', '-A', '-c', 'SELECT system_identifier FROM pg_control_system();'],
    { encoding: 'utf-8' }
  );

  if (dockerSysRes.status !== 0) {
    throw new Error(
      `⛔ БЛОКИРОВКА БЕЗОПАСНОСТИ: Не удалось получить system_identifier внутри контейнера alias_desk_postgres!\n` +
      `Ошибка: ${dockerSysRes.stderr?.trim() || 'неизвестная ошибка'}\n` +
      `Очистка полностью отменена.`
    );
  }

  const dockerSystemId = dockerSysRes.stdout.trim();
  if (!dockerSystemId) {
    throw new Error('⛔ БЛОКИРОВКА БЕЗОПАСНОСТИ: Запрос внутри контейнера вернул пустой system_identifier! Очистка отменена.');
  }

  // 4. Сверка идентификаторов кластера
  if (prismaSystemId !== dockerSystemId) {
    throw new Error(
      `⛔ КРИТИЧЕСКАЯ БЛОКИРОВКА БЕЗОПАСНОСТИ:\n` +
      `Контейнер alias_desk_postgres и PrismaClient подключены к РАЗНЫМ экземплярам СУБД!\n` +
      `  • Prisma system_identifier: ${prismaSystemId}\n` +
      `  • Docker system_identifier: ${dockerSystemId}\n` +
      `Очистка немедленно заблокирована во избежание изменения сторонних баз данных!`
    );
  }

  console.log(`✅ [Docker] Подтверждено: контейнер alias_desk_postgres обслуживает целевой кластер PostgreSQL (system_identifier: ${prismaSystemId}).`);
}

/**
 * 3. Потоковая структурная валидация SQL-дампа БЕЗ загрузки всего файла в оперативную память.
 * Построчно сканирует дамп через поток (ReadableStream), проверяя:
 * - сигнатуру заголовка PostgreSQL
 * - DDL структуры таблиц (CREATE TABLE)
 * - команды загрузки данных (COPY или INSERT)
 * - маркер успешного завершения дампа
 */
async function verifySqlDumpStructure(filePath: string): Promise<void> {
  let hasHeader = false;
  let hasDdl = false;
  let hasDataCommands = false;
  let hasCompleteMarker = false;

  const fileStream = fs.createReadStream(filePath, { encoding: 'utf-8' });
  const rl = readline.createInterface({
    input: fileStream,
    crlfDelay: Infinity,
  });

  try {
    for await (const line of rl) {
      const trimmed = line.trim();
      if (!hasHeader && line.includes('PostgreSQL database dump')) {
        hasHeader = true;
      }
      // DDL: реальная SQL-команда CREATE TABLE (исключаем строки комментариев -- и /*)
      if (!hasDdl && !trimmed.startsWith('--') && !trimmed.startsWith('/*') && trimmed.startsWith('CREATE TABLE')) {
        hasDdl = true;
      }
      // Команды загрузки данных: COPY или INSERT INTO (исключаем строки комментариев -- и /*)
      if (!hasDataCommands && !trimmed.startsWith('--') && !trimmed.startsWith('/*') && (trimmed.startsWith('COPY ') || trimmed.startsWith('INSERT INTO '))) {
        hasDataCommands = true;
      }
      if (line.includes('PostgreSQL database dump complete')) {
        hasCompleteMarker = true;
      }
    }
  } catch (readErr: any) {
    throw new Error(
      `⛔ ОШИБКА ЧТЕНИЯ ДАМПА: Сбой потокового чтения файла "${filePath}"!\n` +
      `Ошибка ввода-вывода (I/O): ${readErr.message || readErr}\n` +
      `Очистка базы данных полностью отменена до начала транзакции.`
    );
  } finally {
    rl.close();
    fileStream.destroy();
  }

  // 1. Проверка сигнатуры заголовка PostgreSQL
  if (!hasHeader) {
    throw new Error(
      `⛔ ОШИБКА ВАЛИДАЦИИ ДАМПА: В файле "${filePath}" отсутствует сигнатура "PostgreSQL database dump"!\n` +
      `Файл поврежден или не является валидным дампом PostgreSQL.`
    );
  }

  // 2. Проверка ключевых DDL структур таблиц
  if (!hasDdl) {
    throw new Error(
      `⛔ ОШИБКА ВАЛИДАЦИИ ДАМПА: В файле "${filePath}" отсутствуют DDL-структуры таблиц (CREATE TABLE)!\n` +
      `Структура дампа некорректна.`
    );
  }

  // 3. Проверка команд вставки данных (COPY или INSERT)
  if (!hasDataCommands) {
    throw new Error(
      `⛔ ОШИБКА ВАЛИДАЦИИ ДАМПА: В файле "${filePath}" отсутствуют команды вставки данных (COPY или INSERT)!\n` +
      `Дамп содержит только структуру (schema-only) без данных таблиц.`
    );
  }

  // 4. Проверка маркера успешного завершения дампа
  if (!hasCompleteMarker) {
    throw new Error(
      `⛔ ОШИБКА ВАЛИДАЦИИ ДАМПА: В файле "${filePath}" отсутствует маркер завершения "PostgreSQL database dump complete"!\n` +
      `Дамп был оборван или сохранен не полностью.`
    );
  }

  console.log(`✅ [Резервное копирование] Потоковая структурная валидация дампа пройдена (заголовок, таблицы, команды данных COPY/INSERT, маркер завершения проверены).`);
}

/**
 * 4. Создание и обязательная проверка резервной копии PostgreSQL ДО начала транзакции.
 * Потоковая запись напрямую в дескриптор файла без ограничений памяти (maxBuffer).
 * Обрабатывает все возможные ошибки (Docker, pg_dump, disk I/O, fs.closeSync, fs.statSync).
 */
async function createPreCleanBackup(): Promise<string> {
  console.log('📦 [Резервное копирование] Создание дампа PostgreSQL перед очисткой...');

  const backupDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFileName = `alias_desk_pre_clean_${timestamp}.sql`;
  const backupFilePath = path.join(backupDir, backupFileName);

  // 1. Открытие дескриптора файла для потоковой записи напрямую на диск (без буферизации в памяти)
  let fileDescriptor: number | null = null;
  try {
    fileDescriptor = fs.openSync(backupFilePath, 'w');
  } catch (openErr: any) {
    throw new Error(
      `⛔ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Не удалось создать/открыть файл бэкапа ("${backupFilePath}")!\n` +
      `Ошибка файловой системы: ${openErr.message || openErr}\n` +
      `Очистка базы данных полностью отменена до начала транзакции.`
    );
  }

  // 2. Потоковый запуск pg_dump через Docker с прямым выводом stdout в дескриптор файла
  let result: any = null;
  let spawnFailureError: Error | null = null;
  let closeError: Error | null = null;

  try {
    result = spawnSync(
      'docker',
      ['exec', 'alias_desk_postgres', 'pg_dump', '-U', 'alias_user', 'alias_desk'],
      {
        stdio: ['ignore', fileDescriptor, 'pipe'], // Потоковая запись в файл, без ограничения памяти maxBuffer
        encoding: 'utf-8',
      }
    );
  } catch (spawnErr: any) {
    spawnFailureError = spawnErr;
  } finally {
    // 3. Закрытие дескриптора файла строго в блоке finally с защитой от повторного закрытия
    if (fileDescriptor !== null) {
      const fdToClose = fileDescriptor;
      fileDescriptor = null; // Немедленный сброс в null исключает повторное закрытие дескриптора
      try {
        fs.closeSync(fdToClose);
      } catch (err: any) {
        closeError = err;
      }
    }
  }

  // 4. Проверка критической ошибки закрытия дескриптора файла (fs.closeSync)
  if (closeError) {
    if (fs.existsSync(backupFilePath)) {
      try { fs.unlinkSync(backupFilePath); } catch {}
    }
    throw new Error(
      `⛔ КРИТИЧЕСКАЯ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Сбой закрытия дескриптора файла бэкапа (fs.closeSync)!\n` +
      `Ошибка файловой системы: ${closeError.message || closeError}\n` +
      `Очистка базы данных полностью отменена до начала транзакции. Неполный файл бэкапа удален.`
    );
  }

  // 5. Проверка сбоя вызова процесса (например, Docker не найден / ENOENT)
  if (spawnFailureError) {
    if (fs.existsSync(backupFilePath)) {
      try { fs.unlinkSync(backupFilePath); } catch {}
    }
    const isDockerNotFound = spawnFailureError.message?.includes('ENOENT');
    throw new Error(
      `⛔ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Не удалось запустить команду Docker / pg_dump!\n` +
      `Ошибка: ${spawnFailureError.message || spawnFailureError}\n` +
      (isDockerNotFound ? '⚠️ ПРИЧИНА: Исполняемый файл docker не найден в PATH системы.\n' : '') +
      `Очистка базы данных полностью отменена до начала транзакции. Никакие данные не изменены!`
    );
  }

  // 6. Проверка внутренних ошибок процесса spawn (включая ENOENT или ошибки ОС)
  if (result?.error) {
    if (fs.existsSync(backupFilePath)) {
      try { fs.unlinkSync(backupFilePath); } catch {}
    }
    const isDockerNotFound = result.error.message?.includes('ENOENT');
    throw new Error(
      `⛔ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Процесс pg_dump завершился с внутренней ошибкой процесса!\n` +
      `Ошибка: ${result.error.message}\n` +
      (isDockerNotFound ? '⚠️ ПРИЧИНА: Исполняемый файл docker не найден в PATH системы.\n' : '') +
      `Очистка базы данных полностью отменена до начала транзакции. Никакие данные не изменены!`
    );
  }

  // 7. Проверка кода завершения pg_dump (Exit code !== 0)
  if (!result || result.status !== 0) {
    const errorMsg = result?.stderr ? result.stderr.toString().trim() : 'Неизвестная ошибка pg_dump';
    if (fs.existsSync(backupFilePath)) {
      try { fs.unlinkSync(backupFilePath); } catch {}
    }
    throw new Error(
      `⛔ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Команда pg_dump завершилась с кодом ошибки ${result?.status}!\n` +
      `Подробности ошибки:\n${errorMsg}\n` +
      `Очистка базы данных полностью отменена до начала транзакции. Никакие данные не были изменены!`
    );
  }

  // 8. Проверка существования файла на диске
  if (!fs.existsSync(backupFilePath)) {
    throw new Error(
      `⛔ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Файл резервной копии "${backupFilePath}" не найден после записи!\n` +
      `Очистка базы данных полностью отменена!`
    );
  }

  // 9. Проверка размера файла > 0 байт с обработкой ошибок fs.statSync()
  let stats: fs.Stats;
  try {
    stats = fs.statSync(backupFilePath);
  } catch (statErr: any) {
    if (fs.existsSync(backupFilePath)) {
      try { fs.unlinkSync(backupFilePath); } catch {}
    }
    throw new Error(
      `⛔ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Не удалось получить сведения о созданном файле дампа (fs.statSync)!\n` +
      `Ошибка файловой системы: ${statErr.message || statErr}\n` +
      `Очистка базы данных полностью отменена до начала транзакции. Неполный файл удален.`
    );
  }

  if (stats.size === 0) {
    if (fs.existsSync(backupFilePath)) {
      try { fs.unlinkSync(backupFilePath); } catch {}
    }
    throw new Error(
      `⛔ ОШИБКА РЕЗЕРВНОГО КОПИРОВАНИЯ: Файл бэкапа "${backupFilePath}" имеет нулевой размер (0 байт)!\n` +
      `Очистка базы данных полностью отменена!`
    );
  }

  console.log(`✅ [Резервное копирование] Код завершения pg_dump: 0 (УСПЕШНО).`);
  console.log(`✅ [Резервное копирование] Файл бэкапа создан потоково: ${backupFilePath}`);
  console.log(`✅ [Резервное копирование] Размер бэкапа: ${(stats.size / 1024).toFixed(1)} КБ (> 0 байт).`);

  // 10. Потоковая структурная валидация содержимого SQL-дампа
  try {
    await verifySqlDumpStructure(backupFilePath);
  } catch (verifyErr) {
    if (fs.existsSync(backupFilePath)) {
      try { fs.unlinkSync(backupFilePath); } catch {}
    }
    throw verifyErr;
  }

  console.log('');
  return backupFilePath;
}

/**
 * 3. Основная транзакционная процедура очистки данных
 */
async function cleanTestData(): Promise<void> {
  console.log('========================================================');
  console.log('   ALIAS DESK — Безопасная транзакционная очистка');
  console.log('========================================================\n');

  try {
    // ШАГ 1: Валидация DATABASE_URL (строго localhost:5433 / alias_desk)
    validateLocalDatabaseConfig(ENV.DATABASE_URL);
    validateDatabaseUrl();

    // ШАГ 1.1: Проверка активного подключения Prisma к реальной СУБД
    await verifyPrismaActiveConnection();

    // ШАГ 1.2: Подтверждение соответствия Docker-контейнера alias_desk_postgres сессии Prisma
    await verifyDockerContainerAlignment();

    // ШАГ 2: Резервная копия ДО начала транзакции
    const backupFile = await createPreCleanBackup();

    let originalPasswordHash = '';
    let initialKbCount = 0;
    let initialSettingsCount = 0;

    // ШАГ 3: Атомарная транзакция по всем таблицам
    await prisma.$transaction(async (tx) => {
      // 3.0 Фиксация исходных счетчиков AIKnowledgeBase и SystemSetting ДО начала любых удалений
      initialKbCount = await tx.aIKnowledgeBase.count();
      initialSettingsCount = await tx.systemSetting.count();
      console.log(`ℹ️ [Контроль неизменности] Зафиксировано ДО удаления: AIKnowledgeBase = ${initialKbCount}, SystemSetting = ${initialSettingsCount}`);

      console.log('🛡️ Поиск и валидация целевого аккаунта Владельца...');

      // 3.1 Поиск целевого аккаунта Владельца
      const targetOwner = await tx.user.findUnique({
        where: { email: TARGET_OWNER_EMAIL },
        select: {
          id: true,
          email: true,
          fullName: true,
          passwordHash: true,
          role: true,
          companyId: true,
        },
      });

      if (!targetOwner) {
        throw new Error(
          `⛔ ОШИБКА: Целевой аккаунт Владельца "${TARGET_OWNER_EMAIL}" не найден в базе данных! Очистка отменена.`
        );
      }

      if (targetOwner.role !== 'OWNER') {
        throw new Error(
          `⛔ ОШИБКА: Пользователь "${TARGET_OWNER_EMAIL}" имеет роль ${targetOwner.role}, а не OWNER! Очистка отменена.`
        );
      }

      if (!targetOwner.passwordHash) {
        throw new Error(
          `⛔ ОШИБКА: У аккаунта Владельца "${TARGET_OWNER_EMAIL}" отсутствует passwordHash! Очистка отменена.`
        );
      }

      originalPasswordHash = targetOwner.passwordHash;
      console.log(`🛡️ Аккаунт Владельца подтвержден: ${targetOwner.email} (${targetOwner.fullName})`);
      console.log(`   Хэш пароля зафиксирован ДО очистки (длина: ${originalPasswordHash.length} симв., значение скрыто в целях безопасности).\n`);

      // 3.2 ЗАЩИТА ОТ КАСКАДНОГО УДАЛЕНИЯ:
      // В схеме Prisma User → Company настроен onDelete: Cascade.
      // Если Owner привязан к компании, которая будет удалена, PostgreSQL каскадно удалит и Owner!
      // Поэтому ПЕРЕД удалением компаний обязательно отвязываем Владельца (companyId = null).
      if (targetOwner.companyId) {
        console.log(`⚠️ Владелец привязан к компании (${targetOwner.companyId}).`);
        await tx.user.update({
          where: { id: targetOwner.id },
          data: { companyId: null },
        });
        console.log(`✅ [Защита каскада] Владелец успешно отвязан от компании (companyId установлен в null).\n`);
      }

      console.log('🗑️ Выполнение транзакционного удаления тестовых данных...');

      // 1. Attachment (вложения зависят от TicketMessage, Ticket и User)
      const deletedAttachments = await tx.attachment.deleteMany();
      console.log(`  • Удалено вложений (Attachment): ${deletedAttachments.count}`);

      // 2. TicketMessage (сообщения зависят от Ticket и User)
      const deletedMessages = await tx.ticketMessage.deleteMany();
      console.log(`  • Удалено сообщений тикетов (TicketMessage): ${deletedMessages.count}`);

      // 3. Ticket (заявки зависят от Company и User)
      const deletedTickets = await tx.ticket.deleteMany();
      console.log(`  • Удалено заявок (Ticket): ${deletedTickets.count}`);

      // 4. Invitation (разовые OTP-коды зависят от Company и User)
      const deletedInvitations = await tx.invitation.deleteMany();
      console.log(`  • Удалено разовых кодов доступа OTP (Invitation): ${deletedInvitations.count}`);

      // 5. Notification (уведомления зависят от User)
      const deletedNotifications = await tx.notification.deleteMany();
      console.log(`  • Удалено уведомлений (Notification): ${deletedNotifications.count}`);

      // 6. AIMessage (сообщения зависят от AIConversation)
      const deletedAIMessages = await tx.aIMessage.deleteMany();
      console.log(`  • Удалено сообщений AI (AIMessage): ${deletedAIMessages.count}`);

      // 7. AIConversation (диалоги зависят от User)
      const deletedAIConversations = await tx.aIConversation.deleteMany();
      console.log(`  • Удалено диалогов AI (AIConversation): ${deletedAIConversations.count}`);

      // 8. ActivityLog: Удаляем тестовые события аудита (зависят от User), сохраняем INITIAL_OWNER_SETUP
      const deletedLogs = await tx.activityLog.deleteMany({
        where: {
          action: { not: 'INITIAL_OWNER_SETUP' },
        },
      });
      console.log(`  • Очищено записей аудита (ActivityLog): ${deletedLogs.count}`);

      // 9. User: Удаляем ВСЕХ пользователей КРОМЕ единственного целевого Owner
      // У них больше нет дочерних записей ни в одной таблице
      const deletedUsers = await tx.user.deleteMany({
        where: {
          id: { not: targetOwner.id },
        },
      });
      console.log(`  • Удалено всех остальных пользователей (User): ${deletedUsers.count}`);

      // 10. Company: Безопасное удаление всех компаний (Owner уже отвязан, остальные пользователи удалены)
      const deletedCompanies = await tx.company.deleteMany();
      console.log(`  • Удалено тестовых компаний (Company): ${deletedCompanies.count}`);

      // 11. AIKnowledgeBase: Сохраняем базу знаний 1С
      const txKbCount = await tx.aIKnowledgeBase.count();
      if (txKbCount !== initialKbCount) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: Количество записей AIKnowledgeBase изменилось внутри транзакции! Было: ${initialKbCount}, стало: ${txKbCount}. Откат.`
        );
      }
      console.log(`  ℹ️ База знаний 1С (AIKnowledgeBase): СОХРАНЕНО ${txKbCount} статей (без изменений)`);

      // 12. SystemSetting: Сохраняем системные настройки
      const txSettingsCount = await tx.systemSetting.count();
      if (txSettingsCount !== initialSettingsCount) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: Количество записей SystemSetting изменилось внутри транзакции! Было: ${initialSettingsCount}, стало: ${txSettingsCount}. Откат.`
        );
      }
      console.log(`  ℹ️ Системные настройки (SystemSetting): СОХРАНЕНО ${txSettingsCount} записей (без изменений)`);

      // 3.3 СТРОГАЯ ИТОГОВАЯ ПРОВЕРКА ВНУТРИ ТРАНЗАКЦИИ
      console.log('\n🔍 Выполнение строгой итоговой проверки внутри транзакции...');
      const survivingUsers = await tx.user.findMany({
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          passwordHash: true,
          companyId: true,
        },
      });

      // Проверка 1: Ровно один пользователь в базе
      if (survivingUsers.length !== 1) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: Ожидался ровно 1 пользователь в базе, но найдено ${survivingUsers.length}! Откат транзакции.`
        );
      }

      const survivor = survivingUsers[0];

      // Проверка 2: Email совпадает с целевым
      if (survivor.email !== TARGET_OWNER_EMAIL) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: Сохраненный пользователь имеет email "${survivor.email}", ожидался "${TARGET_OWNER_EMAIL}"! Откат транзакции.`
        );
      }

      // Проверка 3: Роль строго OWNER
      if (survivor.role !== 'OWNER') {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: Пользователь "${survivor.email}" имеет роль "${survivor.role}", ожидалась "OWNER"! Откат транзакции.`
        );
      }

      // Проверка 4: passwordHash строго не изменился
      if (survivor.passwordHash !== originalPasswordHash) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: passwordHash аккаунта Владельца был изменен! Откат транзакции.`
        );
      }

      // Проверка 5: companyId равен null (не привязан к несуществующей компании)
      if (survivor.companyId !== null) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: companyId аккаунта Владельца не null после удаления компаний! Откат транзакции.`
        );
      }

      console.log('✅ Все строгие проверки внутри транзакции успешно пройдены! Фиксация изменений (COMMIT).\n');
    }, {
      timeout: 30000,
      maxWait: 5000,
    });

    // ШАГ 4 & 5: Независимый аудит и верификация всех 12 таблиц после COMMIT
    try {
      console.log('🔍 [Пост-транзакционный аудит] Запрос фактического состояния всех 12 таблиц после COMMIT...');
      const [
        users,
        companies,
        tickets,
        messages,
        attachments,
        invitations,
        notifications,
        aiConversations,
        aiMessages,
        kbCount,
        settingsCount,
        activityLogs,
      ] = await Promise.all([
        prisma.user.findMany({ select: { id: true, email: true, role: true, fullName: true, companyId: true, passwordHash: true } }),
        prisma.company.count(),
        prisma.ticket.count(),
        prisma.ticketMessage.count(),
        prisma.attachment.count(),
        prisma.invitation.count(),
        prisma.notification.count(),
        prisma.aIConversation.count(),
        prisma.aIMessage.count(),
        prisma.aIKnowledgeBase.count(),
        prisma.systemSetting.count(),
        prisma.activityLog.count(),
      ]);

      console.log('========================================================');
      console.log('       ФАКТИЧЕСКОЕ СОСТОЯНИЕ ВСЕХ 12 ТАБЛИЦ ПОСЛЕ COMMIT');
      console.log('========================================================');
      console.table([
        { '№': 1, Таблица: 'User', Записей: users.length, Описание: `Строго один Владелец (${users[0]?.email})` },
        { '№': 2, Таблица: 'Company', Записей: companies, Описание: 'Чисто (0 организаций)' },
        { '№': 3, Таблица: 'Ticket', Записей: tickets, Описание: 'Чисто (0 заявок)' },
        { '№': 4, Таблица: 'TicketMessage', Записей: messages, Описание: 'Чисто (0 сообщений)' },
        { '№': 5, Таблица: 'Attachment', Записей: attachments, Описание: 'Чисто (0 вложений)' },
        { '№': 6, Таблица: 'Invitation', Записей: invitations, Описание: 'Чисто (0 разовых OTP кодов)' },
        { '№': 7, Таблица: 'Notification', Записей: notifications, Описание: 'Чисто (0 уведомлений)' },
        { '№': 8, Таблица: 'AIConversation', Записей: aiConversations, Описание: 'Чисто (0 диалогов)' },
        { '№': 9, Таблица: 'AIMessage', Записей: aiMessages, Описание: 'Чисто (0 сообщений)' },
        { '№': 10, Таблица: 'AIKnowledgeBase', Записей: kbCount, Описание: 'Сохранено (базовые регламенты 1С)' },
        { '№': 11, Таблица: 'SystemSetting', Записей: settingsCount, Описание: 'Сохранено (конфигурация системы)' },
        { '№': 12, Таблица: 'ActivityLog', Записей: activityLogs, Описание: 'Сохранен лог INITIAL_OWNER_SETUP' },
      ]);

      // 1. Проверка количества пользователей после COMMIT
      if (users.length !== 1) {
        throw new Error(`⛔ КРИТИЧЕСКАЯ ОШИБКА: После COMMIT обнаружено ${users.length} пользователей (ожидался ровно 1)!`);
      }

      const postCleanOwner = users[0];

      // 2. Проверка email и роли сохраненного пользователя
      if (postCleanOwner.email !== TARGET_OWNER_EMAIL || postCleanOwner.role !== 'OWNER') {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: Единственный пользователь в БД: "${postCleanOwner.email}" (${postCleanOwner.role}), ожидался "${TARGET_OWNER_EMAIL}" с ролью OWNER!`
        );
      }

      // 3. Проверка отвязки от удаленных компаний
      if (postCleanOwner.companyId !== null) {
        throw new Error(`⛔ КРИТИЧЕСКАЯ ОШИБКА: У Владельца companyId не null (${postCleanOwner.companyId})!`);
      }

      // 4. Проверка полного удаления тестовых таблиц
      if (companies !== 0) throw new Error(`⛔ ОШИБКА: В таблице Company осталось ${companies} записей!`);
      if (tickets !== 0) throw new Error(`⛔ ОШИБКА: В таблице Ticket осталось ${tickets} записей!`);
      if (messages !== 0) throw new Error(`⛔ ОШИБКА: В таблице TicketMessage осталось ${messages} записей!`);
      if (attachments !== 0) throw new Error(`⛔ ОШИБКА: В таблице Attachment осталось ${attachments} записей!`);
      if (invitations !== 0) throw new Error(`⛔ ОШИБКА: В таблице Invitation осталось ${invitations} записей!`);
      if (notifications !== 0) throw new Error(`⛔ ОШИБКА: В таблице Notification осталось ${notifications} записей!`);
      if (aiConversations !== 0) throw new Error(`⛔ ОШИБКА: В таблице AIConversation осталось ${aiConversations} записей!`);
      if (aiMessages !== 0) throw new Error(`⛔ ОШИБКА: В таблице AIMessage осталось ${aiMessages} записей!`);

      // 5. Проверка неизменности настроек и базы знаний после COMMIT с исходными значениями
      if (kbCount !== initialKbCount) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА ПОСЛЕ COMMIT: Количество записей AIKnowledgeBase изменилось! До очистки: ${initialKbCount}, после COMMIT: ${kbCount}.`
        );
      }
      if (settingsCount !== initialSettingsCount) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА ПОСЛЕ COMMIT: Количество записей SystemSetting изменилось! До очистки: ${initialSettingsCount}, после COMMIT: ${settingsCount}.`
        );
      }

      // 6. Проверка passwordHash Владельца
      if (!postCleanOwner.passwordHash) {
        throw new Error(`⛔ КРИТИЧЕСКАЯ ОШИБКА: passwordHash у "${TARGET_OWNER_EMAIL}" отсутствует после очистки!`);
      }

      // Посимвольное сравнение хэшей без логирования их содержимого
      let isHashIdentical = true;
      let mismatchIndex = -1;

      if (postCleanOwner.passwordHash.length !== originalPasswordHash.length) {
        isHashIdentical = false;
      } else {
        for (let i = 0; i < originalPasswordHash.length; i++) {
          if (originalPasswordHash[i] !== postCleanOwner.passwordHash[i]) {
            isHashIdentical = false;
            mismatchIndex = i;
            break;
          }
        }
      }

      console.log('🔐 [Верификация хэша пароля Владельца до и после очистки]');
      console.log(`   • Длина passwordHash ДО очистки:    ${originalPasswordHash.length} симв. (хэш скрыт)`);
      console.log(`   • Длина passwordHash ПОСЛЕ очистки: ${postCleanOwner.passwordHash.length} симв. (хэш скрыт)`);
      console.log(`   • Длины совпадают:                  ${originalPasswordHash.length === postCleanOwner.passwordHash.length ? 'ДА' : 'НЕТ'}`);
      console.log(`   • Посимвольное сравнение хэшей:     ${isHashIdentical ? 'УСПЕШНО (100% совпадение всех символов)' : `ОШИБКА (несовпадение символа в позиции ${mismatchIndex})`}\n`);

      if (!isHashIdentical) {
        throw new Error(
          `⛔ КРИТИЧЕСКАЯ ОШИБКА: passwordHash Владельца не совпадает посимвольно после очистки базы данных!\n` +
          `Длина до очистки: ${originalPasswordHash.length}, длина после: ${postCleanOwner.passwordHash.length}. Несовпадение в позиции: ${mismatchIndex}.`
        );
      }
    } catch (postCommitError: any) {
      console.error('\n⚠️⚠️⚠️ ВНИМАНИЕ: ОШИБКА НА ЭТАПЕ ПОСТ-ТРАНЗАКЦИОННОЙ ПРОВЕРКИ! ⚠️⚠️⚠️');
      console.error('Транзакция очистки уже была зафиксирована в базе данных (COMMIT)!');
      console.error('Автоматический откат (ROLLBACK) на этом этапе невозможен средствами СУБД.');
      console.error('БЕЗОПАСНОСТЬ: Любые автоматические операции удаления (DROP DATABASE) основной базы СТРОГО ЗАПРЕЩЕНЫ!');
      console.error('Основная база данных "alias_desk" сохранена в текущем состоянии.');
      console.error(`Файл резервной копии сохранен: ${backupFile}\n`);
      console.error('РЕГЛАМЕНТ БЕЗОПАСНОГО АНАЛИЗА И ВОССТАНОВЛЕНИЯ:');
      console.error('1. Предварительная проверка дампа в изолированной временной БД:');
      console.error('   docker exec alias_desk_postgres psql -U alias_user -d postgres -c "CREATE DATABASE alias_desk_recovery OWNER alias_user;"');
      console.error(`   Get-Content -Raw "${backupFile}" | docker exec -i alias_desk_postgres psql -U alias_user -d alias_desk_recovery`);
      console.error('2. Анализ данных и проверка учетной записи Owner во временной БД:');
      console.error('   docker exec alias_desk_postgres psql -U alias_user -d alias_desk_recovery -c "SELECT email, role FROM \\"User\\";"');
      console.error('3. Процедура возврата основной базы:');
      console.error('   Любые действия по перезаписи или пересозданию основной базы "alias_desk" требуют отдельного');
      console.error('   согласованного решения и явного подтверждения пользователя после проверки резервной копии.');
      console.error('4. Очистка временной БД после проверки:');
      console.error('   docker exec alias_desk_postgres psql -U alias_user -d postgres -c "DROP DATABASE alias_desk_recovery;"\n');
      throw postCommitError;
    }

    console.log('========================================================');
    console.log('✅ ОЧИСТКА ЗАВЕРШЕНА УСПЕШНО И БЕЗОПАСНО!');
    console.log('========================================================');
    console.log(`Резервная копия сохранена в: ${backupFile}`);
    console.log('База данных готова к вводу реальных данных владельцем!\n');
  } catch (error: any) {
    console.error('\n❌ ОШИБКА ВЫПОЛНЕНИЯ:');
    console.error(error.message || error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

export {
  createPreCleanBackup,
  verifySqlDumpStructure,
  validateDatabaseUrl,
  verifyPrismaActiveConnection,
  verifyDockerContainerAlignment,
  cleanTestData,
};

// Запуск очистки только при прямом вызове через tsx src/scripts/clean-test-data.ts
const isDirectExecution = process.argv[1] && (
  process.argv[1].endsWith('clean-test-data.ts') ||
  process.argv[1].endsWith('clean-test-data.js')
);

if (isDirectExecution) {
  cleanTestData();
}
