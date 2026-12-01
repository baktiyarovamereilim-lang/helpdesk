
import { User, Role } from '../types/auth.types.js';
import { TicketItem, TicketMessage } from '../types/ticket.types.js';
import { CompanyItem } from '../types/company.types.js';

const API_BASE = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`;

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('alias_desk_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  // First-Run System Setup Check & Owner Wizard
  async getSetupStatus(): Promise<{ success: boolean; hasOwner: boolean; ownerCount: number }> {
    try {
      const res = await fetch(`${API_BASE}/auth/setup-status`);
      if (res.ok) {
        return await res.json();
      }
    } catch (e) {
      console.warn('Failed to fetch setup status:', e);
    }
    return { success: true, hasOwner: true, ownerCount: 1 };
  },

  async setupInitialOwner(payload: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
  }): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/setup-owner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка создания учетной записи владельца');
    localStorage.setItem('alias_desk_token', data.token);
    return data;
  },

  // Authentication
  async loginWithCode(email: string, code: string): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/login/code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка входа по разовому коду');
    localStorage.setItem('alias_desk_token', data.token);
    return data;
  },

  async loginWithPassword(email: string, password: string): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/login/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Неверный адрес эл. почты или пароль');
    localStorage.setItem('alias_desk_token', data.token);
    return data;
  },

  async switchDemoRole(role: Role): Promise<{ user: User; token: string }> {
    const res = await fetch(`${API_BASE}/auth/demo/switch-role`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка смены роли');
    localStorage.setItem('alias_desk_token', data.token);
    return data;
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
        return Array.isArray(data.data) ? data.data : [];
      }
    } catch (e) {
      console.error('Error fetching tickets:', e);
    }
    return [];
  },

  async getTicketById(ticketId: string): Promise<TicketItem | null> {
    try {
      const res = await fetch(`${API_BASE}/tickets/${ticketId}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return data.data || null;
      }
    } catch (e) {
      console.error('Error fetching ticket details:', e);
    }
    return null;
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

  // Delete ticket
  async deleteTicket(ticketId: string): Promise<void> {
    const res = await fetch(`${API_BASE}/tickets/${encodeURIComponent(ticketId)}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.message || 'Ошибка удаления заявки');
    }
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

  // Chat & Messages (PostgreSQL persisted)
  async getMessages(ticketId: string): Promise<TicketMessage[]> {
    try {
      const res = await fetch(`${API_BASE}/messages/${ticketId}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data.data) ? data.data : [];
      }
    } catch (e) {
      console.error('Error fetching messages:', e);
    }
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

  // Companies Management
  async getCompanies(): Promise<CompanyItem[]> {
    try {
      const res = await fetch(`${API_BASE}/companies`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data.data) ? data.data : [];
      }
    } catch (e) {
      console.error('Error fetching companies:', e);
    }
    return [];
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

  async updateCompany(id: string, companyData: any): Promise<CompanyItem> {
    const res = await fetch(`${API_BASE}/companies/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(companyData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка обновления компании');
    return data.data;
  },

  // Users Management
  async getUsers(params: Record<string, string> = {}): Promise<User[]> {
    try {
      const query = new URLSearchParams(params).toString();
      const res = await fetch(`${API_BASE}/users?${query}`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data.data) ? data.data : [];
      }
    } catch (e) {
      console.error('Error fetching users:', e);
    }
    return [];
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

  async createStaff(staffData: any): Promise<any> {
    const res = await fetch(`${API_BASE}/users/staff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(staffData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка создания сотрудника');
    return data;
  },

  async updateUser(userId: string, userData: any): Promise<any> {
    const res = await fetch(`${API_BASE}/users/${userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...getAuthHeader() },
      body: JSON.stringify(userData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка обновления пользователя');
    return data.data;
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

  // Invitations (One-Time Access Codes)
  async listInvitations(): Promise<any[]> {
    try {
      const res = await fetch(`${API_BASE}/invitations`, {
        headers: getAuthHeader(),
      });
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data.data) ? data.data : [];
      }
    } catch (e) {
      console.error('Error fetching invitations:', e);
    }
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

  // ALIAS AI Assistant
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
    } catch (e) {
      console.error('AI chat error:', e);
    }

    const isError = message.toLowerCase().includes('закрыти') || message.toLowerCase().includes('ошибк');
    return {
      success: true,
      message: {
        id: `ai-${Date.now()}`,
        role: 'ASSISTANT',
        content: `### Рекомендация ALIAS AI по обращению:
«${message}»

1. **Проверьте корректность заполнения реквизитов** в документах 1С за текущий период.
2. **Очистите локальный кэш пользователя 1С** и повторите операцию.
3. Если ошибка сохраняется, нажмите кнопку ниже для создания официального обращения в Alias-Soft.`,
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
    } catch (e) {
      console.error('Error fetching analytics:', e);
    }
    return {
      totalTickets: 0,
      newTickets: 0,
      inProgressTickets: 0,
      resolvedTickets: 0,
      criticalTickets: 0,
      totalClients: 0,
      activeDevelopers: 0,
      companiesCount: 0,
      averageResponseTime: '0 мин',
      chartData: [
        { day: 'Пн', tickets: 0 },
        { day: 'Вт', tickets: 0 },
        { day: 'Ср', tickets: 0 },
        { day: 'Чт', tickets: 0 },
        { day: 'Пт', tickets: 0 },
        { day: 'Сб', tickets: 0 },
        { day: 'Вс', tickets: 0 },
      ],
      companyStats: [],
    };
  },
};
