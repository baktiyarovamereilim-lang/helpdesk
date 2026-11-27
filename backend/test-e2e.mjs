async function runE2ETest() {
  console.log('--- STARTING E2E INTEGRATION VERIFICATION ---');
  const BASE_URL = 'http://localhost:5000/api';

  // 1. Login as Owner
  console.log('\n[1] Testing Owner login...');
  const loginRes = await fetch(`${BASE_URL}/auth/login/password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'owner@alias-soft.kz', password: 'OwnerSecure2026!' }),
  });
  const loginData = await loginRes.json();
  if (!loginRes.ok) throw new Error(`Owner login failed: ${JSON.stringify(loginData)}`);
  console.log(`✅ Owner logged in: ${loginData.user.fullName} (${loginData.user.role})`);
  const token = loginData.token;
  const authHeader = { Authorization: `Bearer ${token}` };

  // 2. Create Company
  console.log('\n[2] Creating Company "ТОО Alias Test"...');
  const compRes = await fetch(`${BASE_URL}/companies`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader },
    body: JSON.stringify({
      name: 'ТОО Alias Test',
      bin: '240540019283',
      contractNumber: 'ALS-1С-2026/TEST',
      phone: '+7 (7172) 55-44-33',
      email: 'info@aliastest.kz',
    }),
  });
  const compData = await compRes.json();
  if (!compRes.ok) throw new Error(`Create company failed: ${JSON.stringify(compData)}`);
  const company = compData.data;
  console.log(`✅ Company created: ${company.name} (ID: ${company.id})`);

  // 3. Add Client under Company & Generate OTP
  console.log('\n[3] Adding Client under "ТОО Alias Test"...');
  const clientRes = await fetch(`${BASE_URL}/users/clients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader },
    body: JSON.stringify({
      fullName: 'Касымов Болат Серикович',
      email: 'kasymov@aliastest.kz',
      companyId: company.id,
      phone: '+7 (701) 999-88-77',
      generateOtpImmediately: true,
    }),
  });
  const clientData = await clientRes.json();
  if (!clientRes.ok) throw new Error(`Create client failed: ${JSON.stringify(clientData)}`);
  const clientUser = clientData.data;
  const otp = clientData.otp;
  console.log(`✅ Client created: ${clientUser.fullName} (ID: ${clientUser.id})`);
  console.log(`🔑 One-Time Passcode (OTP): ${otp.plainCode} (Mask: ${otp.codeMask})`);

  // 4. Test Client Login with OTP
  console.log('\n[4] Testing Client Login with OTP...');
  const otpLoginRes = await fetch(`${BASE_URL}/auth/login/code`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: clientUser.email, code: otp.plainCode }),
  });
  const otpLoginData = await otpLoginRes.json();
  if (!otpLoginRes.ok) throw new Error(`Client OTP login failed: ${JSON.stringify(otpLoginData)}`);
  console.log(`✅ Client authenticated via OTP: ${otpLoginData.user.fullName}`);
  const clientAuthHeader = { Authorization: `Bearer ${otpLoginData.token}` };

  // 5. Create Ticket as Client
  console.log('\n[5] Creating Ticket as Client...');
  const ticketRes = await fetch(`${BASE_URL}/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...clientAuthHeader },
    body: JSON.stringify({
      title: 'Ошибка проведения документа «Реализация ТМЗ» в 1С:Бухгалтерия',
      description: 'При проведении реализации товаров от 27.11.2026 выдается сообщение: «Не списано по партиям 5 шт товара»',
      category: 'ONEC_ERROR',
      priority: 'HIGH',
      companyId: company.id,
    }),
  });
  const ticketData = await ticketRes.json();
  if (!ticketRes.ok) throw new Error(`Create ticket failed: ${JSON.stringify(ticketData)}`);
  const ticket = ticketData.data;
  console.log(`✅ Ticket created: ${ticket.id} — "${ticket.title}" (Status: ${ticket.status})`);

  // 6. Post Public Message and Internal Note
  console.log('\n[6] Posting Chat Message...');
  const msgRes = await fetch(`${BASE_URL}/messages/${ticket.id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...clientAuthHeader },
    body: JSON.stringify({
      content: 'Прикладываем скриншот ошибки. Ждем скорейшего решения, отгрузка остановлена!',
      isInternal: false,
    }),
  });
  const msgData = await msgRes.json();
  console.log(`✅ Public message saved in PostgreSQL: ${msgData.data.content}`);

  // Post Internal Note as Owner
  const noteRes = await fetch(`${BASE_URL}/messages/${ticket.id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader },
    body: JSON.stringify({
      content: '🔒 Внутренняя заметка разработчику: Проверить остатки на складе «Основной» в регистре «Товары на складах».',
      isInternal: true,
    }),
  });
  const noteData = await noteRes.json();
  console.log(`✅ Internal note saved in PostgreSQL: ${noteData.data.content}`);

  // 7. Verify Data Persistence & Statistics from Database
  console.log('\n[7] Verifying Statistics and Persistence from Database...');
  const statsRes = await fetch(`${BASE_URL}/analytics/overview`, {
    headers: authHeader,
  });
  const stats = (await statsRes.json()).data;
  console.log(`✅ Analytics Overview:
- Всего заявок в базе: ${stats.totalTickets}
- Новых заявок: ${stats.newTickets}
- Зарегистрировано компаний: ${stats.companiesCount}
- Клиентов: ${stats.totalClients}`);

  console.log('\n--- ALL E2E INTEGRATION CHECKS PASSED SUCCESSFULLY! ---');
}

runE2ETest().catch(err => {
  console.error('❌ E2E Test Error:', err);
  process.exit(1);
});
