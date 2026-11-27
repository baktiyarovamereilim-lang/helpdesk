import React, { useState } from 'react';
import {
  Database, Shield, Bot, Server, CheckCircle2, AlertTriangle,
  Key, RefreshCw, FileText, Check, Copy
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { Role } from '../../types/auth.types.js';

export const SettingsPage: React.FC = () => {
  const { role, switchRole } = useAuth();
  const [copiedDb, setCopiedDb] = useState(false);

  const sampleDbUrl = 'postgresql://alias_user:SECRET_PASSWORD@db.alias-soft.kz:5432/alias_helpdesk?schema=public';

  const handleCopy = () => {
    navigator.clipboard.writeText(sampleDbUrl);
    setCopiedDb(true);
    setTimeout(() => setCopiedDb(false), 2000);
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-10 max-w-5xl">
      <div>
        <h2 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">
          Настройки системы и интеграция БД
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Конфигурация PostgreSQL, параметры ALIAS AI, безопасность и демонстрационные режимы
        </p>
      </div>

      {/* Section 1: PostgreSQL & External Database Connection */}
      <div className="bg-white rounded-3xl p-6 lg:p-7 border border-slate-100 shadow-2xs space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Database size={24} />
            </div>
            <div>
              <h3 className="font-extrabold text-base lg:text-lg text-slate-900">
                Интеграция с базой данных PostgreSQL
              </h3>
              <p className="text-xs text-slate-400">
                Подключение к собственной или корпоративной базе данных компании Alias-Soft
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
            Готово к подключению
          </span>
        </div>

        <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2">
          <p className="text-xs font-bold text-slate-700">Переменная окружения в файле .env:</p>
          <div className="flex items-center justify-between bg-white border border-slate-200 rounded-xl px-3.5 py-2 font-mono text-xs text-indigo-700 overflow-x-auto">
            <span>{sampleDbUrl}</span>
            <button
              onClick={handleCopy}
              className="ml-2 text-slate-400 hover:text-indigo-600 shrink-0"
              title="Копировать"
            >
              {copiedDb ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
            </button>
          </div>
        </div>

        {/* 10 Rules of Database Safety */}
        <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl text-xs text-amber-900 space-y-2">
          <p className="font-bold flex items-center gap-1.5 text-amber-950">
            <AlertTriangle size={15} className="text-amber-600 shrink-0" />
            Регламент подключения корпоративной базы данных Alias-Soft:
          </p>
          <ul className="list-disc list-inside space-y-1 text-amber-800 leading-relaxed pl-1">
            <li>ALIAS DESK использует независимую схему данных и не перезаписывает существующие таблицы 1С.</li>
            <li>При получении бэкапа базы от компании: импортируйте дамп в отдельную схему или инстанс.</li>
            <li>Никакие данные не удаляются автоматически. Все миграции запускаются через Prisma.</li>
            <li>Подробная инструкция подготовлена в файле <strong>docs/DATABASE_SETUP.md</strong>.</li>
          </ul>
        </div>
      </div>

      {/* Section 2: ALIAS AI Assistant Configuration */}
      <div className="bg-white rounded-3xl p-6 lg:p-7 border border-slate-100 shadow-2xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Bot size={24} />
          </div>
          <div>
            <h3 className="font-extrabold text-base lg:text-lg text-slate-900">
              Параметры интеллектуального ассистента ALIAS AI
            </h3>
            <p className="text-xs text-slate-400">
              Модель нейросети, экспертные правила по 1С и база знаний
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-4 bg-slate-50 border border-slate-200/70 rounded-2xl">
            <p className="text-slate-400 font-bold uppercase tracking-wider mb-1">Провайдер AI</p>
            <p className="font-extrabold text-slate-800 text-sm">Google Gemini API / 1C Expert Engine</p>
            <p className="text-slate-500 mt-1">
              При отсутствии API ключа система автоматически работает на встроенном экспертном движке 1С.
            </p>
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200/70 rounded-2xl">
            <p className="text-slate-400 font-bold uppercase tracking-wider mb-1">База знаний</p>
            <p className="font-extrabold text-slate-800 text-sm">Регламенты и частые ошибки 1С</p>
            <p className="text-slate-500 mt-1">
              Предустановлены инструкции по закрытию месяца, конфликтам блокировок и ЭСФ.
            </p>
          </div>
        </div>
      </div>

      {/* Section 3: Demo Role Switcher */}
      <div className="bg-white rounded-3xl p-6 lg:p-7 border border-slate-100 shadow-2xs space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Shield size={24} />
          </div>
          <div>
            <h3 className="font-extrabold text-base lg:text-lg text-slate-900">
              Режим тестирования ролей
            </h3>
            <p className="text-xs text-slate-400">
              Быстрое переключение между 4 ролями для инспекции прав доступа и интерфейсов
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-bold">
          {(['OWNER', 'ADMIN', 'DEVELOPER', 'CLIENT'] as Role[]).map((r) => (
            <button
              key={r}
              onClick={() => switchRole(r)}
              className={`p-3.5 rounded-2xl border text-center transition ${
                role === r
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-100'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200/80'
              }`}
            >
              {r === 'OWNER' && 'Владелец'}
              {r === 'ADMIN' && 'Администратор'}
              {r === 'DEVELOPER' && 'Разработчик'}
              {r === 'CLIENT' && 'Клиент'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
