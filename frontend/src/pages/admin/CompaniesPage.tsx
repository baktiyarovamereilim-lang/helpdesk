import React, { useState, useEffect } from 'react';
import { Building2, Plus, Phone, Mail, FileText, CheckCircle2, AlertCircle, Edit, Power, X } from 'lucide-react';
import { api } from '../../services/api.js';
import { CompanyItem } from '../../types/company.types.js';

export const CompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [name, setName] = useState('');
  const [bin, setBin] = useState('');
  const [contractNumber, setContractNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Edit Modal
  const [editingCompany, setEditingCompany] = useState<CompanyItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editBin, setEditBin] = useState('');
  const [editContractNumber, setEditContractNumber] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editStatus, setEditStatus] = useState<'ACTIVE' | 'SUSPENDED'>('ACTIVE');

  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getCompanies();
      setCompanies(data);
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки списка компаний');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      const created = await api.createCompany({
        name: name.trim(),
        bin: bin.trim() || undefined,
        contractNumber: contractNumber.trim() || undefined,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });
      setCompanies(prev => [...prev, created]);
      setShowCreateModal(false);
      setName('');
      setBin('');
      setContractNumber('');
      setPhone('');
      setEmail('');
    } catch (err: any) {
      alert(err.message || 'Ошибка создания компании');
    }
  };

  const handleOpenEdit = (comp: CompanyItem) => {
    setEditingCompany(comp);
    setEditName(comp.name);
    setEditBin(comp.bin || '');
    setEditContractNumber(comp.contractNumber || '');
    setEditPhone(comp.phone || '');
    setEditEmail(comp.email || '');
    setEditStatus((comp.status as 'ACTIVE' | 'SUSPENDED') || 'ACTIVE');
  };

  const handleUpdateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany || !editName.trim()) return;

    try {
      const updated = await api.updateCompany(editingCompany.id, {
        name: editName.trim(),
        bin: editBin.trim() || null,
        contractNumber: editContractNumber.trim() || null,
        phone: editPhone.trim() || null,
        email: editEmail.trim() || null,
        status: editStatus,
      });

      setCompanies(prev => prev.map(c => (c.id === updated.id ? updated : c)));
      setEditingCompany(null);
    } catch (err: any) {
      alert(err.message || 'Ошибка обновления компании');
    }
  };

  const handleToggleStatus = async (comp: CompanyItem) => {
    const nextStatus = comp.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    const actionText = nextStatus === 'ACTIVE' ? 'активировать' : 'приостановить обслуживание';
    if (!confirm(`Вы действительно хотите ${actionText} организацию «${comp.name}»?`)) return;

    try {
      const updated = await api.updateCompany(comp.id, { status: nextStatus });
      setCompanies(prev => prev.map(c => (c.id === updated.id ? updated : c)));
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
            Организации на обслуживании 1С
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Управление клиентскими организациями, договорами и доступом
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
        >
          <Plus size={16} />
          <span>Добавить компанию</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3 text-xs text-rose-700">
          <AlertCircle size={18} className="shrink-0 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-10 h-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold text-slate-400">Загрузка организаций из базы данных PostgreSQL...</p>
        </div>
      ) : companies.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center max-w-xl mx-auto shadow-2xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
            <Building2 size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="font-extrabold text-lg text-slate-900">
              Нет зарегистрированных компаний
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              В базе данных пока нет клиентских организаций. Зарегистрируйте первую компанию, чтобы начать подключение клиентов и прием заявок по 1С.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md shadow-indigo-100 transition active:scale-95 cursor-pointer"
          >
            <Plus size={16} />
            <span>Зарегистрировать первую компанию</span>
          </button>
        </div>
      ) : (
        /* Grid of Companies */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {companies.map((comp) => {
            const isActive = comp.status === 'ACTIVE';
            return (
              <div
                key={comp.id}
                className={`bg-white rounded-3xl p-6 border transition flex flex-col justify-between shadow-2xs hover:shadow-md ${
                  isActive ? 'border-slate-100 hover:border-indigo-200' : 'border-amber-200 bg-amber-50/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-2xs">
                      <Building2 size={24} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 border ${
                          isActive
                            ? 'text-emerald-700 bg-emerald-50 border-emerald-100'
                            : 'text-amber-700 bg-amber-50 border-amber-200'
                        }`}
                      >
                        <CheckCircle2 size={12} />
                        <span>{isActive ? 'Обслуживается' : 'Приостановлено'}</span>
                      </span>
                    </div>
                  </div>

                  <h3 className="font-extrabold text-lg text-slate-900 line-clamp-1">
                    {comp.name}
                  </h3>
                  <p className="text-xs font-semibold text-slate-400 mt-0.5">
                    БИН: {comp.bin || 'Не указан'}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-50 space-y-2 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <FileText size={14} className="text-indigo-600 shrink-0" />
                      <span className="truncate">Договор: <strong>{comp.contractNumber || 'Без номера'}</strong></span>
                    </div>
                    {comp.phone && (
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-slate-400 shrink-0" />
                        <span>{comp.phone}</span>
                      </div>
                    )}
                    {comp.email && (
                      <div className="flex items-center gap-2">
                        <Mail size={14} className="text-slate-400 shrink-0" />
                        <span className="truncate">{comp.email}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-50 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                    <span>Заявок: {comp._count?.tickets || 0}</span>
                    <span>Пользователей: {comp._count?.users || 0}</span>
                  </div>

                  {/* Actions: Edit & Deactivate */}
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-50">
                    <button
                      onClick={() => handleOpenEdit(comp)}
                      className="flex-1 py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Edit size={13} className="text-slate-500" />
                      <span>Изменить</span>
                    </button>
                    <button
                      onClick={() => handleToggleStatus(comp)}
                      title={isActive ? 'Приостановить' : 'Активировать'}
                      className={`p-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                        isActive
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-700'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      <Power size={13} />
                      <span>{isActive ? 'Деактивировать' : 'Включить'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: New Company */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Регистрация компании в ALIAS DESK</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateCompany} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Название организации *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="ТОО «Astana Logistics»"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">БИН / ИИН (РК)</label>
                <input
                  type="text"
                  value={bin}
                  onChange={e => setBin(e.target.value)}
                  placeholder="12 знаков БИН"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Номер договора сопровождения 1С</label>
                <input
                  type="text"
                  value={contractNumber}
                  onChange={e => setContractNumber(e.target.value)}
                  placeholder="ALS-1С-2026/10"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Телефон организации</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+7 (7172) 00-00-00"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email организации</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="office@company.kz"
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
                  disabled={!name.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Создать компанию</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Company */}
      {editingCompany && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Редактирование организации</h3>
              <button onClick={() => setEditingCompany(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateCompany} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Название организации *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">БИН / ИИН</label>
                <input
                  type="text"
                  value={editBin}
                  onChange={e => setEditBin(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Номер договора 1С</label>
                <input
                  type="text"
                  value={editContractNumber}
                  onChange={e => setEditContractNumber(e.target.value)}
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

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={e => setEditEmail(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Статус обслуживания</label>
                <select
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value as 'ACTIVE' | 'SUSPENDED')}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 outline-none bg-white focus:border-indigo-500 font-semibold"
                >
                  <option value="ACTIVE">Обслуживается (ACTIVE)</option>
                  <option value="SUSPENDED">Приостановлено (SUSPENDED)</option>
                </select>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCompany(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={!editName.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  <span>Сохранить изменения</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
