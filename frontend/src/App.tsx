
import React, { useState, useEffect } from 'react';
import { useAuth, AuthProvider } from './hooks/useAuth.js';
import { useI18n, I18nProvider } from './i18n/index.js';
import { DesktopSidebar } from './components/layout/DesktopSidebar.js';
import { DesktopHeader } from './components/layout/DesktopHeader.js';
import { MobileTopBar } from './components/layout/MobileTopBar.js';
import { MobileBottomNav } from './components/layout/MobileBottomNav.js';
import { AdminOverview } from './pages/admin/AdminOverview.js';
import { ClientsPage } from './pages/admin/ClientsPage.js';
import { CompaniesPage } from './pages/admin/CompaniesPage.js';
import { DevelopersPage } from './pages/admin/DevelopersPage.js';
import { SettingsPage } from './pages/admin/SettingsPage.js';
import { ClientDashboard } from './pages/client/ClientDashboard.js';
import { TicketFilters } from './components/tickets/TicketFilters.js';
import { TicketTable } from './components/tickets/TicketTable.js';
import { TicketCard } from './components/tickets/TicketCard.js';
import { TicketDetailModal } from './components/tickets/TicketDetailModal.js';
import { NewTicketModal } from './components/tickets/NewTicketModal.js';
import { AliasAIChat } from './components/ai/AliasAIChat.js';
import { LoginPage } from './pages/auth/LoginPage.js';
import { api } from './services/api.js';
import { TicketItem } from './types/ticket.types.js';

