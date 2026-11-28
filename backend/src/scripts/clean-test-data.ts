import { prisma } from '../config/db.js';

async function cleanTestData(): Promise<void> {
  console.log('========================================================');
  console.log('   ALIAS DESK — Безопасная очистка тестовых данных');
  console.log('========================================================\n');

  try {
    // 1. Verify Owner account exists to prevent orphan database
    const owner = await prisma.user.findFirst({
      where: { role: 'OWNER' },
    });

    if (!owner) {
      console.error('⛔ ОШИБКА: Аккаунт Владельца не найден! Очистка отменена во избежание потери доступа.');
      process.exit(1);
    }

    console.log(`🛡️ Аккаунт Владельца подтвержден: ${owner.email} (${owner.fullName}) — БУДЕТ СОХРАНЕН.`);

    // 2. Clear Tickets and associated communication
    const deletedMessages = await prisma.ticketMessage.deleteMany();
    console.log(`- Удалено сообщений тикетов: ${deletedMessages.count}`);

    const deletedAttachments = await prisma.attachment.deleteMany();
    console.log(`- Удалено вложений: ${deletedAttachments.count}`);

    const deletedTickets = await prisma.ticket.deleteMany();
    console.log(`- Удалено заявок: ${deletedTickets.count}`);

    // 3. Clear Invitations (OTP codes)
    const deletedInvitations = await prisma.invitation.deleteMany();
    console.log(`- Удалено разовых кодов доступа (OTP): ${deletedInvitations.count}`);

    // 4. Clear Notifications & AI conversations
    const deletedNotifications = await prisma.notification.deleteMany();
    console.log(`- Удалено уведомлений: ${deletedNotifications.count}`);

    await prisma.aIMessage.deleteMany();
    await prisma.aIConversation.deleteMany();

    // 5. Clear Test Users (STRICTLY PRESERVE OWNER)
    const deletedUsers = await prisma.user.deleteMany({
      where: {
        role: { not: 'OWNER' },
      },
    });
    console.log(`- Удалено тестовых пользователей (клиентов/специалистов): ${deletedUsers.count}`);

    // 6. Clear Test Companies
    const deletedCompanies = await prisma.company.deleteMany();
    console.log(`- Удалено тестовых организаций: ${deletedCompanies.count}`);

    // 7. Clean test activity logs (keep Owner setup log)
    const deletedLogs = await prisma.activityLog.deleteMany({
      where: {
        action: { not: 'INITIAL_OWNER_SETUP' },
      },
    });
    console.log(`- Очищено записей аудита: ${deletedLogs.count}`);

    // 8. Verification query
    const remainingUsers = await prisma.user.findMany({ select: { id: true, email: true, role: true } });
    const remainingCompanies = await prisma.company.count();
    const remainingTickets = await prisma.ticket.count();

    console.log('\n========================================================');
    console.log('✅ ОЧИСТКА УСПЕШНО ЗАВЕРШЕНА!');
    console.log('========================================================');
    console.log(`- Сохранено пользователей: ${remainingUsers.length} (${remainingUsers[0].email}, роль ${remainingUsers[0].role})`);
    console.log(`- Компаний в базе: ${remainingCompanies}`);
    console.log(`- Заявок в базе: ${remainingTickets}`);
    console.log('Система ALIAS DESK полностью чиста и готова к вводу реальных данных владельцем!\n');
  } catch (error) {
    console.error('❌ Ошибка во время очистки тестовых данных:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

cleanTestData();
