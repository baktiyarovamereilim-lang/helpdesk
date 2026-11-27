import React, { useState } from 'react';
import { Headphones, Globe, Bell, Shield, LogOut } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { Role } from '../../types/auth.types.js';

interface MobileTopBarProps {
  title: string;
}

export const MobileTopBar: React.FC<MobileTopBarProps> = ({ title }) => {
  const { user, role, switchRole, logout } = useAuth();
  const { language, setLanguage, t } = useI18n();
  const [showRoleDrawer, setShowRoleDrawer] = useState(false);

  return (
    <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <Headphones size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="font-extrabold text-sm text-slate-900 tracking-tight">ALIAS</span>
              <span className="font-extrabold text-sm text-indigo-600 tracking-tight">DESK</span>
            </div>
            <p className="text-[9px] font-semibold text-slate-400 -mt-0.5">
              {user?.company?.name || 'Alias-Soft'}
            </p>
          </div>
        </div>

        {/* Right actions: Lang & Role & Profile */}
        <div className="flex items-center gap-2">
          {/* Lang toggle */}
          <button
            onClick={() => setLanguage(language === 'ru' ? 'kk' : 'ru')}
            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg flex items-center gap-1 transition"
          >
            <Globe size={12} />
            <span>{language === 'ru' ? 'RU' : 'ҚАЗ'}</span>
          </button>

          {/* Role badge button */}
          <button
            onClick={() => setShowRoleDrawer(!showRoleDrawer)}
            className="px-2.5 py-1 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold rounded-lg flex items-center gap-1"
          >
            <Shield size={12} />
            <span>{t.roles[role]}</span>
          </button>

          {/* Avatar / Logout */}
          <button
            onClick={logout}
            className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center"
            title={t.nav.logout}
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>

      {/* Role Switcher Drawer (Mobile) */}
      {showRoleDrawer && (
        <div className="mt-3 p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
          <p className="text-xs font-bold text-slate-700">Переключить роль для тестирования:</p>
          <div className="grid grid-cols-2 gap-2">
            {(['OWNER', 'ADMIN', 'DEVELOPER', 'CLIENT'] as Role[]).map((r) => (
              <button
                key={r}
                onClick={() => {
                  switchRole(r);
                  setShowRoleDrawer(false);
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold border text-center transition ${
                  role === r
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                }`}
              >
                {t.roles[r]}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
