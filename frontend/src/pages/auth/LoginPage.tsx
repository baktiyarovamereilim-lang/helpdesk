import React, { useState, useEffect } from 'react';
import { Headphones, Key, Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, UserCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { api } from '../../services/api.js';

export const LoginPage: React.FC = () => {
  const { loginWithCode, loginWithPassword, isLoading } = useAuth();
  const { t } = useI18n();

  // Setup Wizard State
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [hasOwner, setHasOwner] = useState(true);

  // Setup Wizard Form Fields
  const [setupFullName, setSetupFullName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPhone, setSetupPhone] = useState('');

  // Standard Login Fields
  const [mode, setMode] = useState<'CODE' | 'PASSWORD'>('PASSWORD');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    checkSystemSetup();
  }, []);

  const checkSystemSetup = async () => {
    try {
      setCheckingSetup(true);
      const status = await api.getSetupStatus();
      setHasOwner(status.hasOwner);
    } catch {
      setHasOwner(true);
    } finally {
      setCheckingSetup(false);
    }
  };

  const handleSetupOwnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    try {
      const res = await api.setupInitialOwner({
        fullName: setupFullName,
        email: setupEmail,
        password: setupPassword,
        phone: setupPhone || undefined,
      });

      setSuccessMsg('Аккаунт Владельца успешно создан! Выполняется вход...');
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (err: any) {
      setError(err.message || 'Ошибка первичной настройки владельца');
    }
  };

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

  if (checkingSetup) {
    return (
      <div className="min-h-screen bg-[#f7f8fc] flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mx-auto animate-pulse">
            <Headphones size={24} />
          </div>
          <p className="text-sm font-semibold text-slate-500">Подключение к базе данных ALIAS DESK...</p>
        </div>
      </div>
    );
  }

  // FIRST-RUN OWNER SETUP WIZARD
  if (!hasOwner) {
    return (
      <div className="min-h-screen bg-[#f7f8fc] flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-xl space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-700 text-white flex items-center justify-center mx-auto shadow-md shadow-indigo-100">
              <Sparkles size={28} />
            </div>
            <div>
              <div className="flex items-center justify-center gap-1.5">
                <span className="font-black text-2xl tracking-tight text-slate-900">ALIAS</span>
                <span className="font-black text-2xl tracking-tight text-indigo-600">DESK</span>
              </div>
              <p className="text-xs font-bold text-indigo-600 uppercase mt-0.5 tracking-wider">
                Мастер первичной настройки
              </p>
            </div>
            <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
              База данных инициализирована. Создайте первую учетную запись Владельца компании для управления системой HelpDesk.
            </p>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-2.5 text-xs text-rose-700">
              <AlertCircle size={16} className="shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-100 rounded-2xl flex items-center gap-2.5 text-xs text-emerald-700">
              <ShieldCheck size={16} className="shrink-0 text-emerald-500" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSetupOwnerSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                ФИО руководителя / владельца *
              </label>
              <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
                <UserCheck size={16} className="text-slate-400 shrink-0" />
                <input
                  type="text"
                  required
                  value={setupFullName}
                  onChange={e => setSetupFullName(e.target.value)}
                  placeholder="Иванов Александр Сергеевич"
                  className="w-full text-sm outline-none bg-transparent text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Корпоративный Email *
              </label>
              <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
                <Mail size={16} className="text-slate-400 shrink-0" />
                <input
                  type="email"
                  required
                  value={setupEmail}
                  onChange={e => setSetupEmail(e.target.value)}
                  placeholder="owner@alias-soft.kz"
                  className="w-full text-sm outline-none bg-transparent text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Телефон (необязательно)
              </label>
              <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
                <span className="text-slate-400 text-xs font-mono font-bold">KZ</span>
                <input
                  type="tel"
                  value={setupPhone}
                  onChange={e => setSetupPhone(e.target.value)}
                  placeholder="+7 (701) 000-00-00"
                  className="w-full text-sm outline-none bg-transparent text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Мастер-пароль Владельца (минимум 8 знаков) *
              </label>
              <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
                <Lock size={16} className="text-slate-400 shrink-0" />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={setupPassword}
                  onChange={e => setSetupPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full text-sm outline-none bg-transparent text-slate-800"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Пароль будет захэширован по алгоритму bcrypt (10 раундов) в базе данных PostgreSQL.
              </p>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-extrabold py-3.5 px-4 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 transition active:scale-[0.98] disabled:opacity-50"
            >
              <span>{isLoading ? 'Сохранение...' : 'Завершить настройку и войти'}</span>
              <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  // STANDARD PRODUCTION LOGIN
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
              setMode('PASSWORD');
              setError('');
            }}
            className={`py-2.5 rounded-xl transition ${
              mode === 'PASSWORD' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            Сотрудник (Пароль)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('CODE');
              setError('');
            }}
            className={`py-2.5 rounded-xl transition ${
              mode === 'CODE' ? 'bg-white text-indigo-600 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            Клиент (Разовый код)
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
                placeholder={mode === 'PASSWORD' ? 'owner@alias-soft.kz' : 'client@company.kz'}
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
              </div>
              <div className="flex items-center gap-2.5 border border-slate-200 rounded-2xl px-3.5 py-3 bg-slate-50/50 focus-within:bg-white focus-within:border-indigo-500 transition">
                <Key size={16} className="text-indigo-600 shrink-0" />
                <input
                  type="text"
                  required
                  value={code}
                  onChange={e => setCode(e.target.value)}
                  placeholder="ALS-104928"
                  className="w-full text-sm font-mono font-bold tracking-wider outline-none bg-transparent text-slate-800 uppercase"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Разовый код формируется администратором компании Alias-Soft и действует 24 часа.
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
            className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-extrabold py-3.5 px-4 rounded-2xl text-sm flex items-center justify-center gap-2 shadow-md shadow-indigo-100 transition active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            <span>{isLoading ? 'Проверка...' : mode === 'CODE' ? t.auth.loginButton : t.auth.loginStaffButton}</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 text-center">
          <p className="text-[11px] text-slate-400">
            Безопасная система управления заявками и технической поддержки 1С · Alias-Soft
          </p>
        </div>

      </div>
    </div>
  );
};
