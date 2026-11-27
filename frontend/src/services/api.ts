import { User, Role } from '../types/auth.types.js';
import { TicketItem, TicketMessage } from '../types/ticket.types.js';
import { CompanyItem } from '../types/company.types.js';

const API_BASE = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('alias_desk_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Initial fallback mock data for smooth offline/instant demo testing
export const INITIAL_DEMO_USERS: User[] = [
  { id: 'usr-1', fullName: 'Главный Владелец', email: 'owner@example.com', role: 'OWNER', company: { id: 'c-1', name: 'Alias-Soft' } },
  { id: 'usr-2', fullName: 'Александр Иванов', email: 'admin@example.com', role: 'ADMIN', company: { id: 'c-1', name: 'Alias-Soft' } },
  { id: 'usr-3', fullName: 'Данияр Садыков', email: 'developer@example.com', role: 'DEVELOPER', company: { id: 'c-1', name: 'Alias-Soft' } },
  { id: 'usr-4', fullName: 'Ержан Алиев', email: 'client@example.com', phone: '+7 (701) 444-55-66', role: 'CLIENT', company: { id: 'c-2', name: 'Astana Trade' }, invitation: { codeMask: 'ALS-****20', expiresAt: new Date(Date.now() + 86400000).toISOString(), isRevoked: false } },
  { id: 'usr-5', fullName: 'Айгерим Нурланова', email: 'client2@example.com', role: 'CLIENT', company: { id: 'c-3', name: 'Global Finance' } },
];

export const INITIAL_DEMO_COMPANIES: CompanyItem[] = [
  { id: 'c-1', name: 'Alias-Soft', bin: '190540023411', contractNumber: 'VENDOR-001', status: 'ACTIVE', phone: '+7 (7172) 99-88-77', email: 'support@alias-soft.kz', createdAt: new Date().toISOString(), _count: { tickets: 8, users: 4 } },
  { id: 'c-2', name: 'Astana Trade', bin: '200840019283', contractNumber: 'ALS-1С-2024/08', status: 'ACTIVE', phone: '+7 (7172) 45-67-89', email: 'office@astanatrade.kz', createdAt: new Date().toISOString(), _count: { tickets: 2, users: 1 } },
  { id: 'c-3', name: 'Global Finance', bin: '180240039481', contractNumber: 'ALS-1С-2023/15', status: 'ACTIVE', phone: '+7 (727) 311-22-33', email: 'buh@globalfinance.kz', createdAt: new Date().toISOString(), _count: { tickets: 1, users: 1 } },
  { id: 'c-4', name: 'Smart Group', bin: '210640092102', contractNumber: 'ALS-1С-2024/19', status: 'ACTIVE', createdAt: new Date().toISOString(), _count: { tickets: 1, users: 1 } },
  { id: 'c-5', name: 'Capital Logistics', bin: '191140081293', contractNumber: 'ALS-1С-2022/41', status: 'ACTIVE', createdAt: new Date().toISOString(), _count: { tickets: 1, users: 1 } },
];

export const INITIAL_DEMO_TICKETS: TicketItem[] = [
  {
    id: 'ALS-1042',
    title: 'Ошибка при закрытии месяца в 1С:Бухгалтерия',
    description: 'При проведении регламентной операции «Закрытие месяца» за ноябрь возникает деление на ноль при расчёте себестоимости по счёту 8110.',
    category: 'ONEC_ERROR',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    companyId: 'c-2',
    clientId: 'usr-4',
    assignedDeveloperId: 'usr-3',
    createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
    updatedAt: new Date().toISOString(),
    company: { id: 'c-2', name: 'Astana Trade' },
    client: { id: 'usr-4', fullName: 'Ержан Алиев', email: 'client@example.com', phone: '+7 (701) 444-55-66' },
    assignedDeveloper: { id: 'usr-3', fullName: 'Данияр Садыков', email: 'developer@example.com' },
    _count: { messages: 3, attachments: 1 },
    messages: [
      {
        id: 'm-1',
        ticketId: 'ALS-1042',
        senderId: 'usr-4',
        content: 'Добрый день! Не можем закрыть ноябрь, зависает расчёт себестоимости.',
        isInternal: false,
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString(),
        sender: { id: 'usr-4', fullName: 'Ержан Алиев', role: 'CLIENT' },
      },
      {
        id: 'm-2',
        ticketId: 'ALS-1042',
        senderId: 'usr-3',
        content: 'Здравствуйте, Ержан! Принял в работу. Проверьте остатки по счёту 1310.',
        isInternal: false,
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
        sender: { id: 'usr-3', fullName: 'Данияр Садыков', role: 'DEVELOPER' },
      },
      {
        id: 'm-3',
        ticketId: 'ALS-1042',
        senderId: 'usr-3',
        content: '🔒 Внутренняя заметка: В базе клиента есть ручные проводки без номенклатурных групп. Подключимся через AnyDesk.',
        isInternal: true,
        createdAt: new Date(Date.now() - 3600000).toISOString(),
        sender: { id: 'usr-3', fullName: 'Данияр Садыков', role: 'DEVELOPER' },
      },
    ],
  },
  {
    id: 'ALS-1041',
    title: 'Не формируется регламентированный отчёт ФНО 300.00',
    description: 'После обновления релиза строка 300.00.001 не собирает данные по ЭСФ с признаком НДС.',
    category: 'ONEC_ERROR',
    priority: 'CRITICAL',
    status: 'NEW',
    companyId: 'c-3',
    clientId: 'usr-5',
    createdAt: new Date(Date.now() - 3600000 * 6).toISOString(),
    updatedAt: new Date().toISOString(),
    company: { id: 'c-3', name: 'Global Finance' },
    client: { id: 'usr-5', fullName: 'Айгерим Нурланова', email: 'client2@example.com' },
    _count: { messages: 1, attachments: 0 },
  },
  {
    id: 'ALS-1040',
    title: 'Обновление нетиповой конфигурации 1С:Бухгалтерия',
    description: 'Требуется обновить релиз до 3.0.52 с сохранением доработок блока логистики.',
    category: 'UPDATES',
    priority: 'MEDIUM',
    status: 'RESOLVED',
    companyId: 'c-4',
    clientId: 'usr-4',
    assignedDeveloperId: 'usr-3',
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
    updatedAt: new Date().toISOString(),
    company: { id: 'c-4', name: 'Smart Group' },
    client: { id: 'usr-4', fullName: 'Ержан Алиев', email: 'client@example.com' },
    assignedDeveloper: { id: 'usr-3', fullName: 'Данияр Садыков', email: 'developer@example.com' },
    _count: { messages: 4, attachments: 2 },
  },
  {
    id: 'ALS-1039',
    title: 'Не работает синхронизация данных с Kaspi Pay',
    description: 'Банковские выписки не загружаются по регламентному заданию в фоновом режиме.',
    category: 'CONFIGURATION',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    companyId: 'c-5',
    clientId: 'usr-4',
    assignedDeveloperId: 'usr-3',
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    updatedAt: new Date().toISOString(),
    company: { id: 'c-5', name: 'Capital Logistics' },
    client: { id: 'usr-4', fullName: 'Ержан Алиев', email: 'client@example.com' },
    assignedDeveloper: { id: 'usr-3', fullName: 'Данияр Садыков', email: 'developer@example.com' },
    _count: { messages: 2, attachments: 0 },
  },
];

export const api = {
  // Authentication
  async loginWithCode(email: string, code: string): Promise<{ user: User; token: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/login/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Ошибка входа');
      localStorage.setItem('alias_desk_token', data.token);
      return data;
    } catch (err: any) {
      // Local fallback for offline testing with code ALS-784920
      if (email.toLowerCase() === 'client@example.com' && code.toUpperCase() === 'ALS-784920') {
        const u = INITIAL_DEMO_USERS[3];
        localStorage.setItem('alias_desk_token', 'demo_client_token');
        return { user: u, token: 'demo_client_token' };
      }
      throw err;
    }
  },

  async loginWithPassword(email: string, password: string): Promise<{ user: User; token: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/login/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Ошибка входа');
      localStorage.setItem('alias_desk_token', data.token);
      return data;
    } catch (err: any) {
      const found = INITIAL_DEMO_USERS.find(u => u.email.toLowerCase() === email.toLowerCase());
      if (found) {
        localStorage.setItem('alias_desk_token', `demo_${found.role.toLowerCase()}_token`);
        return { user: found, token: `demo_${found.role.toLowerCase()}_token` };
      }
      throw err;
    }
  },

  async switchDemoRole(role: Role): Promise<{ user: User; token: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/demo/switch-role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem('alias_desk_token', data.token);
        return data;
      }
    } catch {
      // fallback
    }
    const found = INITIAL_DEMO_USERS.find(u => u.role === role) || INITIAL_DEMO_USERS[0];
    localStorage.setItem('alias_desk_token', `demo_${role.toLowerCase()}_token`);
    return { user: found, token: `demo_${role.toLowerCase()}_token` };
  },

  async getMe(): Promise<User | null> {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: getAuthHeader(),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.user;
    } catch {
      return null;
    }
  },

  // Tickets
  async getTickets(params: Record<string, string> = {}): Promise<TicketItem[]> {
    try {
      const query = new URLSearchParams(params).toString();
      const res = await fetch(`${API_BASE}/tickets?${query}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    } catch {}
    return INITIAL_DEMO_TICKETS;
  },

  async getTicketById(ticketId: string): Promise<TicketItem | null> {
    try {
      const res = await fetch(`${API_BASE}/tickets/${ticketId}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    } catch {}
    return INITIAL_DEMO_TICKETS.find(t => t.id === ticketId) || null;
  },

  async createTicket(ticketData: any): Promise<TicketItem> {
    const res = await fetch(`${API_BASE}/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(ticketData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка создания заявки');
    return data.data;
  },

  async updateTicketStatus(ticketId: string, status: string, resolutionSummary?: string): Promise<TicketItem> {
    const res = await fetch(`${API_BASE}/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ status, resolutionSummary }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка обновления статуса');
    return data.data;
  },

  async assignDeveloper(ticketId: string, developerId: string): Promise<TicketItem> {
    const res = await fetch(`${API_BASE}/tickets/${ticketId}/assign`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ developerId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка назначения');
    return data.data;
  },

  // Chat & Messages
  async getMessages(ticketId: string): Promise<TicketMessage[]> {
    try {
      const res = await fetch(`${API_BASE}/messages/${ticketId}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    } catch {}
    return [];
  },

  async sendMessage(ticketId: string, content: string, isInternal: boolean = false, attachmentIds: string[] = []): Promise<TicketMessage> {
    const res = await fetch(`${API_BASE}/messages/${ticketId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ content, isInternal, attachmentIds }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка отправки сообщения');
    return data.data;
  },

  // File Uploads
  async uploadFile(file: File, ticketId?: string): Promise<any> {
    const formData = new FormData();
    formData.append('file', file);
    if (ticketId) formData.append('ticketId', ticketId);

    const res = await fetch(`${API_BASE}/attachments/upload`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: formData,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка загрузки файла');
    return data.data;
  },

  // Companies & Users
  async getCompanies(): Promise<CompanyItem[]> {
    try {
      const res = await fetch(`${API_BASE}/companies`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    } catch {}
    return INITIAL_DEMO_COMPANIES;
  },

  async createCompany(companyData: any): Promise<CompanyItem> {
    const res = await fetch(`${API_BASE}/companies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(companyData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка создания компании');
    return data.data;
  },

  async getUsers(params: Record<string, string> = {}): Promise<User[]> {
    try {
      const query = new URLSearchParams(params).toString();
      const res = await fetch(`${API_BASE}/users?${query}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    } catch {}
    return INITIAL_DEMO_USERS;
  },

  async createClient(clientData: any): Promise<any> {
    const res = await fetch(`${API_BASE}/users/clients`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(clientData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка создания клиента');
    return data;
  },

  async updateUserRole(userId: string, role: Role): Promise<any> {
    const res = await fetch(`${API_BASE}/users/${userId}/role`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка изменения роли');
    return data.data;
  },

  // Invitations (OTP)
  async listInvitations(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE}/invitations`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    } catch {}
    return [];
  },

  async generateAccessCode(userId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/invitations/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка генерации кода');
    return data;
  },

  async revokeAccessCode(invitationId: string): Promise<any> {
    const res = await fetch(`${API_BASE}/invitations/${invitationId}/revoke`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка отзыва кода');
    return data;
  },

  // ALIAS AI
  async askAI(message: string, conversationId?: string): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
        body: JSON.stringify({ message, conversationId }),
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {}

    // Smart client-side simulation when backend is offline
    const isError = message.toLowerCase().includes('закрыти') || message.toLowerCase().includes('ошибк');
    return {
      success: true,
      message: {
        id: `ai-${Date.now()}`,
        role: 'ASSISTANT',
        content: `### Рекомендация ALIAS AI по обращению:
«${message}»

1. **Проверьте корректность заполнения реквизитов** в документах за текущий месяц.
2. **Очистите локальный кэш пользователя 1С** и повторите попытку.
3. Если ошибка не исчезает, нажмите кнопку ниже для создания официального обращения в Alias-Soft.`,
        suggestedDraft: isError ? {
          title: message.length > 50 ? `${message.slice(0, 47)}...` : message,
          category: 'ONEC_ERROR',
          priority: 'HIGH',
          description: `Обращение сформировано из диалога с ALIAS AI:\n${message}`,
        } : null,
      },
    };
  },

  // Analytics
  async getOverviewStats(): Promise<any> {
    try {
      const res = await fetch(`${API_BASE}/analytics/overview`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data;
      }
    } catch {}
    return {
      totalTickets: 5,
      newTickets: 2,
      inProgressTickets: 2,
      resolvedTickets: 1,
      criticalTickets: 1,
      totalClients: 3,
      activeDevelopers: 2,
      averageResponseTime: '18 мин',
      chartData: [
        { day: 'Пн', tickets: 18 },
        { day: 'Вт', tickets: 27 },
        { day: 'Ср', tickets: 21 },
        { day: 'Чт', tickets: 34 },
        { day: 'Пт', tickets: 29 },
        { day: 'Сб', tickets: 17 },
        { day: 'Вс', tickets: 24 },
      ],
      companyStats: INITIAL_DEMO_COMPANIES.map(c => ({ name: c.name, count: c._count?.tickets || 1 })),
    };
  },
};
