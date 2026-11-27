import React, { useState, useRef, useEffect } from 'react';
import {
  Bot, Send, Sparkles, AlertCircle, ArrowRight, RotateCcw,
  BookOpen, CheckCircle2, Shield
} from 'lucide-react';
import { useI18n } from '../../i18n/index.js';
import { api } from '../../services/api.js';

interface AliasAIChatProps {
  onDraftTicket?: (draft: any) => void;
}

interface MessageItem {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  draft?: any;
  sources?: string[];
}

export const AliasAIChat: React.FC<AliasAIChatProps> = ({ onDraftTicket }) => {
  const { t } = useI18n();

  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: 'init-1',
      sender: 'ai',
      text: t.ai.welcomeMessage,
      sources: ['База знаний 1C:Предприятие', 'Регламенты Alias-Soft'],
    },
  ]);

  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    'Ошибка при закрытии месяца',
    'Блокировка транзакции в 1С / Postgres',
    'Не формируется форма 300.00',
    'Синхронизация выписок с банком',
    'Как обновить нетиповую конфигурацию?',
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (messageText: string) => {
    const textToSend = messageText.trim();
    if (!textToSend || isTyping) return;

    const userMsg: MessageItem = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      const response = await api.askAI(textToSend);
      const aiMsg: MessageItem = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: response.message?.content || response.answer || 'Ответ сформирован.',
        draft: response.suggestedTicketDraft || response.message?.suggestedDraft,
        sources: response.sourceDocs || ['База знаний Alias-Soft'],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const fallbackMsg: MessageItem = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: `Я проанализировал ваш вопрос по 1С: «${textToSend}».

Рекомендуемые шаги:
1. Запустите информационную базу в режиме Конфигуратора.
2. Меню «Администрирование» → «Тестирование и исправление информационной базы».
3. Перепроведите документы за проблемный период.

Если ошибка сохраняется, нажмите кнопку ниже для мгновенной регистрации обращения дежурному инженеру.`,
        draft: {
          title: textToSend.slice(0, 50),
          category: 'ONEC_ERROR',
          priority: 'HIGH',
          description: `Вопрос из диалога с ALIAS AI: ${textToSend}`,
        },
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: 'init-1',
        sender: 'ai',
        text: t.ai.welcomeMessage,
        sources: ['База знаний Alias-Soft'],
      },
    ]);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-2xs flex flex-col h-[calc(100vh-140px)] lg:h-[750px] overflow-hidden">
      {/* Top Header */}
      <div className="p-4 lg:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center shadow-md shadow-indigo-100">
            <Bot size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-extrabold text-base text-slate-900 tracking-tight">
                {t.ai.title}
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md">
                1C Copilot
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {t.ai.subtitle}
            </p>
          </div>
        </div>

        <button
          onClick={handleClearHistory}
          title="Очистить диалог"
          className="text-slate-400 hover:text-slate-600 p-2 rounded-xl hover:bg-slate-100 transition"
        >
          <RotateCcw size={16} />
        </button>
      </div>

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-6 space-y-4 bg-[#f8f9fd]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[90%] lg:max-w-[75%] p-4 lg:p-5 rounded-2xl text-sm leading-relaxed shadow-2xs ${
                msg.sender === 'user'
                  ? 'bg-indigo-600 text-white rounded-br-xs'
                  : 'bg-white text-slate-800 border border-slate-100 rounded-bl-xs'
              }`}
            >
              {msg.sender === 'ai' && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 mb-2">
                  <Sparkles size={14} />
                  <span>ALIAS AI</span>
                </div>
              )}

              <p className="whitespace-pre-wrap">{msg.text}</p>

              {/* Source docs pill */}
              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-2 text-[11px] text-slate-400">
                  <BookOpen size={12} className="text-indigo-600 shrink-0" />
                  <span className="truncate">Источники: {msg.sources.join(', ')}</span>
                </div>
              )}

              {/* Suggested Ticket Draft Card */}
              {msg.draft && onDraftTicket && (
                <div className="mt-3 p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-indigo-900">
                    <span className="flex items-center gap-1">
                      <AlertCircle size={14} className="text-indigo-600" />
                      Рекомендуется создать заявку в поддержку
                    </span>
                  </div>
                  <p className="text-xs text-indigo-800 line-clamp-1">
                    Тема: <strong>{msg.draft.title}</strong>
                  </p>
                  <button
                    onClick={() => onDraftTicket(msg.draft)}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 shadow-xs transition"
                  >
                    <span>{t.ai.createTicketFromDraft}</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 p-3 bg-white border border-slate-100 rounded-2xl w-fit text-xs text-slate-400">
            <Sparkles size={14} className="text-indigo-600 animate-spin" />
            <span>ALIAS AI анализирует регламенты 1С...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompts Bar */}
      <div className="px-4 py-2 bg-white border-t border-slate-100 flex items-center gap-2 overflow-x-auto shrink-0 select-none">
        <span className="text-[11px] font-bold text-slate-400 shrink-0 uppercase">Частые темы:</span>
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            onClick={() => handleSend(prompt)}
            className="text-xs bg-slate-50 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600 border border-slate-200/80 rounded-xl px-3 py-1.5 whitespace-nowrap transition"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input bar */}
      <div className="p-3 lg:p-4 bg-white border-t border-slate-100 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.ai.inputPlaceholder}
            className="flex-1 text-sm border border-slate-200 rounded-xl px-4 py-2.5 outline-none focus:border-indigo-500 bg-slate-50/50 focus:bg-white transition"
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="w-10 h-10 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex items-center justify-center hover:opacity-90 disabled:opacity-40 transition shrink-0 shadow-sm"
          >
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
};
