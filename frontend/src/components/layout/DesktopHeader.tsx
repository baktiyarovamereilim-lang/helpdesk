
import React, { useState } from 'react';
import {
  Bell, Globe, Plus, CheckCircle2, AlertCircle, Info
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';

interface DesktopHeaderProps {
  currentPageTitle: string;
  onOpenNewTicket?: () => void;
  showCreateButton?: boolean;
}

export const DesktopHeader: React.FC<DesktopHeaderProps> = ({
  currentPageTitle,
  onOpenNewTicket,
  showCreateButton = false,
}) => {
  const { user, role } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const [showNotifications, setShowNotifications] = useState(false);

  const [notifications, setNotifications] = useState([
    {
      id: 'n-1',
      title: 'Назначен исполнитель',
      desc: 'По вашей заявке ALS-1042 назначен разработчик Данияр Садыков',
      time: '10 мин назад',
      read: false,
      type: 'info',
    },
    {
      id: 'n-2',
      title: 'Новое сообщение',
      desc: 'Александр Иванов ответил в обращении ALS-1041',
      time: '1 час назад',
      read: false,
      type: 'success',
    },
    {
      id: 'n-3',
      title: 'Разовый код доступа',
      desc: 'Для компании Astana Trade сформирован код ALS-****20',
      time: 'Вчера',
      read: true,
      type: 'alert',
    },
  ]);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <header className="hidden lg:flex items-center justify-between bg-white border-b border-slate-100 px-8 py-4 sticky top-0 z-30">
      {/* Title & Context */}
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
          {currentPageTitle}
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          ALIAS DESK · {t.company} · {user?.company?.name || 'Система'}
        </p>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-4">
        {/* Create Ticket Button */}
        {showCreateButton && onOpenNewTicket && (
          <button
            onClick={onOpenNewTicket}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm shadow-indigo-100 transition active:scale-95"
          >
            <Plus size={16} /> {t.nav.newTicket}
          </button>
        )}

        {/* Language Switcher: RU / EN */}
        <div className="flex items-center bg-slate-50 border border-slate-200/80 rounded-xl p-1 text-xs font-semibold">
          <Globe size={14} className="text-slate-400 ml-1.5 mr-1" />

          <button
            onClick={() => setLanguage('ru')}
            className={`px-2 py-1 rounded-lg transition ${
              language === 'ru'
                ? 'bg-white text-indigo-600 shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            RU
          </button>

          <button
            onClick={() => setLanguage('en')}
            className={`px-2 py-1 rounded-lg transition ${
              language === 'en'
                ? 'bg-white text-indigo-600 shadow-2xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            EN
          </button>
        </div>

        {/* Notification Bell */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-10 h-10 rounded-xl border border-slate-200/80 hover:bg-slate-50 flex items-center justify-center text-slate-600 relative transition"
          >
            <Bell size={18} />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 bg-white border border-slate-100 rounded-2xl shadow-xl p-4 z-50">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <p className="font-bold text-sm text-slate-800">
                  Уведомления
                </p>

                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="text-xs text-indigo-600 hover:underline font-medium"
                  >
                    Прочитать все
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
                {notifications.map(n => (
                  <div
                    key={n.id}
                    className={`py-3 ${!n.read ? 'bg-indigo-50/30' : ''}`}
                  >
                    <div className="flex items-start gap-2.5">
                      {n.type === 'info' && (
                        <Info size={16} className="text-blue-500 mt-0.5" />
                      )}

                      {n.type === 'success' && (
                        <CheckCircle2 size={16} className="text-emerald-500 mt-0.5" />
                      )}

                      {n.type === 'alert' && (
                        <AlertCircle size={16} className="text-amber-500 mt-0.5" />
                      )}

                      <div className="flex-1">
                        <p className="text-xs font-semibold text-slate-800">
                          {n.title}
                        </p>

                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {n.desc}
                        </p>

                        <p className="text-[10px] text-slate-400 mt-1">
                          {n.time}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Badge */}
        <div className="flex items-center gap-3 pl-2 border-l border-slate-100">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">
            {user?.fullName?.[0] || 'A'}
          </div>

          <div className="text-left">
            <p className="text-xs font-bold text-slate-800 leading-tight">
              {user?.fullName || 'Пользователь'}
            </p>

            <p className="text-[11px] text-slate-400 font-medium">
              {t.roles[role]}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
