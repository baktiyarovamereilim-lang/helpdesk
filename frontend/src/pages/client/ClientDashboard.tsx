import React, { useState } from 'react';
import {
  Ticket, Plus, Bot, Clock, CheckCircle2, AlertCircle,
  Building2, ShieldCheck, ArrowRight, MessageSquare
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { TicketItem } from '../../types/ticket.types.js';
import { TicketCard } from '../../components/tickets/TicketCard.js';

interface ClientDashboardProps {
  tickets: TicketItem[];
  onSelectTicket: (ticket: TicketItem) => void;
  onOpenNewTicket: () => void;
  onOpenAI: () => void;
}

export const ClientDashboard: React.FC<ClientDashboardProps> = ({
  tickets,
  onSelectTicket,
  onOpenNewTicket,
  onOpenAI,
}) => {
  const { user } = useAuth();
  const { t } = useI18n();
  const [filter, setFilter] = useState<'ALL' | 'IN_PROGRESS' | 'RESOLVED'>('ALL');

  // Client only sees their own company tickets
  const myCompanyTickets = tickets.filter(tItem =>
    !user?.companyId || tItem.companyId === user.companyId || tItem.company?.name === user.company?.name
  );

  const filteredTickets = myCompanyTickets.filter(tItem => {
    if (filter === 'IN_PROGRESS') return tItem.status === 'IN_PROGRESS' || tItem.status === 'NEW' || tItem.status === 'ACCEPTED';
    if (filter === 'RESOLVED') return tItem.status === 'RESOLVED' || tItem.status === 'CLOSED';
    return true;
  });

  const activeCount = myCompanyTickets.filter(tItem => tItem.status === 'IN_PROGRESS' || tItem.status === 'NEW').length;
  const resolvedCount = myCompanyTickets.filter(tItem => tItem.status === 'RESOLVED' || tItem.status === 'CLOSED').length;

  return (
    <div className="space-y-6 pb-24 lg:pb-10">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-br from-indigo-700 via-indigo-600 to-purple-700 rounded-3xl p-6 lg:p-8 text-white shadow-xl shadow-indigo-100 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-indigo-100 text-xs font-semibold backdrop-blur-md mb-3">
            <Building2 size={13} />
            <span>{user?.company?.name || 'Личный кабинет'}</span>
          </div>
          <h1 className="text-2xl lg:text-3xl font-extrabold tracking-tight">
            Здравствуйте, {user?.fullName || 'Уважаемый клиент'}! 👋
          </h1>
          <p className="text-indigo-100 text-sm mt-1 max-w-xl">
            Портал технической поддержки и сопровождения 1С компании Alias-Soft. Задавайте вопросы AI или создавайте заявки инженерам.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
          <button
            onClick={onOpenNewTicket}
            className="bg-white text-indigo-700 hover:bg-indigo-50 font-extrabold px-6 py-3.5 rounded-2xl flex items-center justify-center gap-2 text-sm shadow-md transition active:scale-95"
          >
            <Plus size={18} strokeWidth={2.5} />
            <span>{t.nav.newTicket}</span>
          </button>
          <button
            onClick={onOpenAI}
            className="bg-white/20 hover:bg-white/30 text-white font-bold px-5 py-3.5 rounded-2xl flex items-center justify-center gap-2 text-sm backdrop-blur-md transition active:scale-95"
          >
            <Bot size={18} />
            <span>ALIAS AI</span>
          </button>
        </div>
      </div>

      {/* Info & Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Card 1: Active Tickets */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {t.dashboard.inProgress}
            </p>
            <p className="text-2xl lg:text-3xl font-extrabold text-slate-800 mt-1">
              {activeCount}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock size={22} />
          </div>
        </div>

        {/* Card 2: Resolved Tickets */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              {t.dashboard.resolved}
            </p>
            <p className="text-2xl lg:text-3xl font-extrabold text-slate-800 mt-1">
              {resolvedCount}
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 size={22} />
          </div>
        </div>

        {/* Card 3: SLA Contract */}
        <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Договор обслуживания
            </p>
            <p className="text-sm font-extrabold text-slate-800 mt-1 truncate max-w-[150px]">
              {user?.company?.contractNumber || 'ALS-1С-АКТИВЕН'}
            </p>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md inline-block mt-1">
              SLA 24/7 Активен
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <ShieldCheck size={22} />
          </div>
        </div>
      </div>

      {/* Tickets Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg lg:text-xl font-extrabold text-slate-900 tracking-tight">
              {t.nav.myTickets}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Обращения организации {user?.company?.name} в компанию Alias-Soft
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold self-start">
            <button
              onClick={() => setFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filter === 'ALL' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              Все ({myCompanyTickets.length})
            </button>
            <button
              onClick={() => setFilter('IN_PROGRESS')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filter === 'IN_PROGRESS' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              В работе ({activeCount})
            </button>
            <button
              onClick={() => setFilter('RESOLVED')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filter === 'RESOLVED' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500'
              }`}
            >
              Решено ({resolvedCount})
            </button>
          </div>
        </div>

        {/* Tickets Grid / List */}
        {filteredTickets.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-slate-100 text-center space-y-3">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
              <Ticket size={24} />
            </div>
            <p className="font-bold text-slate-700 text-sm">У вас пока нет активных заявок</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Если в вашей 1С возникла ошибка или требуется доработка — нажмите кнопку ниже для создания обращения.
            </p>
            <button
              onClick={onOpenNewTicket}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <Plus size={16} /> Создать обращение
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTickets.map((tItem) => (
              <TicketCard
                key={tItem.id}
                ticket={tItem}
                onClick={() => onSelectTicket(tItem)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
