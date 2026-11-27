import React from 'react';
import { Code2, Ticket, CheckCircle2, Clock, Mail, Shield, Award } from 'lucide-react';
import { INITIAL_DEMO_USERS, INITIAL_DEMO_TICKETS } from '../../services/api.js';

export const DevelopersPage: React.FC = () => {
  const developers = [
    {
      id: 'dev-1',
      fullName: 'Данияр Садыков',
      email: 'developer@example.com',
      role: 'DEVELOPER',
      specialty: '1С:Бухгалтерия, Закрытие месяца, Интеграция ЭСФ',
      activeTickets: 3,
      resolvedTickets: 18,
      status: 'На смене',
    },
    {
      id: 'dev-2',
      fullName: 'Айбек Мусин',
      email: 'musin@alias-soft.kz',
      role: 'DEVELOPER',
      specialty: '1С:ERP, Сервер PostgreSQL, Базы данных',
      activeTickets: 2,
      resolvedTickets: 24,
      status: 'На смене',
    },
    {
      id: 'dev-3',
      fullName: 'Владислав Ким',
      email: 'kim@alias-soft.kz',
      role: 'DEVELOPER',
      specialty: '1С:ЗУП, Расчёт зарплаты, Кадровый учёт',
      activeTickets: 1,
      resolvedTickets: 15,
      status: 'На смене',
    },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-10">
      <div>
        <h2 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">
          Команда разработчиков и инженеров 1С
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Специалисты Alias-Soft, закреплённые за заявками и техническим сопровождением
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {developers.map((dev) => (
          <div
            key={dev.id}
            className="bg-white rounded-3xl p-6 border border-slate-100 shadow-2xs hover:border-indigo-200 transition"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-base shadow-2xs">
                {dev.fullName[0]}
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                {dev.status}
              </span>
            </div>

            <h3 className="font-extrabold text-lg text-slate-900">
              {dev.fullName}
            </h3>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1">
              <Mail size={12} /> {dev.email}
            </p>

            <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-100/80 text-xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Специализация:</p>
              <p className="font-semibold text-slate-700 leading-relaxed">{dev.specialty}</p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-50 grid grid-cols-2 gap-2 text-center">
              <div className="p-2.5 bg-indigo-50/50 rounded-xl">
                <p className="text-[10px] font-bold text-indigo-600 uppercase">В работе</p>
                <p className="text-lg font-black text-indigo-950 mt-0.5">{dev.activeTickets}</p>
              </div>
              <div className="p-2.5 bg-emerald-50/50 rounded-xl">
                <p className="text-[10px] font-bold text-emerald-600 uppercase">Решено</p>
                <p className="text-lg font-black text-emerald-950 mt-0.5">{dev.resolvedTickets}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
