import React, { useState, useEffect } from 'react';
import { Building2, Plus, Phone, Mail, FileText, CheckCircle2, ShieldCheck, X } from 'lucide-react';
import { api, INITIAL_DEMO_COMPANIES } from '../../services/api.js';
import { CompanyItem } from '../../types/company.types.js';

export const CompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<CompanyItem[]>(INITIAL_DEMO_COMPANIES);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [bin, setBin] = useState('');
  const [contractNumber, setContractNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    api.getCompanies().then(res => {
      if (res && res.length > 0) setCompanies(res);
    });
  }, []);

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
      setShowModal(false);
      setName('');
      setBin('');
      setContractNumber('');
      setPhone('');
      setEmail('');
    } catch {
      // Local fallback
      const mock: CompanyItem = {
        id: `c-${Date.now()}`,
        name: name.trim(),
        bin: bin.trim(),
        contractNumber: contractNumber.trim() || 'ALS-1С-2026/01',
        status: 'ACTIVE',
        phone: phone.trim(),
        email: email.trim(),
        createdAt: new Date().toISOString(),
        _count: { tickets: 0, users: 1 },
      };
      setCompanies(prev => [...prev, mock]);
      setShowModal(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">
            Организации на обслуживании 1С
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Клиентские компании, договоры сопровождения и реквизиты
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95"
        >
          <Plus size={16} />
          <span>Добавить компанию</span>
        </button>
      </div>

      {/* Grid of Companies */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {companies.map((comp) => (
          <div
            key={comp.id}
            className="bg-white rounded-3xl p-6 border border-slate-100 shadow-2xs hover:border-indigo-200 hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-2xs">
                  <Building2 size={24} />
                </div>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-3 py-1 rounded-full flex items-center gap-1">
                  <CheckCircle2 size={12} />
                  <span>Обслуживается</span>
                </span>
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
                  <span className="truncate">Договор: <strong>{comp.contractNumber || 'ALS-ДОГОВОР'}</strong></span>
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

            <div className="mt-5 pt-4 border-t border-slate-50 flex items-center justify-between text-xs text-slate-500 font-semibold">
              <span>Заявок: {comp._count?.tickets || 0}</span>
              <span>Пользователей: {comp._count?.users || 1}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Modal: New Company */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Регистрация компании</h3>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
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
                  placeholder="ТОО «Новая Компания»"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">БИН / ИИН</label>
                <input
                  type="text"
                  value={bin}
                  onChange={e => setBin(e.target.value)}
                  placeholder="12 знаков БИН"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Номер договора 1С</label>
                <input
                  type="text"
                  value={contractNumber}
                  onChange={e => setContractNumber(e.target.value)}
                  placeholder="ALS-1С-2026/05"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-500"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition disabled:opacity-50"
                >
                  <Plus size={15} />
                  <span>Сохранить</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
