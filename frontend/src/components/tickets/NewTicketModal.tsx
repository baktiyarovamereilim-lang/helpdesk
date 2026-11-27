import React, { useState, useEffect, useRef } from 'react';
import { X, Send, Paperclip, Camera, Building2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { api } from '../../services/api.js';
import { TicketCategory, TicketPriority } from '../../types/ticket.types.js';
import { CompanyItem } from '../../types/company.types.js';

interface NewTicketModalProps {
  onClose: () => void;
  onTicketCreated: (newTicket: any) => void;
  initialDraft?: {
    title?: string;
    category?: string;
    priority?: string;
    description?: string;
  } | null;
}

export const NewTicketModal: React.FC<NewTicketModalProps> = ({
  onClose,
  onTicketCreated,
  initialDraft,
}) => {
  const { user, role } = useAuth();
  const { t } = useI18n();

  const [title, setTitle] = useState(initialDraft?.title || '');
  const [category, setCategory] = useState<TicketCategory>(
    (initialDraft?.category as TicketCategory) || 'ONEC_ERROR'
  );
  const [priority, setPriority] = useState<TicketPriority>(
    (initialDraft?.priority as TicketPriority) || 'MEDIUM'
  );

  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState(user?.companyId || '');
  const [description, setDescription] = useState(initialDraft?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [attachments, setAttachments] = useState<File[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (role !== 'CLIENT') {
      api.getCompanies().then((comps) => {
        setCompanies(comps);
        if (comps.length > 0 && !selectedCompanyId) {
          setSelectedCompanyId(comps[0].id);
        }
      });
    }
  }, [role]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setAttachments((prev) => [...prev, ...filesArray]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const targetCompanyId = role === 'CLIENT' ? user?.companyId : selectedCompanyId;

    if (!title.trim() || !description.trim()) {
      setError('Заполните тему и подробное описание проблемы');
      return;
    }

    if (!targetCompanyId) {
      setError('Пожалуйста, выберите компанию для регистрации обращения (или сначала создайте компанию в разделе «Компании»)');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await api.createTicket({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        companyId: targetCompanyId,
      });

      // Upload any attachments
      for (const file of attachments) {
        try {
          await api.uploadFile(file, created.id);
        } catch (uploadErr) {
          console.warn('File upload failed:', uploadErr);
        }
      }

      onTicketCreated(created);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Ошибка создания заявки');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-lg text-slate-900">
              Новое обращение в Alias-Soft
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Техническая поддержка и сопровождение 1С
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3.5 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-2.5 text-xs text-rose-700">
            <AlertCircle size={16} className="shrink-0 text-rose-500" />
            <span>{error}</span>
          </div>
        )}

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Subject */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Тема обращения *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Ошибка при закрытии месяца в 1С:Бухгалтерия"
              className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 transition"
            />
          </div>

          {/* Company & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Организация *
              </label>
              {role === 'CLIENT' ? (
                <div className="flex items-center gap-2 border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 font-medium">
                  <Building2 size={16} className="text-slate-400 shrink-0" />
                  <span className="truncate">{user?.company?.name || 'Моя компания'}</span>
                </div>
              ) : companies.length > 0 ? (
                <select
                  value={selectedCompanyId}
                  onChange={(e) => setSelectedCompanyId(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white outline-none focus:border-indigo-500 cursor-pointer font-semibold"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="p-2 border border-amber-200 bg-amber-50 rounded-xl text-[11px] text-amber-800">
                  Нет зарегистрированных компаний. Зарегистрируйте сначала компанию.
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Категория 1С
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                className="w-full text-sm border border-slate-200 rounded-xl px-3.5 py-2.5 bg-white outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="ONEC_ERROR">Ошибки 1С</option>
                <option value="DATABASE_ISSUE">Проблемы с базой данных</option>
                <option value="INSTALLATION">Установка 1С</option>
                <option value="CONFIGURATION">Настройка форм и прав</option>
                <option value="UPDATES">Обновления конфигурации</option>
                <option value="TECH_SUPPORT">Техническая поддержка</option>
                <option value="OTHER">Прочее</option>
              </select>
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Приоритет сложности
            </label>
            <div className="grid grid-cols-4 gap-2 text-xs font-semibold">
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as TicketPriority[]).map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => setPriority(p)}
                  className={`py-2 px-1 rounded-xl border text-center transition cursor-pointer ${
                    priority === p
                      ? p === 'CRITICAL'
                        ? 'bg-rose-50 border-rose-300 text-rose-700 font-bold'
                        : 'bg-indigo-50 border-indigo-300 text-indigo-700 font-bold'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {t.priorities[p]}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Подробное описание проблемы *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Опишите, какие действия приводят к ошибке, текст ошибки 1С, конфигурацию..."
              className="w-full text-sm border border-slate-200 rounded-xl p-3.5 outline-none focus:border-indigo-500 transition leading-relaxed resize-none"
            />
          </div>

          {/* Attachments Section */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Вложения (Скриншоты ошибки, дампы, логи)
            </label>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 py-2 px-3 border border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer"
              >
                <Paperclip size={14} className="text-slate-400" />
                <span>Прикрепить файл</span>
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 py-2 px-3 border border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 transition cursor-pointer sm:hidden"
              >
                <Camera size={14} className="text-slate-400" />
                <span>Сделать фото</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={handleFileChange}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {attachments.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {attachments.map((file, i) => (
                  <div
                    key={i}
                    className="inline-flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-xl text-xs text-slate-700"
                  >
                    <span className="truncate max-w-[180px]">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(i)}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="py-2.5 px-4 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-700 transition cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim() || !description.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-2.5 px-5 rounded-xl text-xs flex items-center gap-2 shadow-md shadow-indigo-100 transition active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Send size={14} />
              <span>{isSubmitting ? 'Создание...' : 'Отправить обращение'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
