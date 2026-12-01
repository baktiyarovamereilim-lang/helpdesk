import { PrismaClient, Role, CompanyStatus, TicketCategory, TicketPriority, TicketStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting ALIAS DESK database seed...');

  // Clear existing demo tables (safe in development)
  await prisma.activityLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.ticketMessage.deleteMany();
  await prisma.ticket.deleteMany();
  await prisma.invitation.deleteMany();
  await prisma.aIMessage.deleteMany();
  await prisma.aIConversation.deleteMany();
  await prisma.aIKnowledgeBase.deleteMany();
  await prisma.user.deleteMany();
  await prisma.company.deleteMany();

  // 1. Create Companies
  const aliasSoft = await prisma.company.create({
    data: {
      name: 'Alias-Soft',
      bin: '190540023411',
      contractNumber: 'VENDOR-001',
      status: CompanyStatus.ACTIVE,
      email: 'support@alias-soft.kz',
      phone: '+7 (7172) 99-88-77',
      address: 'г. Астана, ул. Достык 18, БЦ Москва',
      notes: 'Главная IT-компания поставщик услуг 1C',
    },
  });

  const astanaTrade = await prisma.company.create({
    data: {
      name: 'Astana Trade',
      bin: '200840019283',
      contractNumber: 'ALS-1С-2024/08',
      status: CompanyStatus.ACTIVE,
      email: 'office@astanatrade.kz',
      phone: '+7 (7172) 45-67-89',
      address: 'г. Астана, пр. Республики 42',
      notes: 'Договор комплексного сопровождения 1С:Бухгалтерия + УТ',
    },
  });

  const globalFinance = await prisma.company.create({
    data: {
      name: 'Global Finance',
      bin: '180240039481',
      contractNumber: 'ALS-1С-2023/15',
      status: CompanyStatus.ACTIVE,
      email: 'buh@globalfinance.kz',
      phone: '+7 (727) 311-22-33',
      address: 'г. Алматы, пр. Аль-Фараби 77',
      notes: 'Аутсорсинг бухгалтерии, 1С:Бухгалтерия КОРП',
    },
  });

  const smartGroup = await prisma.company.create({
    data: {
      name: 'Smart Group',
      bin: '210640092102',
      contractNumber: 'ALS-1С-2024/19',
      status: CompanyStatus.ACTIVE,
      email: 'info@smartgroup.kz',
    },
  });

  const capitalLogistics = await prisma.company.create({
    data: {
      name: 'Capital Logistics',
      bin: '191140081293',
      contractNumber: 'ALS-1С-2022/41',
      status: CompanyStatus.ACTIVE,
      email: 'dispatch@capitallog.kz',
    },
  });

  console.log('✅ Created 5 Companies');

  // 2. Create Users for all 4 roles
  const seedDefaultPassword = process.env.SEED_DEFAULT_PASSWORD?.trim();

  if (!seedDefaultPassword) {
    throw new Error('SEED_DEFAULT_PASSWORD is required for seeding.');
  }

  const defaultPasswordHash = await bcrypt.hash(seedDefaultPassword, 10);

  // OWNER
  const owner = await prisma.user.create({
    data: {
      fullName: 'Главный Владелец',
      email: 'owner@example.com',
      phone: '+7 (701) 111-22-33',
      role: Role.OWNER,
      companyId: aliasSoft.id,
      passwordHash: defaultPasswordHash,
    },
  });

  // ADMIN
  const admin = await prisma.user.create({
    data: {
      fullName: 'Александр Иванов',
      email: 'admin@example.com',
      phone: '+7 (701) 222-33-44',
      role: Role.ADMIN,
      companyId: aliasSoft.id,
      passwordHash: defaultPasswordHash,
    },
  });

  // DEVELOPER
  const developer = await prisma.user.create({
    data: {
      fullName: 'Данияр Садыков',
      email: 'developer@example.com',
      phone: '+7 (701) 333-44-55',
      role: Role.DEVELOPER,
      companyId: aliasSoft.id,
      passwordHash: defaultPasswordHash,
    },
  });

  // CLIENT 1 (Astana Trade)
  const client1 = await prisma.user.create({
    data: {
      fullName: 'Ержан Алиев',
      email: 'client@example.com',
      phone: '+7 (701) 444-55-66',
      role: Role.CLIENT,
      companyId: astanaTrade.id,
      passwordHash: defaultPasswordHash,
    },
  });

  // CLIENT 2 (Global Finance)
  const client2 = await prisma.user.create({
    data: {
      fullName: 'Айгерим Нурланова',
      email: 'client2@example.com',
      phone: '+7 (701) 555-66-77',
      role: Role.CLIENT,
      companyId: globalFinance.id,
      passwordHash: defaultPasswordHash,
    },
  });

  console.log('✅ Created Users for OWNER, ADMIN, DEVELOPER, and CLIENT');

  // 3. Create One-Time Password Invitation for Client 1
const activePlainCode = process.env.SEED_CLIENT_OTP?.trim();

if (!activePlainCode) {
  throw new Error('SEED_CLIENT_OTP is required for seeding.');
}

const activeCodeHash = await bcrypt.hash(activePlainCode, 10); 

 await prisma.invitation.create({
    data: {
      userId: client1.id,
      companyId: astanaTrade.id,
      createdById: admin.id,
      codeHash: activeCodeHash,
      codeMask: 'ALS-****20',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    },
  });

  console.log(`🔑 Created Active OTP Invitation for Client (${client1.email}): Code = ${activePlainCode}`);

  // 4. Create Support Tickets
  const ticket1 = await prisma.ticket.create({
    data: {
      id: 'ALS-1042',
      title: 'Ошибка при закрытии месяца в 1С:Бухгалтерия',
      description: 'При проведении операции закрытия месяца за ноябрь 2026 года возникает ошибка деления на ноль при расчёте себестоимости по счёту 8110. Не закрывается счёт 2010.',
      category: TicketCategory.ONEC_ERROR,
      priority: TicketPriority.HIGH,
      status: TicketStatus.IN_PROGRESS,
      companyId: astanaTrade.id,
      clientId: client1.id,
      assignedDeveloperId: developer.id,
    },
  });

  const ticket2 = await prisma.ticket.create({
    data: {
      id: 'ALS-1041',
      title: 'Не формируется регламентированный отчёт ФНО 300.00',
      description: 'После обновления релиза конфигурации при автозаполнении формы 300.00 строка 300.00.001 не собирает данные по электронным счетам-фактурам с признаком НДС.',
      category: TicketCategory.ONEC_ERROR,
      priority: TicketPriority.CRITICAL,
      status: TicketStatus.NEW,
      companyId: globalFinance.id,
      clientId: client2.id,
    },
  });

  await prisma.ticket.create({
    data: {
      id: 'ALS-1040',
      title: 'Плановое обновление нетиповой конфигурации 1С',
      description: 'Требуется накатить обновление типового релиза 3.0.52 с сохранением доработок блока логистики от Alias-Soft.',
      category: TicketCategory.UPDATES,
      priority: TicketPriority.MEDIUM,
      status: TicketStatus.RESOLVED,
      companyId: smartGroup.id,
      clientId: client1.id,
      assignedDeveloperId: developer.id,
      resolutionSummary: 'Конфигурация успешно обновлена, модули доработок объединены без конфликтов.',
      closedAt: new Date(),
    },
  });

  await prisma.ticket.create({
    data: {
      id: 'ALS-1039',
      title: 'Не работает синхронизация данных с Kaspi Pay',
      description: 'Выписки из банка не загружаются автоматически по регламентному заданию. Ошибка авторизации токена API.',
      category: TicketCategory.CONFIGURATION,
      priority: TicketPriority.HIGH,
      status: TicketStatus.IN_PROGRESS,
      companyId: capitalLogistics.id,
      clientId: client1.id,
      assignedDeveloperId: developer.id,
    },
  });

  console.log('✅ Created 1C Support Tickets');

  // 5. Create Ticket Messages (Public & Internal)
  await prisma.ticketMessage.create({
    data: {
      ticketId: ticket1.id,
      senderId: client1.id,
      content: 'Добрый день! Пожалуйста, помогите. До 20 числа нужно сдать отчётность, а закрытие месяца зависает на этапе корректировки себестоимости.',
      isInternal: false,
    },
  });

  await prisma.ticketMessage.create({
    data: {
      ticketId: ticket1.id,
      senderId: developer.id,
      content: 'Здравствуйте, Ержан! Принял заявку в работу. Проверьте, пожалуйста, нет ли отрицательных остатков в оборотно-сальдовой ведомости по счёту 1310 за ноябрь.',
      isInternal: false,
    },
  });

  // INTERNAL NOTE (Only visible to Developer, Admin, Owner)
  await prisma.ticketMessage.create({
    data: {
      ticketId: ticket1.id,
      senderId: developer.id,
      content: '🔒 ВНУТРЕННЯЯ ЗАМЕТКА: У клиента в базе Astana Trade есть ручные проводки по счёту 8110 без указания номенклатурной группы. Потребуется подключиться через AnyDesk и исправить аналитику субконто.',
      isInternal: true,
    },
  });

  console.log('✅ Created Public Messages and Internal Staff Notes');

  // 6. Preload AI Knowledge Base
  await prisma.aIKnowledgeBase.createMany({
    data: [
      {
        category: TicketCategory.ONEC_ERROR,
        question: 'Как исправить ошибку «Поле объекта не обнаружено» в 1С?',
        answer: 'Ошибка означает, что программный код пытается обратиться к реквизиту, которого нет в объекте. Решение: 1) Очистите кэш 1С (папки в %localappdata%\\1C\\1Cv8); 2) Запустите Конфигуратор → Тестирование и исправление; 3) Если ошибка в доработанной внешней печатной форме — обновите версию обработки под текущий релиз 1С.',
        keywords: ['поле объекта не обнаружено', 'кэш 1с', 'ошибка модуля'],
        sourceDoc: 'База знаний Alias-Soft',
      },
      {
        category: TicketCategory.DATABASE_ISSUE,
        question: 'Что делать при ошибке «Ошибка блокировки транзакции. Превышено время ожидания»?',
        answer: 'Причина — конкурентный доступ пользователей к одним таблицам (обычно документы проведения или регистры накопления). Шаги: 1) В Консоли администрирования 1С проверьте фоновые задания; 2) Завершите зависшие пользовательские сеансы; 3) В PostgreSQL проверьте параметры max_locks_per_transaction и lock_timeout.',
        keywords: ['блокировка транзакции', 'дедлок', 'deadlock', 'превышено время ожидания'],
        sourceDoc: 'Регламент оптимизации СУБД Alias-Soft',
      },
    ],
  });

  console.log('✅ Preloaded 1C Knowledge Base');
  console.log('\n🚀 ALIAS DESK database seed completed successfully!\n');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
