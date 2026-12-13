import { StatCard } from '@/shared/ui/StatCard';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { Loader2, Plus, Search } from 'lucide-react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useDashboardModel } from './model/useDashboardModel';
import { DashboardOverview } from './ui/DashboardOverview';
import { DashboardSidebar } from './ui/DashboardSidebar';

/* ==========================================================================
   PAGE
   ========================================================================== */
export default function DashboardPage() {
  const model = useDashboardModel();
  const { loading, greeting, handleSearch, searchQuery, setSearchQuery, navigate, statCards } = model;

  /* ------------------------------------------------------------------------
     LOADING
  ------------------------------------------------------------------------ */

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4">
        <Loader2 className="h-9 w-9 animate-spin text-[var(--accent)]" />

        <p className="text-base text-[var(--text-primary)]/45">Загружаем данные…</p>
      </div>
    );
  }

  /* ==========================================================================
     RENDER
     ========================================================================== */

  return (
    <div className="desk-section">
      <SectionHeader
        title={greeting.text}
        subtitle={new Date().toLocaleDateString('ru-RU', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}
      >
        <form
          className="relative w-80 max-w-full"
          onSubmit={(event) => {
            event.preventDefault();
            handleSearch();
          }}
        >
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
            size={18}
          />
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="section-search"
            placeholder="Номер или название заявки"
          />
        </form>
        <ActionButton onClick={() => navigate('/tickets/new', { state: { ticketOrigin: true } })}>
          <Plus size={18} />
          Создать заявку
        </ActionButton>
      </SectionHeader>
      <section aria-label="Статистика" className="section-stats">
        {statCards.map((card) => (
          <StatCard
            key={card.label}
            label={card.label}
            value={card.value}
            icon={card.icon}
            description={card.description}
            onClick={card.onClick}
            color={card.iconColor}
            bg={card.iconBackground}
          />
        ))}
      </section>

      {/* ================================================================
          CONTENT
      ================================================================ */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px] items-start">
        {/* ==============================================================
            LAST TICKETS
        ============================================================== */}

        <DashboardOverview model={model} />

        {/* ==============================================================
            RIGHT COLUMN
        ============================================================== */}

        <DashboardSidebar model={model} />
      </div>
    </div>
  );
}
