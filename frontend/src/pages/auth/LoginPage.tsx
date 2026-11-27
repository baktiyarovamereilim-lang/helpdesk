import React, { useState } from 'react';
import { Headphones, Key, Lock, Mail, ArrowRight, Shield, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { Role } from '../../types/auth.types.js';

export const LoginPage: React.FC = () => {
  const { loginWithCode, loginWithPassword, switchRole, isLoading } = useAuth();
  const { t } = useI18n();

  const [mode, setMode] = useState<'CODE' | 'PASSWORD'>('CODE');
  const [email, setEmail] = useState('client@example.com');
  const [code, setCode] = useState('ALS-784920');
  const [password, setPassword] = useState('Alias2026!');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      if (mode === 'CODE') {
        await loginWithCode(email, code);
      } else {
        await loginWithPassword(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка входа. Проверьте введённые данные.');
    }
  };

  const handleFillDemoCode = () => {
    setEmail('client@example.com');
    setCode('ALS-784920');
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-700 text-white flex items-center justify-center mx-auto shadow-md shadow-indigo-100">
            <Headphones size={28} />
          </div>
          <div>
            <div className="flex items-center justify-center gap-1.5">
              <span className="font-black text-2xl tracking-tight text-slate-900">ALIAS</span>
              <span className="font-black text-2xl tracking-tight text-indigo-600">DESK</span>
            </div>
            <p className="text-xs font-semibold text-slate-400 tracking-wider uppercase mt-0.5">
              {t.company} · 1C Service Desk
            </p>
          </div>
        </div>

        {/* Tab Toggle: Client OTP vs Staff Password */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl text-xs font-bold text-slate-600">
          <button
            type="button"
            onClick={() => {
              setMode('CODE');
              setError('');
              setEmail('client@example.com');
            }}
            className={`py-2.5 rounded-xl transition ${
              mode === 'CODE' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            Клиент (Разовый код)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('PASSWORD');
              setError('');
              setEmail('admin@example.com');
            }}
            className={`py-2.5 rounded-xl transition ${
              mode === 'PASSWORD' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            Сотрудник (Пароль)
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-2.5 text-xs text-rose-700">
            <AlertCircle size={16} className="shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t.auth.email}
            </label>
            <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
              <Mail size={16} className="text-slate-400 shrink-0" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="client@astanatrade.kz"
                className="w-full text-sm outline-none bg-transparent text-slate-800"
              />
            </div>
          </div>

          {mode === 'CODE' ? (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-slate-700">
                  {t.auth.code}
                </label>
                <button
                  type="button"
                  onClick={handleFillDemoCode}
                  className="text-[11px] font-bold text-indigo-600 hover:underline"
                >
                  Вставить демо-код
                </button>
              </div>
              <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
                <Key size={16} className="text-indigo-600 shrink-0" />
                <input
                  type="text"
                  required
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  placeholder="ALS-784920"
                  className="w-full text-sm font-mono font-bold tracking-wider outline-none bg-transparent text-slate-800 uppercase"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Код выдаётся администратором Alias-Soft и действует 24 часа для одного входа.
              </p>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                {t.auth.password}
              </label>
              <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
                <Lock size={16} className="text-slate-400 shrink-0" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-sm outline-none bg-transparent text-slate-800"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-extrabold py-3.5 px-4 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 transition active:scale-[0.98] disabled:opacity-50"
          >
            <span>{isLoading ? 'Проверка...' : mode === 'CODE' ? t.auth.loginButton : t.auth.loginStaffButton}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        {/* Quick Demo Role Tester */}
        <div className="pt-4 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-400 font-semibold mb-2">
            Или войдите сразу под тестовой ролью:
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs font-bold">
            <button
              onClick={() => switchRole('OWNER')}
              className="py-2 px-2 bg-purple-50 text-purple-700 hover:bg-purple-100 rounded-xl transition"
            >
              👑 Владелец
            </button>
            <button
              onClick={() => switchRole('ADMIN')}
              className="py-2 px-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-xl transition"
            >
              🛡️ Администратор
            </button>
            <button
              onClick={() => switchRole('DEVELOPER')}
              className="py-2 px-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl transition"
            >
              💻 Разработчик 1С
            </button>
            <button
              onClick={() => switchRole('CLIENT')}
              className="py-2 px-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl transition"
            >
              🏢 Клиент (Astana Trade)
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
