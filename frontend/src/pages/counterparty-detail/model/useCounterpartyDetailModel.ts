import { collectPages } from '@/shared/lib/pagination';
import { useEntryState } from '@/shared/hooks/useEntryState';
import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Users, FileText, Ticket, History, Info, UserCheck, Layers, GitBranch, FolderOpen } from 'lucide-react';
import { counterpartiesApi, ticketsApi, projectsApi, contractsApi } from '@/entities/api/client';
import type { Counterparty, CounterpartyCustomer, TicketListItem, Project } from '@/entities/types';
import { type TabType } from './types';

export function useCounterpartyDetailModel() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [counterparty, setCounterparty] =
    useState<Counterparty | null>(null);

  const [customers, setCustomers] =
    useState<CounterpartyCustomer[]>([]);

  const [tickets, setTickets] =
    useState<TicketListItem[]>([]);

  // ── Проекты
  const [projects, setProjects] =
    useState<Project[]>([]);

  const [projectsCount, setProjectsCount] =
    useState(0);

  const [productsCount, setProductsCount] = useState(0);  
  const [contractsCount, setContractsCount] = useState(0);

  const [branches, setBranches] =
    useState<Counterparty[]>([]);

  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] =
    useEntryState<TabType>('useCounterpartyDetailModel-tab', 'info');

  const [showDeleteModal, setShowDeleteModal] =
    useState(false);

  const [deleting, setDeleting] = useState(false);

  const [showEditModal, setShowEditModal] =
    useState(false);

  useEffect(() => {
    if (id) {
      loadData();
    }
  }, [id]);

  const loadData = async () => {
    try {
      setLoading(true);

      const cp =
        await counterpartiesApi.getById(id!);

      setCounterparty(cp);

      try {
        setCustomers(await counterpartiesApi.getCustomers(id!));
      } catch {
        setCustomers([]);
      }

      try {
        const { items } = await collectPages((page, size) =>
          ticketsApi.getAll(page, size, { counterparty_id: id }));
        setTickets(items);
      } catch {
        setTickets([]);
      }

      // ── Проекты контрагента
      try {
        const { items, total_items } = await collectPages((page, size) =>
          projectsApi.getByCounterparty(id!, page, size));
        setProjects(items);
        setProjectsCount(total_items);
      } catch {
        setProjects([]);
        setProjectsCount(0);
      }

      try {
  const r = await counterpartiesApi.getProducts(id!, 1, 1);
  setProductsCount(
    typeof r?.total_items === 'number' ? r.total_items : 0,
  );
} catch {
  setProductsCount(0);
}

try {
  const r = await contractsApi.list({ counterparty_id: id!, page: 1, size: 1 });
  setContractsCount(
    typeof r?.total_items === 'number' ? r.total_items : 0,
  );
} catch {
  setContractsCount(0);
}

      try {
        const r =
          await counterpartiesApi.getBranches(id!);

        setBranches(r);
      } catch {
        setBranches([]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);

    try {
      await counterpartiesApi.delete(id!);
      navigate('/counterparties');
    } catch (e) {
      console.error(e);
    } finally {
      setDeleting(false);
    }
  };

  const canAddBranch =
    counterparty?.counterparty_type ===
    'Юридическое лицо';

  const statusClr = (s: string) =>
    ({
      new: 'bg-blue-500/15 text-[var(--info)] border-blue-500/30',
      pending_approval:
        'bg-neutral-500/15 text-[var(--text-muted)] border-[var(--text-muted)]/15',
      open: 'bg-cyan-500/15 text-[var(--info)] border-cyan-500/30',
      in_progress:
        'bg-yellow-500/15 text-[var(--warning)] border-yellow-500/30',
      waiting:
        'bg-purple-500/15 text-[var(--info)] border-purple-500/30',
      resolved:
        'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      closed:
        'bg-neutral-500/15 text-[var(--text-muted)] border-[var(--text-muted)]/15',
      reopened:
        'bg-orange-500/15 text-[var(--warning)] border-orange-500/30',
      rejected:
        'bg-neutral-500/15 text-[var(--text-muted)] border-[var(--text-muted)]/15',
      cancelled:
        'bg-neutral-500/15 text-[var(--text-muted)] border-[var(--text-muted)]/15',
    })[s] ??
    'bg-neutral-500/15 text-[var(--text-muted)] border-[var(--text-muted)]/15';

  const priorityClr = (p: string) =>
    ({
      low: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
      medium:
        'bg-yellow-500/15 text-[var(--warning)] border-yellow-500/30',
      high: 'bg-orange-500/15 text-[var(--warning)] border-orange-500/30',
      critical:
        'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/15',
    })[p] ??
    'bg-neutral-500/15 text-[var(--text-muted)] border-[var(--text-muted)]/15';

  const fmtDate = (d: string) =>
    new Date(d).toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const fmtDateShort = (d: string) =>
    new Date(d).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

  const tabs: {
    id: TabType;
    label: string;
    icon: any;
    count?: number;
    hidden?: boolean;
  }[] = [
      {
        id: 'info',
        label: 'Информация',
        icon: Info,
      },
      {
        id: 'contact',
        label: 'Контакты',
        icon: UserCheck,
        count:
          counterparty?.contact_persons?.length,
      },
      {
        id: 'products',
        label: 'Продукты',
        icon: Layers,
        count: productsCount,
      },
      {
  id: 'contracts',
  label: 'Договоры',
  icon: FileText,
  count: contractsCount,
},
      {
        id: 'projects',
        label: 'Проекты',
        icon: FolderOpen,
        count: projectsCount,
      },
      {
        id: 'branches',
        label: 'Подразделения',
        icon: GitBranch,
        count: branches.length,
        hidden: !canAddBranch,
      },
      {
        id: 'customers',
        label: 'Сотрудники',
        icon: Users,
        count: customers.length,
      },
      {
        id: 'tickets',
        label: 'Заявки',
        icon: Ticket,
        count: tickets.length,
      },
      {
        id: 'history',
        label: 'История',
        icon: History,
      },
    ];

  return {
    loading, counterparty, navigate, setShowEditModal, setShowDeleteModal, tabs,
    setActiveTab, activeTab, fmtDate, id, customers, loadData, setProductsCount,
    setContractsCount, projectsCount, projects, canAddBranch, tickets, statusClr,
    priorityClr, fmtDateShort, branches, showDeleteModal, deleting, handleDelete,
    showEditModal, setCounterparty,
  };
}
