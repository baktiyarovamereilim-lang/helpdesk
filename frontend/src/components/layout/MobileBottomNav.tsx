import React from 'react';
import {
  LayoutDashboard, Ticket, Users, MessageSquare, Bot, Plus, UserCircle
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';

interface MobileBottomNavProps {
  currentPage: string;
  onPageChange: (page: string) => void;
  onOpenNewTicket: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentPage,
  onPageChange,
  onOpenNewTicket,
}) => {
  const { role } = useAuth();
  const { t } = useI18n();

  if (role === 'CLIENT') {
    return (
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] px-3 py-2 flex items-center justify-around select-none">
        {/* 1. My Tickets */}
        <button
          onClick={() => onPageChange('client_tickets')}
          className={`flex flex-col items-center justify-center min-w-[64px] min-h-[48px] gap-1 transition ${
            currentPage === 'client_tickets' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Ticket size={20} className={currentPage === 'client_tickets' ? 'stroke-[2.5]' : ''} />
          <span className="text-[10px] font-semibold">{t.nav.tickets}</span>
        </button>

        {/* 2. Floating New Ticket Button */}
        <button
          onClick={onOpenNewTicket}
          className="flex flex-col items-center justify-center -mt-6"
        >
          <div className="w-13 h-13 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-700 text-white flex items-center justify-center shadow-lg shadow-indigo-300 active:scale-90 transition">
            <Plus size={26} strokeWidth={2.5} />
          </div>
          <span className="text-[10px] font-bold text-indigo-700 mt-1">Создать</span>
        </button>

        {/* 3. ALIAS AI */}
        <button
          onClick={() => onPageChange('client_ai')}
          className={`flex flex-col items-center justify-center min-w-[64px] min-h-[48px] gap-1 transition ${
            currentPage === 'client_ai' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Bot size={20} className={currentPage === 'client_ai' ? 'stroke-[2.5]' : ''} />
          <span className="text-[10px] font-semibold">ALIAS AI</span>
        </button>

        {/* 4. Profile */}
        <button
          onClick={() => onPageChange('client_profile')}
          className={`flex flex-col items-center justify-center min-w-[64px] min-h-[48px] gap-1 transition ${
            currentPage === 'client_profile' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <UserCircle size={20} className={currentPage === 'client_profile' ? 'stroke-[2.5]' : ''} />
          <span className="text-[10px] font-semibold">{t.nav.profile}</span>
        </button>
      </nav>
    );
  }

  // Staff (Owner, Admin, Developer)
  const staffTabs = [
    { id: 'overview', label: t.nav.overview, icon: LayoutDashboard },
    { id: 'tickets', label: t.nav.tickets, icon: Ticket },
    ...(role !== 'DEVELOPER' ? [{ id: 'clients', label: t.nav.clients, icon: Users }] : []),
    { id: 'messages', label: t.nav.messages, icon: MessageSquare },
    { id: 'ai', label: 'ALIAS AI', icon: Bot },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] px-2 py-1.5 flex items-center justify-around select-none">
      {staffTabs.map(({ id, label, icon: Icon }) => {
        const isActive = currentPage === id;
        return (
          <button
            key={id}
            onClick={() => onPageChange(id)}
            className={`flex flex-col items-center justify-center min-w-[56px] min-h-[46px] gap-0.5 transition ${
              isActive ? 'text-indigo-600 font-bold' : 'text-slate-400 hover:text-slate-700 font-medium'
            }`}
          >
            <Icon size={19} className={isActive ? 'stroke-[2.5]' : ''} />
            <span className="text-[10px] tracking-tight">{label}</span>
          </button>
        );
      })}
    </nav>
  );
};
