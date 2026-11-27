import React, { useState, useEffect } from 'react';
import {
  Code2, Plus, Mail, Phone, Shield, Edit, Power,
  CheckCircle2, AlertCircle, X, Lock, UserCheck
} from 'lucide-react';
import { api } from '../../services/api.js';
import { User, Role } from '../../types/auth.types.js';

export const DevelopersPage: React.FC = () => {
  const [staff, setStaff] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Create Staff Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'DEVELOPER' | 'ADMIN'>('DEVELOPER');
  const [phone, setPhone] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Staff Modal
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<'DEVELOPER' | 'ADMIN'>('DEVELOPER');
  const [editPhone, setEditPhone] = useState('');
  const [editPassword, setEditPassword] = useState('');

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    setLoading(true);
    setError('');
    try {
      const allUsers = await api.getUsers();
      // Filter staff: Developers & Admins (and Owner)
      const staffMembers = allUsers.filter(u => u.role === 'DEVELOPER' || u.role === 'ADMIN' || u.role === 'OWNER');
      setStaff(staffMembers);
    } catch (err: any) {
      setError(err.message || 'Ошибка загрузки специалистов');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !password.trim()) return;

    if (password.length < 8) {
      alert('Пароль должен содержать минимум 8 символов');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.createStaff({
        fullName: fullName.trim(),
        email: email.trim(),
        password: password.trim(),
        role,
        phone: phone.trim() || undefined,
      });

      setShowCreateModal(false);
      setFullName('');
      setEmail('');
      setPassword('');
      setPhone('');
      loadStaff();
    } catch (err: any) {
      alert(err.message || 'Ошибка создания сотрудника');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenEdit = (user: User) => {
    setEditingStaff(user);
    setEditFullName(user.fullName);
    setEditEmail(user.email);
    setEditRole((user.role === 'ADMIN' ? 'ADMIN' : 'DEVELOPER'));
    setEditPhone(user.phone || '');
    setEditPassword('');
  };

  const handleUpdateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff || !editFullName.trim() || !editEmail.trim()) return;

    try {
      await api.updateUser(editingStaff.id, {
        fullName: editFullName.trim(),
        email: editEmail.trim(),
        role: editRole,
        phone: editPhone.trim() || null,
        password: editPassword.trim() ? editPassword.trim() : undefined,
      });

      setEditingStaff(null);
      loadStaff();
    } catch (err: any) {
      alert(err.message || 'Ошибка обновления данных сотрудника');
    }
  };

  const handleToggleActive = async (user: User) => {
    if (user.role === 'OWNER') {
      alert('Нельзя деактивировать учетную запись Владельца');
      return;
    }

    const nextStatus = !user.isActive;
    const action = nextStatus ? 'активировать' : 'деактивировать';
    if (!confirm(`Вы действительно хотите ${action} сотрудника «${user.fullName}»?`)) return;

    try {
      await api.updateUser(user.id, { isActive: nextStatus });
      loadStaff();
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
            Команда специалистов и разработчиков 1С
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Сотрудники компании Alias-Soft для решения обращений и технического сопровождения
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
        >
          <Plus size={16} />
          <span>Добавить специалиста</span>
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
          <p className="text-xs font-semibold text-slate-400">Загрузка сотрудников из базы данных...</p>
        </div>
      ) : staff.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-slate-100 text-center max-w-xl mx-auto shadow-2xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
            <Code2 size={32} />
          </div>
          <div className="space-y-1">
            <h3 className="font-extrabold text-lg text-slate-900">
              Специалисты не добавлены
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              В системе пока нет зарегистрированных специалистов и инженеров поддержки 1С. Добавьте первого сотрудника команды Alias-Soft.
            </p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5 py-3 rounded-2xl shadow-md shadow-indigo-100 transition active:scale-95 cursor-pointer"
          >
            <Plus size={16} />
            <span>Добавить первого специалиста</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {staff.map((member) => {
            const isActive = member.isActive !== false;
            const isOwner = member.role === 'OWNER';
            const isAdmin = member.role === 'ADMIN';

            return (
              <div
                key={member.id}
                className={`bg-white rounded-3xl p-6 border transition flex flex-col justify-between shadow-2xs hover:shadow-md ${
                  isActive ? 'border-slate-100' : 'border-amber-200 bg-amber-50/20'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-base shadow-2xs ${
                        isOwner
                          ? 'bg-purple-100 text-purple-700'
                          : isAdmin
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {member.fullName[0]}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${
                          isOwner
                            ? 'text-purple-700 bg-purple-50 border-purple-200'
                            : isAdmin
                            ? 'text-indigo-700 bg-indigo-50 border-indigo-100'
                            : 'text-blue-700 bg-blue-50 border-blue-100'
                        }`}
                      >
                        {isOwner ? '👑 Владелец' : isAdmin ? '🛡️ Администратор' : '💻 Разработчик 1С'}
                      </span>
                    </div>
                  </div>

                  <h3 className="font-extrabold text-lg text-slate-900 line-clamp-1">
                    {member.fullName}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5 flex items-center gap-1.5">
                    <Mail size={13} className="text-slate-400 shrink-0" />
                    <span className="truncate">{member.email}</span>
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-50 space-y-2 text-xs text-slate-600">
                    {member.phone && (
                      <div className="flex items-center gap-2">
                        <Phone size={14} className="text-slate-400 shrink-0" />
                        <span>{member.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">Статус:</span>
                      <span className={`font-bold text-[11px] ${isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                        {isActive ? '● Активен' : '○ Отключен'}
                      </span>
                    </div>
                  </div>
                </div>

                {!isOwner && (
                  <div className="mt-5 pt-4 border-t border-slate-50 flex items-center gap-2">
                    <button
                      onClick={() => handleOpenEdit(member)}
                      className="flex-1 py-1.5 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <Edit size={13} className="text-slate-500" />
                      <span>Изменить</span>
                    </button>
                    <button
                      onClick={() => handleToggleActive(member)}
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
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create Staff */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Добавление сотрудника Alias-Soft</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Роль сотрудника *</label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value as 'DEVELOPER' | 'ADMIN')}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 outline-none bg-white focus:border-indigo-500 font-semibold"
                >
                  <option value="DEVELOPER">Разработчик 1С / Инженер поддержки</option>
                  <option value="ADMIN">Администратор системы</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ФИО сотрудника *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Садыков Данияр Маратович"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Корпоративный Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="developer@alias-soft.kz"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Пароль (минимум 8 знаков) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Телефон</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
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
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Создать аккаунт</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Staff */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-extrabold text-base text-slate-900">Редактирование сотрудника</h3>
              <button onClick={() => setEditingStaff(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateStaff} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Роль</label>
                <select
                  value={editRole}
                  onChange={e => setEditRole(e.target.value as 'DEVELOPER' | 'ADMIN')}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 outline-none bg-white focus:border-indigo-500 font-semibold"
                >
                  <option value="DEVELOPER">Разработчик 1С</option>
                  <option value="ADMIN">Администратор</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ФИО *</label>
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

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Новый пароль (оставьте пустым, если не меняется)</label>
                <input
                  type="password"
                  value={editPassword}
                  onChange={e => setEditPassword(e.target.value)}
                  placeholder="Минимум 8 знаков"
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 outline-none focus:border-indigo-500"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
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
    </div>
  );
};