function MainApp() {
  const { user, role, isAuthenticated, isLoading } = useAuth();
  const { t } = useI18n();

  // Navigation page state
  const [page, setPage] = useState<string>(
    role === 'CLIENT' ? 'client_tickets' : 'overview'
  );

  const [tickets, setTickets] = useState<TicketItem[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<TicketItem | null>(null);
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [ticketDraft, setTicketDraft] = useState<any>(null);

  // Filters state for Tickets section
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Sync default page on role switch
  useEffect(() => {
    if (role === 'CLIENT') {
      setPage('client_tickets');
    } else {
      if (
        page === 'client_tickets' ||
        page === 'client_ai' ||
        page === 'client_profile'
      ) {
        setPage('overview');
      }
    }
  }, [role]);

  // Fetch tickets from API
  useEffect(() => {
    if (isAuthenticated) {
      api.getTickets().then(res => {
        setTickets(Array.isArray(res) ? res : []);
      });
    }
  }, [role, isAuthenticated]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f7f8fc] flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  // Filter tickets
  const filteredTickets = tickets.filter(tItem => {
    // Role multi-tenant boundary for CLIENT
    if (
      role === 'CLIENT' &&
      user?.companyId &&
      tItem.companyId !== user.companyId &&
      tItem.company?.name !== user.company?.name
    ) {
      return false;
    }

    if (statusFilter !== 'ALL' && tItem.status !== statusFilter) return false;
    if (priorityFilter !== 'ALL' && tItem.priority !== priorityFilter) return false;
    if (categoryFilter !== 'ALL' && tItem.category !== categoryFilter) return false;

    if (search.trim()) {
      const q = search.toLowerCase();
      const matchId = tItem.id.toLowerCase().includes(q);
      const matchTitle = tItem.title.toLowerCase().includes(q);
      const matchComp = tItem.company?.name?.toLowerCase().includes(q);

      if (!matchId && !matchTitle && !matchComp) return false;
    }

    return true;
  });

  const handleTicketCreated = (newTicket: TicketItem) => {
    setTickets(prev => [newTicket, ...prev]);
    setSelectedTicket(newTicket);
  };

  const handleTicketUpdated = (updated: TicketItem) => {
    setTickets(prev =>
      prev.map(tItem =>
        tItem.id === updated.id ? { ...tItem, ...updated } : tItem
      )
    );
    setSelectedTicket(updated);
  };

  // Delete ticket
  const handleTicketDeleted = async (ticket: TicketItem) => {
    const confirmed = window.confirm(
      `Вы действительно хотите удалить заявку "${ticket.title}" (${ticket.id})? Это действие нельзя отменить.`
    );

    if (!confirmed) return;

    try {
      await api.deleteTicket(ticket.id);

      setTickets(prev =>
        prev.filter(item => item.id !== ticket.id)
      );

      setSelectedTicket(prev =>
        prev?.id === ticket.id ? null : prev
      );

      window.alert('Заявка успешно удалена.');
    } catch (error) {
      window.alert(
        error instanceof Error
          ? error.message
          : 'Не удалось удалить заявку.'
      );
    }
  };

  const handleAIDraft = (draft: any) => {
    setTicketDraft(draft);
    setShowNewTicketModal(true);
  };

  const getPageTitle = () => {
    switch (page) {
      case 'overview': return t.nav.overview;
      case 'tickets': return t.nav.tickets;
      case 'clients': return t.nav.clients;
      case 'companies': return t.nav.companies;
      case 'developers': return t.nav.developers;
      case 'messages': return t.nav.messages;
      case 'ai':
      case 'client_ai': return t.nav.aiAssistant;
      case 'reports': return t.nav.reports;
      case 'settings': return t.nav.settings;
      case 'client_tickets': return t.nav.myTickets;
      case 'client_profile': return t.nav.profile;
      default: return 'ALIAS DESK';
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-slate-900 flex flex-col lg:flex-row antialiased">
      {/* Desktop Fixed Sidebar */}
      <DesktopSidebar
        currentPage={page}
        onPageChange={setPage}
        onOpenNewTicket={() => {
          setTicketDraft(null);
          setShowNewTicketModal(true);
        }}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Desktop Sticky Header */}
        <DesktopHeader
          currentPageTitle={getPageTitle()}
          onOpenNewTicket={() => {
            setTicketDraft(null);
            setShowNewTicketModal(true);
          }}
          showCreateButton={page === 'tickets' || page === 'client_tickets'}
        />

        {/* Mobile Top Bar */}
        <MobileTopBar title={getPageTitle()} />

        {/* Dynamic Page Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">

          {/* CLIENT DASHBOARD */}
          {page === 'client_tickets' && (
            <ClientDashboard
              tickets={tickets}
              onSelectTicket={setSelectedTicket}
              onOpenNewTicket={() => {
                setTicketDraft(null);
                setShowNewTicketModal(true);
              }}
              onOpenAI={() => setPage('client_ai')}
            />
          )}

          {/* ADMIN OVERVIEW */}
          {page === 'overview' && (
            <AdminOverview
              tickets={tickets}
              onSelectTicket={setSelectedTicket}
              onOpenNewTicket={() => {
                setTicketDraft(null);
                setShowNewTicketModal(true);
              }}
              onNavigate={setPage}
              onDeleteTicket={handleTicketDeleted}
            />
          )}

          {/* ALL TICKETS VIEW */}
          {page === 'tickets' && (
            <div className="space-y-5 pb-20 lg:pb-10">
              <TicketFilters
                search={search}
                onSearchChange={setSearch}
                statusFilter={statusFilter}
                onStatusChange={setStatusFilter}
                priorityFilter={priorityFilter}
                onPriorityChange={setPriorityFilter}
                categoryFilter={categoryFilter}
                onCategoryChange={setCategoryFilter}
                onReset={() => {
                  setSearch('');
                  setStatusFilter('ALL');
                  setPriorityFilter('ALL');
                  setCategoryFilter('ALL');
                }}
              />

              {/* Desktop Table */}
              <div className="hidden lg:block bg-white rounded-3xl border border-slate-100 shadow-2xs overflow-hidden">
                <TicketTable
                  tickets={filteredTickets}
                  onSelectTicket={setSelectedTicket}
                  onDeleteTicket={handleTicketDeleted}
                />
              </div>

              {/* Mobile Cards */}
              <div className="lg:hidden space-y-3">
                {filteredTickets.length === 0 ? (
                  <p className="py-12 text-center text-slate-400 text-sm">
                    {t.dashboard.noData}
                  </p>
                ) : (
                  filteredTickets.map(tItem => (
                    <TicketCard
                      key={tItem.id}
                      ticket={tItem}
                      onClick={() => setSelectedTicket(tItem)}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          {/* CLIENTS & OTP INVITATION PAGE */}
          {page === 'clients' && <ClientsPage />}

          {/* COMPANIES PAGE */}
          {page === 'companies' && <CompaniesPage />}

          {/* DEVELOPERS PAGE */}
          {page === 'developers' && <DevelopersPage />}

          {/* ALIAS AI COPILOT CHAT */}
          {(page === 'ai' || page === 'client_ai') && (
            <AliasAIChat onDraftTicket={handleAIDraft} />
          )}

          {/* MESSAGES / COMMUNICATION CENTER */}
          {page === 'messages' && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">
                  Центр сообщений и обращений
                </h2>
                <p className="text-xs text-slate-400">
                  Выберите заявку для перехода к диалогу с клиентом или специалистом
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tickets.map(tItem => (
                  <TicketCard
                    key={tItem.id}
                    ticket={tItem}
                    onClick={() => setSelectedTicket(tItem)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* SETTINGS & DATABASE PAGE */}
          {page === 'settings' && <SettingsPage />}

          {/* CLIENT PROFILE */}
          {page === 'client_profile' && (
            <div className="bg-white rounded-3xl p-6 lg:p-8 border border-slate-100 shadow-2xs max-w-xl space-y-4">
              <h2 className="text-xl font-extrabold text-slate-900">
                Профиль клиента
              </h2>

              <div className="space-y-3 text-sm">
                <p><strong>ФИО:</strong> {user?.fullName}</p>
                <p><strong>Email:</strong> {user?.email}</p>
                <p><strong>Компания:</strong> {user?.company?.name || 'Astana Trade'}</p>
                <p>
                  <strong>Роль в системе:</strong> Клиент (Доступ ограничен собственной компанией)
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-400">
                  Политика безопасности ALIAS DESK: Все данные изолированы на уровне базы данных PostgreSQL.
                </p>
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        currentPage={page}
        onPageChange={setPage}
        onOpenNewTicket={() => {
          setTicketDraft(null);
          setShowNewTicketModal(true);
        }}
      />

      {/* Modals */}
      {selectedTicket && (
        <TicketDetailModal
          ticket={selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onUpdate={handleTicketUpdated}
        />
      )}

      {showNewTicketModal && (
        <NewTicketModal
          onClose={() => {
            setShowNewTicketModal(false);
            setTicketDraft(null);
          }}
          onTicketCreated={handleTicketCreated}
          initialDraft={ticketDraft}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <I18nProvider>
        <MainApp />
      </I18nProvider>
    </AuthProvider>
  );
}
