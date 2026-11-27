import React from 'react';
import { ChevronRight, Clock, MessageSquare, Paperclip, Building2 } from 'lucide-react';
import { TicketItem } from '../../types/ticket.types.js';
import { useI18n } from '../../i18n/index.js';

interface TicketCardProps {
  ticket: TicketItem;
  onClick: () => void;
}

export const TicketCard: React.FC<TicketCardProps> = ({ ticket, onClick }) => {
  const { t } = useI18n();

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'CRITICAL':
        return 'bg-rose-50 text-rose-600 border-rose-200';
      case 'HIGH':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'MEDIUM':
        return 'bg-blue-50 text-blue-600 border-blue-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'RESOLVED':
      case 'CLOSED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'IN_PROGRESS':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'NEW':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs hover:border-indigo-200 hover:shadow-md transition active:scale-[0.99] cursor-pointer"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="font-extrabold text-xs text-indigo-600 bg-indigo-50/60 px-2 py-0.5 rounded-md">
          {ticket.id}
        </span>
        <div className="flex items-center gap-1.5">
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getPriorityStyle(ticket.priority)}`}>
            {t.priorities[ticket.priority]}
          </span>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getStatusStyle(ticket.status)}`}>
            {t.statuses[ticket.status]}
          </span>
        </div>
      </div>

      {/* Title */}
      <h3 className="font-bold text-sm text-slate-800 line-clamp-2 leading-snug mb-2">
        {ticket.title}
      </h3>

      {/* Description Snippet */}
      <p className="text-xs text-slate-500 line-clamp-2 mb-3">
        {ticket.description}
      </p>

      {/* Footer Info */}
      <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-50 pt-2.5">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 font-medium text-slate-600 truncate max-w-[130px]">
            <Building2 size={13} className="text-slate-400 shrink-0" />
            {ticket.company?.name}
          </span>
          {(ticket._count?.messages || 0) > 0 && (
            <span className="flex items-center gap-1">
              <MessageSquare size={13} />
              {ticket._count?.messages}
            </span>
          )}
          {(ticket._count?.attachments || 0) > 0 && (
            <span className="flex items-center gap-1">
              <Paperclip size={13} />
              {ticket._count?.attachments}
            </span>
          )}
        </div>
        <ChevronRight size={16} className="text-slate-300" />
      </div>
    </div>
  );
};
