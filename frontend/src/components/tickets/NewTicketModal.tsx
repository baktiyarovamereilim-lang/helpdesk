import React, { useState, useRef } from 'react';
import { X, Send, Paperclip, Camera, Building2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { api } from '../../services/api.js';
import { TicketCategory, TicketPriority } from '../../types/ticket.types.js';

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
  const [companyName, setCompanyName] = useState(user?.company?.name || 'Astana Trade');
  const [description, setDescription] = useState(initialDraft?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachments, setAttachments] = useState<File[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setAttachments(prev => [...prev, ...filesArray]);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;

    setIsSubmitting(true);
    try {
      const created = await api.createTicket({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        companyId: user?.companyId || 'c-2',
      });

      // Upload any attachments
      for (const file of attachments) {
        try {
          await api.uploadFile(file, created.id);
        } catch {}
      }

      onTicketCreated(created);
      onClose();
    } catch (err: any) {
      // Local fallback for offline mode
      const mockCreated = {
        id: `ALS-${Date.now().toString().slice(-4)}`,
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status: 'NEW',
        companyId: user?.companyId || 'c-2',
        clientId: user?.id || 'client-1',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        company: { id: 'c-2', name: companyName },
        client: { id: user?.id || 'client-1', fullName: user?.fullName || 'Клиент', email: user?.email || 'client@example.com' },
        _count: { messages: 0, attachments: attachments.length },
      };
      onTicketCreated(mockCreated);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-xl p-6 lg:p-7 shadow-2xl my-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg lg:text-xl font-extrabold text-slate-900">
              Новая заявка на обслуживание 1С
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Служба технической поддержки компании Alias-Soft
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* AI Draft Banner if prefilled */}
        {initialDraft && (
          <div className="mt-4 p-3 bg-indigo-50/80 border border-indigo-100 rounded-xl flex items-center gap-2 text-xs text-indigo-800">
            <AlertCircle size={16} className="text-indigo-600 shrink-0" />
            <span>Параметры заявки автоматически подготовлены на основе вашего диалога с ALIAS AI.</span>
          </div>
        )}

        {/* Form */}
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
              placeholder="Например: Ошибка при закрытии месяца в 1С"
              className="w-full text-sm border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 transition"
            />
          </div>

          {/* Company & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                Компания
              </label>
              <div className="flex items-center gap-2 border border-slate-200 bg-slate-50 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 font-medium">
                <Building2 size={16} className="text-slate-400 shrink-0" />
                <span className="truncate">{companyName}</span>
              </div>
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
                  className={`py-2 px-1 rounded-xl border text-center transition ${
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
              placeholder="Опишите, в какой конфигурации 1С возникла ошибка, при выполнении какого действия или проведения какого документа..."
              className="w-full text-sm border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-indigo-500 resize-none transition"
            />
          </div>

          {/* Attachments Section */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Скриншоты и документы (до 15 МБ)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                multiple
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.txt,.zip"
              />
              <input
                type="file"
                ref={cameraInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*"
                capture="environment"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="border border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 transition"
              >
                <Paperclip size={14} className="text-indigo-600" />
                <span>Прикрепить файлы</span>
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="border border-slate-200 hover:border-indigo-400 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 transition"
              >
                <Camera size={14} className="text-indigo-600" />
                <span>Камера / Фото</span>
              </button>
            </div>

            {/* List attached files */}
            {attachments.length > 0 && (
              <div className="mt-2.5 space-y-1">
                {attachments.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-lg text-xs">
                    <span className="truncate max-w-[280px] font-medium text-slate-700">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(idx)}
                      className="text-slate-400 hover:text-rose-600 transition"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 px-4 py-2.5 rounded-xl transition"
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !title.trim() || !description.trim()}
              className="bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white text-xs font-bold px-6 py-2.5 rounded-xl flex items-center gap-2 shadow-md shadow-indigo-100 disabled:opacity-40 transition"
            >
              <Send size={15} />
              <span>{isSubmitting ? 'Отправка...' : 'Зарегистрировать заявку'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
