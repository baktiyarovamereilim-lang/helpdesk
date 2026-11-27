import React, { useState, useEffect } from 'react';
import {
  Users, Key, Plus, RefreshCw, XCircle, CheckCircle2,
  Copy, Check, Building2, Phone, Mail, Shield, AlertCircle, Edit, Power, X
} from 'lucide-react';
import { useI18n } from '../../i18n/index.js';
import { api } from '../../services/api.js';
import { User } from '../../types/auth.types.js';
import { CompanyItem } from '../../types/company.types.js';

export const ClientsPage: React.FC = () => {
  const { t } = useI18n();

  const [users, setUsers] = useState<User[]>([]);
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingClient, setEditingClient] = useState<User | null>(null);
  const [activeOtpModal, setActiveOtpModal] = useState<{ clientName: string; code: string; expiresAt: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // New Client Form
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCompanyId, setNewCompanyId] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Client Form
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editCompanyId, setEditCompanyId] = useState('');
  const [editPhone, setEditPhone] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [usersData, companiesData] = await Promise.all([
        api.getUsers({ role: 'CLIENT' }),
        api.getCompanies(),
      ]);
      setUsers(usersData);
      setCompanies(companiesData);
      if (companiesData.length > 0 && !newCompanyId) {
        setNewCompanyId(companiesData[0].id);
      }
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  const clientUsers = users.filter(u => u.role === 'CLIENT');

  // Generate OTP
  const handleGenerateCode = async (clientId: string, clientName: string) => {
    try {
      const res = await api.generateAccessCode(clientId);
      setActiveOtpModal({
        clientName,
        code: res.plainCode,
        expiresAt: '24 часа',
      });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Ошибка генерации разового кода');
    }
  };

  // Revoke OTP
  const handleRevokeCode = async (invitationId: string) => {
    if (!confirm('Вы уверены, что хотите отозвать разовый код? Клиент не сможет выполнить вход по нему.')) return;
    try {
      await api.revokeAccessCode(invitationId);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Ошибка отзыва кода');
    }
  };

  const handleCopyCode = () => {
    if (activeOtpModal?.code) {
      navigator.clipboard.writeText(activeOtpModal.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim() || !newEmail.trim() || !newCompanyId) {
      alert('Пожалуйста, выберите компанию и укажите ФИО и Email');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await api.createClient({
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        companyId: newCompanyId,
        phone: newPhone.trim() || undefined,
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

      loadData();
    } catch (err: any) {
      alert(err.message || 'Ошибка создания клиента');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (user: User) => {
    setEditingClient(user);
    setEditFullName(user.fullName);
    setEditEmail(user.email);
    setEditCompanyId(user.company?.id || (companies[0]?.id ?? ''));
    setEditPhone(user.phone || '');
  };

  const handleUpdateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient || !editFullName.trim() || !editEmail.trim()) return;

    try {
      await api.updateUser(editingClient.id, {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        companyId: editCompanyId || null,
        phone: editPhone.trim() || null,
      });

      setEditingClient(null);
      loadData();
    } catch (err: any) {
      alert(err.message || 'Ошибка обновления клиента');
    }
  };

  const handleToggleActive = async (client: User) => {
    const nextStatus = !client.isActive;
    const action = nextStatus ? 'активировать' : 'деактивировать';
    if (!confirm(`Вы действительно хотите ${action} пользователя «${client.fullName}»?`)) return;

    try {
      await api.updateUser(client.id, { isActive: nextStatus });
      loadData();
    } catch (err: any) {
      alert(err.message || 'Ошибка изменения статуса');
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">
            Клиенты и разовые коды (OTP)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Управление представителями организаций и безопасная авторизация без паролей
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
        >
          <Plus size={16} />
          <span>Добавить клиента</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-xs text-rose-700">
          <AlertCircle size={18} className="shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold text-slate-400">Загрузка клиентов из базы данных...</p>
        </div>
      ) : clientUsers.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center max-w-xl mx-auto shadow-2xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
            <Users size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="font-extrabold text-lg text-slate-900">
              Нет зарегистрированных клиентов
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              {companies.length === 0
                ? 'Сначала зарегистрируйте хотя бы одну организацию в разделе «Компании», затем добавьте клиента.'
                : 'В базе данных пока нет клиентов. Добавьте первого клиента и сформируйте разовый код доступа для входа.'}
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md shadow-indigo-100 transition active:scale-95 cursor-pointer"
          >
            <Plus size={16} />
            <span>Добавить первого клиента</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {clientUsers.map((client) => {
            const inv = client.invitation;
            const hasValidCode = inv && !inv.isRevoked && !inv.usedAt;
            const isActive = client.isActive !== false;

            return (
              <div
                key={client.id}
                className={`bg-white rounded-3xl p-6 border transition flex flex-col justify-between shadow-2xs hover:shadow-md ${
                  isActive ? 'border-slate-100' : 'border-amber-200 bg-amber-50/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-base shadow-2xs">
                      {client.fullName[0]}
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                        isActive
                          ? 'text-emerald-700 bg-emerald-50 border-emerald-100'
                          : 'text-rose-700 bg-rose-50 border-rose-200'
                      }`}
                    >
                      {isActive ? 'Активен' : 'Отключен'}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-lg text-slate-900 line-clamp-1">
                    {client.fullName}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Building2 size={13} className="text-indigo-600 shrink-0" />
                    <span>{client.company?.name || 'Без компании'}</span>
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-50 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Mail size={14} className="text-slate-400 shrink-0" />
                      <span className="truncate">{client.email}</span>
                    </div>
                    {client.phone && (
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-slate-400 shrink-0" />
                        <span>{client.phone}</span>
                      </div>
                    )}
                  </div>

                  {/* OTP Badge Block */}
                  <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-slate-500">Разовый код доступа:</span>
                      {hasValidCode ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 size={12} /> Активен
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">Нет активного кода</span>
                      )}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-800 text-sm">
                        {inv?.codeMask || '••••••••'}
                      </span>
                      <button
                        onClick={() => handleGenerateCode(client.id, client.fullName)}
                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw size={11} />
                        <span>{inv ? 'Обновить код' : 'Создать код'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-50 flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEdit(client)}
                    className="flex-1 py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Edit size={13} className="text-slate-500" />
                    <span>Изменить</span>
                  </button>
                  <button
                    onClick={() => handleToggleActive(client)}
                    title={isActive ? 'Деактивировать' : 'Включить'}
                    className={`p-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                      isActive
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    <Power size={13} />
                    <span>{isActive ? 'Отключить' : 'Включить'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create Client */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Добавление клиента</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Компания *</label>
                {companies.length > 0 ? (
                  <select
                    value={newCompanyId}
                    onChange={e => setNewCompanyId(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 outline-none bg-white focus:border-indigo-500 font-semibold"
                  >
                    {companies.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                ) : (
                  <p className="text-xs text-rose-600">Сначала зарегистрируйте компанию в разделе «Компании».</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ФИО клиента *</label>
                <input
                  type="text"
                  required
                  value={newFullName}
                  onChange={e => setNewFullName(e.target.value)}
                  placeholder="Алиев Ержан Бауржанович"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email для входа *</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={e => setNewEmail(e.target.value)}
                  placeholder="client@company.kz"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Телефон</label>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={e => setNewPhone(e.target.value)}
                  placeholder="+7 (701) 000-00-00"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || companies.length === 0}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Создать и сгенерировать код</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Client */}
      {editingClient && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Редактирование клиента</h3>
              <button onClick={() => setEditingClient(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateClient} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Компания</label>
                <select
                  value={editCompanyId}
                  onChange={e => setEditCompanyId(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 outline-none bg-white focus:border-indigo-500 font-semibold"
                >
                  {companies.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ФИО клиента *</label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={e => setEditFullName(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Телефон</label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={e => setEditPhone(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingClient(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                >
                  <span>Сохранить</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: OTP Code Display */}
      {activeOtpModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl text-center space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
              <Key size={28} />
            </div>

            <div className="space-y-1">
              <h3 className="font-extrabold text-lg text-slate-900">Разовый код доступа</h3>
              <p className="text-xs text-slate-500">
                Для клиента: <strong>{activeOtpModal.clientName}</strong>
              </p>
            </div>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center gap-3">
              <span className="font-mono font-black text-2xl tracking-widest text-indigo-600 select-all">
                {activeOtpModal.code}
              </span>
              <button
                onClick={handleCopyCode}
                className="p-2 rounded-xl bg-white border border-slate-200 hover:border-indigo-400 text-slate-700 transition cursor-pointer"
                title="Копировать код"
              >
                {copied ? <Check size={16} className="text-emerald-600" /> : <Copy size={16} />}
              </button>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Код действует 24 часа для одного входа. Передайте его клиенту по безопасному каналу связи (email / мессенджер).
            </p>

            <button
              onClick={() => setActiveOtpModal(null)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs transition cursor-pointer"
            >
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
