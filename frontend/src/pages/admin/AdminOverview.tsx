import React, { useState, useEffect } from 'react';
import {
  Ticket, Clock3, CheckCircle2, AlertCircle, Users, Code2,
  Building2, Plus, ArrowUpRight, Headphones
} from 'lucide-react';
import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';
import { useI18n } from '../../i18n/index.js';
import { TicketItem } from '../../types/ticket.types.js';
import { TicketTable } from '../../components/tickets/TicketTable.js';
import { TicketCard } from '../../components/tickets/TicketCard.js';
import { api } from '../../services/api.js';

interface AdminOverviewProps {
  tickets: TicketItem[];
  onSelectTicket: (ticket: TicketItem) => void;
  onOpenNewTicket: () => void;
  onNavigate: (page: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  tickets,
  onSelectTicket,
  onOpenNewTicket,
  onNavigate,
}) => {
  const { t } = useI18n();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    let isMounted = true;
    api.getOverviewStats().then(data => {
      if (isMounted && data) {
        setStats(data);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [tickets.length]);

  const totalCount = tickets.length;
  const inProgressCount = tickets.filter(tItem => tItem.status === 'IN_PROGRESS').length;
  const resolvedCount = tickets.filter(tItem => tItem.status === 'RESOLVED' || tItem.status === 'CLOSED').length;
  const criticalCount = tickets.filter(tItem => tItem.priority === 'CRITICAL').length;

  const statCards = [
    { label: t.dashboard.totalTickets, value: totalCount, icon: Ticket, color: 'indigo', change: totalCount > 0 ? `${totalCount} всего` : '0' },
    { label: t.dashboard.inProgress, value: inProgressCount, icon: Clock3, color: 'blue', change: inProgressCount > 0 ? `${inProgressCount} в работе` : '0' },
    { label: t.dashboard.resolved, value: resolvedCount, icon: CheckCircle2, color: 'emerald', change: resolvedCount > 0 ? `${resolvedCount} решено` : '0' },
    { label: t.dashboard.critical, value: criticalCount, icon: AlertCircle, color: 'rose', change: criticalCount > 0 ? 'Требует внимания' : '0' },
  ];

  const chartData = stats?.chartData || [
    { day: 'Пн', tickets: 0 },
    { day: 'Вт', tickets: 0 },
    { day: 'Ср', tickets: 0 },
    { day: 'Чт', tickets: 0 },
    { day: 'Пт', tickets: 0 },
    { day: 'Сб', tickets: 0 },
    { day: 'Вс', tickets: 0 },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-10">
      {/* 4 Primary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5">
        {statCards.map(({ label, value, icon: Icon, color, change }) => (
          <div
            key={label}
            className="bg-white rounded-3xl border border-slate-100 p-5 lg:p-6 shadow-2xs hover:shadow-md transition"
          >
            <div className="flex justify-between items-start">
              <div className={`p-3 rounded-2xl bg-${color}-50 text-${color}-600`}>
                <Icon size={22} />
              </div>
              <span className="text-[11px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md">
                {change}
              </span>
            </div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mt-4">
              {label}
            </p>
            <p className="text-2xl lg:text-3xl font-extrabold text-slate-900 mt-1">
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* Chart & Quick Actions Multi-Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recharts Dynamics */}
        <div className="xl:col-span-2 bg-white rounded-3xl border border-slate-100 p-5 lg:p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-base lg:text-lg text-slate-900 tracking-tight">
                {t.dashboard.weeklyDynamics}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Количество обращений по 1С за последние 7 дней
              </p>
            </div>
            <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-xl">
              Ср. время: {stats?.averageResponseTime || (totalCount > 0 ? '15 мин' : '0 мин')}
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="ticketTrend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderRadius: '16px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="tickets"
                  stroke="#6366f1"
                  strokeWidth={3}
                  fill="url(#ticketTrend)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Actions Panel */}
        <div className="bg-white rounded-3xl border border-slate-100 p-5 lg:p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-base lg:text-lg text-slate-900 tracking-tight mb-1">
              {t.dashboard.quickActions}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Быстрый переход к часто используемым операциям
            </p>

            <div className="space-y-2">
              <button
                onClick={onOpenNewTicket}
                className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-indigo-50/60 hover:bg-indigo-50 text-indigo-700 font-bold text-xs transition"
              >
                <Plus size={18} />
                <span>Зарегистрировать заявку 1С</span>
              </button>

              <button
                onClick={() => onNavigate('clients')}
                className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition"
              >
                <Users size={18} className="text-indigo-600" />
                <span>Выдать разовый код доступа (OTP)</span>
              </button>

              <button
                onClick={() => onNavigate('companies')}
                className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition"
              >
                <Building2 size={18} className="text-indigo-600" />
                <span>Организации на обслуживании</span>
              </button>

              <button
                onClick={() => onNavigate('developers')}
                className="w-full flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold text-xs transition"
              >
                <Code2 size={18} className="text-indigo-600" />
                <span>Назначение разработчиков 1С</span>
              </button>
            </div>
          </div>

          <div className="mt-4 p-3.5 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl border border-indigo-100/60 flex items-center gap-3 text-xs">
            <Headphones size={20} className="text-indigo-600 shrink-0" />
            <div>
              <p className="font-bold text-indigo-950">ALIAS DESK v1.0 Production</p>
              <p className="text-[11px] text-indigo-700/80">Alias-Soft IT Services</p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Tickets Section (Adaptive: Table on Desktop, Cards on Mobile) */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xs overflow-hidden">
        <div className="p-5 lg:p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-extrabold text-base lg:text-lg text-slate-900 tracking-tight">
              {t.dashboard.recentTickets}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Последние зарегистрированные обращения клиентов
            </p>
          </div>
          <button
            onClick={() => onNavigate('tickets')}
            className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 transition"
          >
            <span>{t.dashboard.allTickets}</span>
            <ArrowUpRight size={14} />
          </button>
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block">
          {tickets.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <p className="font-semibold text-sm">Обращений пока нет</p>
              <p className="text-xs text-slate-400 mt-1">
                Все поступающие заявки 1С будут отображаться здесь
              </p>
            </div>
          ) : (
            <TicketTable
              tickets={tickets.slice(0, 6)}
              onSelectTicket={onSelectTicket}
            />
          )}
        </div>

        {/* Mobile Compact Cards View */}
        <div className="lg:hidden p-4 space-y-3">
          {tickets.length === 0 ? (
            <div className="py-12 text-center text-slate-400">
              <p className="font-semibold text-sm">Обращений пока нет</p>
              <p className="text-xs text-slate-400 mt-1">
                Все поступающие заявки 1С будут отображаться здесь
              </p>
            </div>
          ) : (
            tickets.slice(0, 4).map((tItem) => (
              <TicketCard
                key={tItem.id}
                ticket={tItem}
                onClick={() => onSelectTicket(tItem)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};
