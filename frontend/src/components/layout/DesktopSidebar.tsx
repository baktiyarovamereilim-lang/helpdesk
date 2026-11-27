import React from 'react';
import {
  LayoutDashboard, Ticket, Users, Building2, BarChart3,
  Settings, Headphones, LogOut, Code2, Shield, Bot, MessageSquare, Plus
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { Role } from '../../types/auth.types.js';

interface DesktopSidebarProps {
  currentPage: string;
  onPageChange: (page: string) => void;
  onOpenNewTicket: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  currentPage,
  onPageChange,
  onOpenNewTicket,
}) => {
  const { user, role, switchRole, logout } = useAuth();
  const { t } = useI18n();

  // Role-based menu links
  const getMenuItems = () => {
    if (role === 'CLIENT') {
      return [
        { id: 'client_tickets', label: t.nav.myTickets, icon: Ticket },
        { id: 'client_ai', label: t.nav.aiAssistant, icon: Bot, badge: '1C AI' },
        { id: 'client_profile', label: t.nav.profile, icon: Settings },
      ];
    }

    if (role === 'DEVELOPER') {
      return [
        { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
        { id: 'tickets', label: t.nav.tickets, icon: Ticket },
        { id: 'messages', label: t.nav.messages, icon: MessageSquare },
        { id: 'ai', label: t.nav.aiAssistant, icon: Bot, badge: '1C' },
      ];
    }

    // OWNER & ADMIN
    return [
      { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
      { id: 'tickets', label: t.nav.tickets, icon: Ticket },
      { id: 'clients', label: t.nav.clients, icon: Users },
      { id: 'companies', label: t.nav.companies, icon: Building2 },
      { id: 'developers', label: t.nav.developers, icon: Code2 },
      { id: 'messages', label: t.nav.messages, icon: MessageSquare },
      { id: 'ai', label: t.nav.aiAssistant, icon: Bot, badge: 'AI' },
      { id: 'reports', label: t.nav.reports, icon: BarChart3 },
      { id: 'settings', label: t.nav.settings, icon: Settings },
    ];
  };

  const menuItems = getMenuItems();

  return (
    <aside className="hidden lg:flex w-64 bg-white border-r border-slate-100 flex-col h-screen sticky top-0 z-40 select-none">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-100/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-100">
            <Headphones size={22} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">ALIAS</span>
              <span className="font-extrabold text-lg tracking-tight text-indigo-600">DESK</span>
            </div>
            <p className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              1C SERVICE DESK
            </p>
          </div>
        </div>

        {/* Company context pill */}
        <div className="mt-4 px-3 py-1.5 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium truncate max-w-[140px]">
            {user?.company?.name || 'Alias-Soft'}
          </span>
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
            role === 'OWNER' ? 'bg-purple-100 text-purple-700' :
            role === 'ADMIN' ? 'bg-indigo-100 text-indigo-700' :
            role === 'DEVELOPER' ? 'bg-blue-100 text-blue-700' :
            'bg-emerald-100 text-emerald-700'
          }`}>
            {t.roles[role]}
          </span>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-1">
        {role === 'CLIENT' && (
          <button
            onClick={onOpenNewTicket}
            className="w-full mb-4 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-md shadow-indigo-100 transition active:scale-[0.98]"
          >
            <Plus size={18} /> {t.nav.newTicket}
          </button>
        )}

        <div className="px-3 mb-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {role === 'CLIENT' ? 'Кабинет клиента' : 'Рабочее пространство'}
          </p>
        </div>

        {menuItems.map(({ id, label, icon: Icon, badge }: any) => {
          const isActive = currentPage === id;
          return (
            <button
              key={id}
              onClick={() => onPageChange(id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-indigo-50 text-indigo-600 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon size={19} className={isActive ? 'text-indigo-600' : 'text-slate-400'} />
                <span>{label}</span>
              </div>
              {badge && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 bg-indigo-100 text-indigo-700 rounded-md">
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Profile & Role Switcher */}
      <div className="p-4 border-t border-slate-100 space-y-3 bg-slate-50/50">
        {/* Quick Role Tester Switcher */}
        <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 shadow-2xs">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1.5">
            <span className="flex items-center gap-1">
              <Shield size={12} className="text-indigo-600" /> Демо-роль:
            </span>
          </div>
          <select
            value={role}
            onChange={(e) => switchRole(e.target.value as Role)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-semibold text-slate-800 outline-none cursor-pointer hover:border-indigo-400 transition"
          >
            <option value="OWNER">Владелец (Owner)</option>
            <option value="ADMIN">Администратор (Admin)</option>
            <option value="DEVELOPER">Разработчик (Dev)</option>
            <option value="CLIENT">Клиент (Client)</option>
          </select>
        </div>

        {/* User Card */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              {user?.fullName?.[0] || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-800 truncate">
                {user?.fullName || 'Пользователь'}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {user?.email || 'user@example.com'}
              </p>
            </div>
          </div>
          <button
            onClick={logout}
            title={t.nav.logout}
            className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};
