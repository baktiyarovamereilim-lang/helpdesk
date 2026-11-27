import React, { useState, useEffect, useRef } from 'react';
import {
  X, Send, Paperclip, Camera, Shield, User, Building2,
  Clock, CheckCircle, AlertCircle, ArrowLeft, Download, FileText
} from 'lucide-react';
import { TicketItem, TicketMessage, TicketStatus } from '../../types/ticket.types.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useI18n } from '../../i18n/index.js';
import { api } from '../../services/api.js';

interface TicketDetailModalProps {
  ticket: TicketItem;
  onClose: () => void;
  onUpdate: (updated: TicketItem) => void;
}

export const TicketDetailModal: React.FC<TicketDetailModalProps> = ({
  ticket,
  onClose,
  onUpdate,
}) => {
  const { user, role } = useAuth();
  const { t } = useI18n();

  const [messages, setMessages] = useState<TicketMessage[]>(ticket.messages || []);
  const [inputText, setInputText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isStaff = role === 'OWNER' || role === 'ADMIN' || role === 'DEVELOPER';
  const isClient = role === 'CLIENT';

  useEffect(() => {
    // Fetch latest messages from API
    api.getMessages(ticket.id).then((fresh) => {
      if (fresh && fresh.length > 0) {
        setMessages(fresh);
      }
    });
  }, [ticket.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle status update
  const handleStatusChange = async (nextStatus: TicketStatus) => {
    try {
      const updated = await api.updateTicketStatus(ticket.id, nextStatus);
      onUpdate(updated);
    } catch (err: any) {
      alert(err.message || 'Ошибка обновления статуса');
    }
  };

  // Handle file select
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const attachment = await api.uploadFile(file, ticket.id);
      setUploadedFiles(prev => [...prev, attachment]);
    } catch (err: any) {
      // Offline fallback: create local preview
      const localAttachment = {
        id: `att-${Date.now()}`,
        filename: file.name,
        originalName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        url: URL.createObjectURL(file),
      };
      setUploadedFiles(prev => [...prev, localAttachment]);
    } finally {
      setIsUploading(false);
    }
  };

  // Handle send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() && uploadedFiles.length === 0) return;

    setIsSending(true);
    const attachmentIds = uploadedFiles.map(f => f.id);

    try {
      const newMsg = await api.sendMessage(
        ticket.id,
        inputText,
        isStaff && isInternalNote,
        attachmentIds
      );
      setMessages(prev => [...prev, newMsg]);
      setInputText('');
      setUploadedFiles([]);
      setIsInternalNote(false);
    } catch {
      // Local fallback
      const localMsg: TicketMessage = {
        id: `msg-${Date.now()}`,
        ticketId: ticket.id,
        senderId: user?.id || 'me',
        content: inputText,
        isInternal: isStaff && isInternalNote,
        createdAt: new Date().toISOString(),
        sender: {
          id: user?.id || 'me',
          fullName: user?.fullName || 'Вы',
          role: role,
        },
        attachments: uploadedFiles,
      };
      setMessages(prev => [...prev, localMsg]);
      setInputText('');
      setUploadedFiles([]);
      setIsInternalNote(false);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex justify-center items-center p-0 lg:p-6 overflow-hidden">
      {/* Modal Container: Fullscreen on mobile, max-w-4xl on desktop */}
      <div className="bg-white w-full h-full lg:h-[90vh] lg:max-w-4xl lg:rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Top Header */}
        <div className="p-4 lg:p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-200/80 transition"
            >
              <ArrowLeft size={20} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-xs text-indigo-600 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-lg">
                  {ticket.id}
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700">
                  {t.categories[ticket.category] || ticket.category}
                </span>
                <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-lg ${
                  ticket.priority === 'CRITICAL' ? 'bg-rose-50 text-rose-700' :
                  ticket.priority === 'HIGH' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'
                }`}>
                  {t.priorities[ticket.priority]}
                </span>
              </div>
              <h2 className="font-bold text-base lg:text-lg text-slate-900 mt-1 line-clamp-1">
                {ticket.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Status badge / selector */}
            {isStaff ? (
              <select
                value={ticket.status}
                onChange={(e) => handleStatusChange(e.target.value as TicketStatus)}
                className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800 shadow-2xs outline-none cursor-pointer hover:border-indigo-500 transition"
              >
                <option value="NEW">Новая</option>
                <option value="ACCEPTED">Принята</option>
                <option value="IN_PROGRESS">В работе</option>
                <option value="WAITING_CLIENT">Ожидает клиента</option>
                <option value="RESOLVED">Решена</option>
                <option value="CLOSED">Закрыта</option>
              </select>
            ) : (
              <span className="text-xs font-bold px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-xl">
                {t.statuses[ticket.status]}
              </span>
            )}

            <button
              onClick={onClose}
              className="hidden lg:flex w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 items-center justify-center transition"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Ticket Metadata Banner */}
        <div className="bg-slate-50/80 px-4 lg:px-6 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 font-medium">
              <Building2 size={14} className="text-slate-400" />
              {ticket.company?.name}
            </span>
            <span className="flex items-center gap-1.5 font-medium">
              <User size={14} className="text-slate-400" />
              {ticket.client?.fullName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {ticket.assignedDeveloper && (
              <span className="bg-indigo-50 text-indigo-700 font-semibold px-2 py-0.5 rounded-md">
                Исполнитель: {ticket.assignedDeveloper.fullName}
              </span>
            )}
            {/* Client quick close action */}
            {isClient && ticket.status === 'RESOLVED' && (
              <button
                onClick={() => handleStatusChange('CLOSED')}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3 py-1 rounded-lg text-xs transition"
              >
                Подтвердить решение
              </button>
            )}
          </div>
        </div>

        {/* Chat / Content Area */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4 bg-[#f8f9fd]">
          {/* Initial Ticket Problem Statement */}
          <div className="bg-white p-4 lg:p-5 rounded-2xl border border-slate-200/80 shadow-2xs">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
              Исходное описание проблемы
            </p>
            <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {ticket.description}
            </p>
          </div>

          {/* Messages Stream */}
          {messages.map((msg) => {
            const isMe = msg.senderId === user?.id || msg.sender?.fullName === user?.fullName;

            if (msg.isInternal) {
              return (
                <div key={msg.id} className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 text-xs shadow-2xs">
                  <div className="flex items-center justify-between mb-1.5 text-amber-800 font-bold">
                    <span className="flex items-center gap-1.5">
                      <Shield size={14} /> Внутренняя заметка ({msg.sender?.fullName})
                    </span>
                    <span className="text-[10px] text-amber-600 font-normal">
                      Видно только специалистам
                    </span>
                  </div>
                  <p className="text-amber-900 text-sm whitespace-pre-wrap">{msg.content}</p>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1 text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-600">{msg.sender?.fullName}</span>
                  <span>·</span>
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div
                  className={`max-w-[85%] lg:max-w-[70%] p-3.5 rounded-2xl text-sm leading-relaxed shadow-2xs ${
                    isMe
                      ? 'bg-indigo-600 text-white rounded-br-xs'
                      : 'bg-white text-slate-800 border border-slate-100 rounded-bl-xs'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {/* Render message attachments */}
                  {msg.attachments && msg.attachments.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-white/20 space-y-1.5">
                      {msg.attachments.map((att) => (
                        <a
                          key={att.id}
                          href={att.url}
                          target="_blank"
                          rel="noreferrer"
                          className={`flex items-center gap-2 p-2 rounded-xl text-xs font-medium transition ${
                            isMe ? 'bg-indigo-700/60 hover:bg-indigo-700 text-white' : 'bg-slate-50 hover:bg-slate-100 text-slate-700'
                          }`}
                        >
                          <FileText size={15} />
                          <span className="truncate flex-1">{att.originalName}</span>
                          <Download size={14} />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Uploaded File Previews before sending */}
        {uploadedFiles.length > 0 && (
          <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center gap-2 overflow-x-auto shrink-0">
            <span className="text-xs font-semibold text-slate-500">Вложения:</span>
            {uploadedFiles.map((file, idx) => (
              <div key={idx} className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 text-slate-700">
                <Paperclip size={12} className="text-indigo-600" />
                <span className="truncate max-w-[120px]">{file.originalName}</span>
                <button
                  onClick={() => setUploadedFiles(prev => prev.filter((_, i) => i !== idx))}
                  className="text-slate-400 hover:text-rose-500 ml-1"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Input Area */}
        <div className="p-3 lg:p-4 bg-white border-t border-slate-100 shrink-0">
          {/* Internal note toggle for staff */}
          {isStaff && (
            <div className="flex items-center justify-between mb-2 px-1">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isInternalNote}
                  onChange={(e) => setIsInternalNote(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                />
                <span className={isInternalNote ? 'text-amber-700 font-bold' : ''}>
                  🔒 Внутренняя заметка команды (клиент не увидит)
                </span>
              </label>
            </div>
          )}

          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            {/* Hidden File Inputs */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              accept=".jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.txt,.zip"
            />
            <input
              type="file"
              ref={cameraInputRef}
              onChange={handleFileUpload}
              className="hidden"
              accept="image/*"
              capture="environment"
            />

            {/* Desktop / Mobile File Attachment */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Прикрепить файл или скриншот"
              className="w-10 h-10 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 flex items-center justify-center transition shrink-0"
            >
              <Paperclip size={18} />
            </button>

            {/* Camera input for smartphones */}
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              title="Сделать фото камерой"
              className="lg:hidden w-10 h-10 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 flex items-center justify-center transition shrink-0"
            >
              <Camera size={18} />
            </button>

            {/* Text Input */}
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={isInternalNote ? 'Напишите служебную заметку...' : t.ticket.sendPlaceholder}
              className={`flex-1 text-sm rounded-xl px-4 py-2.5 outline-none border transition ${
                isInternalNote
                  ? 'border-amber-300 bg-amber-50/50 focus:border-amber-500'
                  : 'border-slate-200 bg-slate-50/50 focus:bg-white focus:border-indigo-500'
              }`}
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={isSending || (!inputText.trim() && uploadedFiles.length === 0)}
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-white transition shrink-0 ${
                isInternalNote
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40'
              }`}
            >
              <Send size={17} />
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};
