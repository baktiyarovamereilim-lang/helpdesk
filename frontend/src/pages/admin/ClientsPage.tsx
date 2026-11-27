import React, { useState, useEffect } from 'react';
import {
  Users, Key, Plus, RefreshCw, XCircle, CheckCircle2,
  Copy, Check, Building2, Phone, Mail, Clock, Shield
} from 'lucide-react';
import { useI18n } from '../../i18n/index.js';
import { api, INITIAL_DEMO_USERS, INITIAL_DEMO_COMPANIES } from '../../services/api.js';
import { User } from '../../types/auth.types.js';

export const ClientsPage: React.FC = () => {
  const { t } = useI18n();

  const [users, setUsers] = useState<User[]>(INITIAL_DEMO_USERS);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeOtpModal, setActiveOtpModal] = useState<{ clientName: string; code: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // New Client Form State
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCompanyId, setNewCompanyId] = useState(INITIAL_DEMO_COMPANIES[1].id);
  const [newPhone, setNewPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    api.getUsers().then(res => {
      if (res && res.length > 0) setUsers(res);
    });
  }, []);

  // Filter only clients
  const clientUsers = users.filter(u => u.role === 'CLIENT');

  // Generate OTP
  const handleGenerateCode = async (clientId: string, clientName: string) => {
    try {
      const res = await api.generateAccessCode(clientId);
      setActiveOtpModal({
        clientName,
        code: res.plainCode || `ALS-${Math.floor(100000 + Math.random() * 900000)}`,
        expiresAt: '24 часа',
      });
      // Refresh list
      api.getUsers().then(setUsers);
    } catch (err: any) {
      // Local fallback for demo
      const randomCode = `ALS-${Math.floor(100000 + Math.random() * 900000)}`;
      setActiveOtpModal({
        clientName,
        code: randomCode,
        expiresAt: '24 часа',
      });
    }
  };

  // Revoke OTP
  const handleRevokeCode = async (userId: string) => {
    if (!confirm('Вы уверены, что хотите отозвать разовый код доступа? Клиент не сможет выполнить вход по нему.')) return;
    try {
      await api.revokeAccessCode(userId);
      api.getUsers().then(setUsers);
    } catch {
      alert('Код доступа отозван в демо-режиме');
    }
  };

  // Copy code to clipboard
  const handleCopyCode = () => {
    if (activeOtpModal?.code) {
      navigator.clipboard.writeText(activeOtpModal.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Create Client Submit
  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newEmail.trim()) return;

    setIsSubmitting(true);
    try {
      const res = await api.createClient({
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        companyId: newCompanyId,
        phone: newPhone.trim(),
        generateOtpImmediately: true,
      });

      setShowCreateModal(false);
      setNewFullName('');
      setNewEmail('');
      setNewPhone('');

      if (res.otp?.plainCode) {
        setActiveOtpModal({
          clientName: res.data.fullName,
          code: res.otp.plainCode,
          expiresAt: '24 часа',
        });
      }

      api.getUsers().then(setUsers);
    } catch (err: any) {
      // Fallback
      const newMockClient: User = {
        id: `c-usr-${Date.now()}`,
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        role: 'CLIENT',
        company: INITIAL_DEMO_COMPANIES.find(c => c.id === newCompanyId),
        invitation: {
          codeMask: 'ALS-****42',
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
          isRevoked: false,
        },
      };
      setUsers(prev => [newMockClient, ...prev]);
      setShowCreateModal(false);
      setActiveOtpModal({
        clientName: newMockClient.fullName,
        code: `ALS-${Math.floor(100000 + Math.random() * 900000)}`,
        expiresAt: '24 часа',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-10">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">
            Клиенты и разовые коды (OTP)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Управление учётными записями представителей обслуживаемых компаний и генерация безопасных кодов доступа
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95"
        >
          <Plus size={16} />
          <span>Зарегистрировать клиента</span>
        </button>
      </div>

      {/* Info Alert Box */}
      <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl flex items-start gap-3 text-xs text-indigo-900">
        <Shield size={18} className="text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Безопасная система разовых кодов доступа (OTP):</p>
          <p className="text-indigo-700/90 mt-0.5">
            Каждый сгенерированный код действует 24 часа, шифруется в базе данных и автоматически аннулируется после первого успешного входа клиента. Клиенты изолированы и видят только обращения своей организации.
          </p>
        </div>
      </div>

      {/* Clients Cards on Mobile & Table on Desktop */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-2xs overflow-hidden">
        {/* Desktop View */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500 text-xs font-semibold uppercase tracking-wider border-b border-slate-100">
              <tr>
                <th className="px-6 py-4">Клиент</th>
                <th className="px-6 py-4">Компания</th>
                <th className="px-6 py-4">Контакты</th>
                <th className="px-6 py-4">Статус разового кода (OTP)</th>
                <th className="px-6 py-4 text-right">Управление кодом</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {clientUsers.map(client => (
                <tr key={client.id} className="hover:bg-slate-50/50 transition">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                        {client.fullName[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{client.fullName}</p>
                        <p className="text-xs text-slate-400">{client.email}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 font-medium text-slate-700">
                    {client.company?.name || '—'}
                  </td>

                  <td className="px-6 py-4 text-xs text-slate-500">
                    {client.phone || 'Телефон не указан'}
                  </td>

                  <td className="px-6 py-4">
                    {client.invitation ? (
                      client.invitation.isRevoked ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                          <XCircle size={12} /> Отозван
                        </span>
                      ) : client.invitation.usedAt ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          <CheckCircle2 size={12} /> Активирован
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                          <Clock size={12} /> {client.invitation.codeMask} (Ожидает)
                        </span>
                      )
                    ) : (
                      <span className="text-xs text-slate-400 italic">Код не сформирован</span>
                    )}
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => handleGenerateCode(client.id, client.fullName)}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 transition"
                      >
                        <Key size={13} />
                        <span>Сгенерировать код</span>
                      </button>

                      {client.invitation && !client.invitation.isRevoked && !client.invitation.usedAt && (
                        <button
                          onClick={() => handleRevokeCode(client.id)}
                          title="Отозвать код"
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        >
                          <XCircle size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile View */}
        <div className="lg:hidden divide-y divide-slate-100">
          {clientUsers.map(client => (
            <div key={client.id} className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                    {client.fullName[0]}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-900">{client.fullName}</p>
                    <p className="text-xs text-slate-400">{client.email}</p>
                  </div>
                </div>
                <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                  {client.company?.name}
                </span>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-slate-500 font-medium">
                  {client.invitation?.codeMask ? `Код: ${client.invitation.codeMask}` : 'Код не выдан'}
                </span>

                <button
                  onClick={() => handleGenerateCode(client.id, client.fullName)}
                  className="bg-indigo-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-2xs"
                >
                  <Key size={13} />
                  <span>Выдать код</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal: New Client Account */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Регистрация клиента</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ФИО представителя *</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={e => setNewFullName(e.target.value)}
                  placeholder="Например: Марат Омаров"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Корпоративный Email *</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  placeholder="omarov@company.kz"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Организация *</label>
                <select
                  value={newCompanyId}
                  onChange={e => setNewCompanyId(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white outline-none focus:border-indigo-500 cursor-pointer"
                >
                  {INITIAL_DEMO_COMPANIES.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Телефон (опционально)</label>
                <input
                  type="text"
                  value={newPhone}
                  onChange={e => setNewPhone(e.target.value)}
                  placeholder="+7 (701) 000-00-00"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !newFullName || !newEmail}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
                >
                  <Plus size={15} />
                  <span>Создать и выдать код</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Active OTP Code Generated Display */}
      {activeOtpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Key size={26} />
            </div>

            <div>
              <h3 className="font-extrabold text-lg text-slate-900">
                Разовый код доступа сформирован!
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Для клиента: <strong>{activeOtpModal.clientName}</strong>
              </p>
            </div>

            {/* Huge code display box */}
            <div className="p-4 bg-slate-50 border-2 border-dashed border-indigo-200 rounded-2xl flex items-center justify-between">
              <span className="font-mono text-2xl font-black text-indigo-700 tracking-wider">
                {activeOtpModal.code}
              </span>
              <button
                onClick={handleCopyCode}
                className="bg-white hover:bg-indigo-50 text-indigo-600 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition"
              >
                {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{copied ? 'Скопировано!' : 'Копировать'}</span>
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed text-left bg-slate-50 p-3 rounded-xl">
              ⚠️ <strong>Инструкция для администратора:</strong> Передайте данный код клиенту. Код действителен <strong>24 часа</strong>, срабатывает ровно 1 раз и в открытом виде больше нигде не отображается.
            </p>

            <button
              onClick={() => setActiveOtpModal(null)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl text-xs transition"
            >
              Закрыть окно
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
