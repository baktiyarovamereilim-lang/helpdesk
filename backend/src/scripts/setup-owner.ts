import { prisma } from '../config/db.js';
import { hashPassword } from '../utils/password.js';

async function setupOwner(): Promise<void> {
  console.log('====================================================');
  console.log('   ALIAS DESK — Мастер первичной настройки Владельца');
  console.log('====================================================\n');

  try {
    // 1. Strict security check: Ensure no OWNER already exists
    const existingOwner = await prisma.user.findFirst({
      where: { role: 'OWNER' },
    });

    if (existingOwner) {
      console.error('⛔ ОШИБКА БЕЗОПАСНОСТИ: Владелец системы (OWNER) уже зарегистрирован.');
      console.error(`Существующий владелец: ${existingOwner.email} (${existingOwner.fullName})`);
      console.error('Создание дополнительных учетных записей Владельца через мастер первичной настройки заблокировано.');
      process.exit(1);
    }

    // 2. Read arguments or environment variables
    const args = process.argv.slice(2);
    const email = (args[0] || process.env.OWNER_EMAIL || 'owner@alias-soft.kz').trim().toLowerCase();
    const password = (args[1] || process.env.OWNER_PASSWORD || 'OwnerSecure2026!').trim();
    const fullName = (args[2] || process.env.OWNER_NAME || 'Руководитель Alias-Soft').trim();

    if (password.length < 8) {
      console.error('⛔ ОШИБКА: Пароль должен содержать минимум 8 символов.');
      process.exit(1);
    }

    console.log(`Создание первой учетной записи Владельца:`);
    console.log(`- Email: ${email}`);
    console.log(`- Имя: ${fullName}`);
    console.log(`- Роль: OWNER\n`);

    // 3. Hash password securely with bcrypt (10 rounds)
    const passwordHash = await hashPassword(password);

    // 4. Create User in PostgreSQL
    const owner = await prisma.user.create({
      data: {
        email,
        fullName,
        role: 'OWNER',
        passwordHash,
        isActive: true,
      },
    });

    // 5. Audit log
    await prisma.activityLog.create({
      data: {
        userId: owner.id,
        action: 'INITIAL_OWNER_SETUP',
        entityType: 'USER',
        entityId: owner.id,
        details: { email, fullName, role: 'OWNER' },
      },
    });

    console.log('✅ Владелец успешно создан и сохранен в базе данных PostgreSQL!');
    console.log(`ID: ${owner.id}`);
    console.log(`Email для входа: ${owner.email}`);
    console.log('\nТеперь вы можете авторизоваться на веб-сайте ALIAS DESK.');
    console.log('====================================================\n');
  } catch (error) {
    console.error('❌ Не удалось создать владельца:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

setupOwner();
