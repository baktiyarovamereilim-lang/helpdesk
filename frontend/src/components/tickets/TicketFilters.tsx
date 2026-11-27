import React from 'react';
import { Search, Filter, X } from 'lucide-react';
import { useI18n } from '../../i18n/index.js';

interface TicketFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (status: string) => void;
  priorityFilter: string;
  onPriorityChange: (priority: string) => void;
  categoryFilter: string;
  onCategoryChange: (category: string) => void;
  onReset: () => void;
}

export const TicketFilters: React.FC<TicketFiltersProps> = ({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  categoryFilter,
  onCategoryChange,
  onReset,
}) => {
  const { t } = useI18n();

  const statuses = [
    { id: 'ALL', label: 'Все' },
    { id: 'NEW', label: t.statuses.NEW },
    { id: 'IN_PROGRESS', label: t.statuses.IN_PROGRESS },
    { id: 'WAITING_CLIENT', label: t.statuses.WAITING_CLIENT },
    { id: 'RESOLVED', label: t.statuses.RESOLVED },
  ];

  const hasActiveFilters = search || statusFilter !== 'ALL' || priorityFilter !== 'ALL' || categoryFilter !== 'ALL';

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs space-y-3">
      {/* Search & Selects */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="flex-1 flex items-center gap-2 border border-slate-200/90 rounded-xl px-3.5 py-2.5 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
          <Search size={18} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.dashboard.searchPlaceholder}
            className="w-full text-sm outline-none bg-transparent text-slate-800 placeholder:text-slate-400"
          />
          {search && (
            <button onClick={() => onSearchChange('')} className="text-slate-400 hover:text-slate-600">
              <X size={16} />
            </button>
          )}
        </div>

        {/* Priority Filter */}
        <select
          value={priorityFilter}
          onChange={(e) => onPriorityChange(e.target.value)}
          className="text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 outline-none hover:border-indigo-400 transition cursor-pointer"
        >
          <option value="ALL">Все приоритеты</option>
          <option value="CRITICAL">Критический</option>
          <option value="HIGH">Высокий</option>
          <option value="MEDIUM">Средний</option>
          <option value="LOW">Низкий</option>
        </select>

        {/* Category Filter */}
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="text-xs font-semibold bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-slate-700 outline-none hover:border-indigo-400 transition cursor-pointer"
        >
          <option value="ALL">Все категории 1С</option>
          <option value="ONEC_ERROR">Ошибки 1С</option>
          <option value="DATABASE_ISSUE">Проблемы с БД</option>
          <option value="INSTALLATION">Установка</option>
          <option value="CONFIGURATION">Настройка</option>
          <option value="UPDATES">Обновления</option>
          <option value="TECH_SUPPORT">Техподдержка</option>
          <option value="OTHER">Прочее</option>
        </select>

        {hasActiveFilters && (
          <button
            onClick={onReset}
            className="text-xs font-semibold text-rose-600 hover:bg-rose-50 px-3 py-2.5 rounded-xl border border-rose-200 transition"
          >
            Сбросить
          </button>
        )}
      </div>

      {/* Horizontal Status Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        <Filter size={14} className="text-slate-400 ml-1 mr-1 shrink-0" />
        {statuses.map((s) => {
          const isActive = statusFilter === s.id;
          return (
            <button
              key={s.id}
              onClick={() => onStatusChange(s.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold whitespace-nowrap transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
