
import React from 'react';
import { TicketItem } from '../../types/ticket.types.js';
import { useI18n } from '../../i18n/index.js';
import { MessageSquare, Paperclip, Trash2 } from 'lucide-react';

interface TicketTableProps {
  tickets: TicketItem[];
  onSelectTicket: (ticket: TicketItem) => void;
  onDeleteTicket?: (ticket: TicketItem) => void;
}

export const TicketTable: React.FC<TicketTableProps> = ({
  tickets,
  onSelectTicket,
  onDeleteTicket,
}) => {
  const { t } = useI18n();

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'CRITICAL':
        return 'bg-rose-50 text-rose-700 border-rose-100';
      case 'HIGH':
        return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'MEDIUM':
        return 'bg-blue-50 text-blue-700 border-blue-100';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-100';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'RESOLVED':
      case 'CLOSED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'IN_PROGRESS':
        return 'bg-indigo-50 text-indigo-700 border-indigo-100';
      case 'NEW':
        return 'bg-purple-50 text-purple-700 border-purple-100';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  if (tickets.length === 0) {
    return (
      <div className="py-16 text-center text-slate-400">
        <p className="font-semibold text-sm">{t.dashboard.noData}</p>
        <p className="text-xs text-slate-400 mt-1">
          Попробуйте изменить параметры поиска или фильтров
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50/80 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-100">
          <tr>
            <th className="px-6 py-4">ID</th>
            <th className="px-6 py-4">Тема обращения</th>
            <th className="px-6 py-4">Компания</th>
            <th className="px-6 py-4">Категория</th>
            <th className="px-6 py-4">Приоритет</th>
            <th className="px-6 py-4">Статус</th>
            <th className="px-6 py-4">Исполнитель</th>
            <th className="px-6 py-4 text-right">Действия</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {tickets.map((tItem) => (
            <tr
              key={tItem.id}
              onClick={() => onSelectTicket(tItem)}
              className="hover:bg-indigo-50/40 cursor-pointer transition select-none group"
            >
              <td className="px-6 py-4 font-bold text-indigo-600 whitespace-nowrap">
                {tItem.id}
              </td>

              <td className="px-6 py-4 max-w-md">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-800 group-hover:text-indigo-600 transition truncate">
                    {tItem.title}
                  </span>

                  {(tItem._count?.messages || 0) > 0 && (
                    <span className="flex items-center text-[10px] text-slate-400 gap-0.5 shrink-0">
                      <MessageSquare size={12} />
                      {tItem._count?.messages}
                    </span>
                  )}

                  {(tItem._count?.attachments || 0) > 0 && (
                    <span className="flex items-center text-[10px] text-slate-400 gap-0.5 shrink-0">
                      <Paperclip size={12} />
                      {tItem._count?.attachments}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 truncate mt-0.5">
                  {tItem.description}
                </p>
              </td>

              <td className="px-6 py-4 font-medium text-slate-600 whitespace-nowrap">
                {tItem.company?.name}
              </td>

              <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                {t.categories[tItem.category] || tItem.category}
              </td>

              <td className="px-6 py-4 whitespace-nowrap">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${getPriorityBadge(tItem.priority)}`}
                >
                  {t.priorities[tItem.priority]}
                </span>
              </td>

              <td className="px-6 py-4 whitespace-nowrap">
                <span
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${getStatusBadge(tItem.status)}`}
                >
                  {t.statuses[tItem.status]}
                </span>
              </td>

              <td className="px-6 py-4 text-xs text-slate-600 whitespace-nowrap">
                {tItem.assignedDeveloper ? (
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px] font-bold">
                      {tItem.assignedDeveloper.fullName[0]}
                    </div>
                    {tItem.assignedDeveloper.fullName}
                  </span>
                ) : (
                  <span className="text-slate-400 italic">Не назначен</span>
                )}
              </td>

              <td className="px-6 py-4 text-right">
                {onDeleteTicket && (
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteTicket(tItem);
                    }}
                    className="inline-flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    title="Удалить заявку"
                    aria-label={`Удалить заявку ${tItem.id}`}
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
