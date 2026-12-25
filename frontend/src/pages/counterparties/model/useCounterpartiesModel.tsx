import { useQuery } from '@tanstack/react-query';
import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, User, Briefcase } from 'lucide-react';
import { counterpartiesApi } from '@/entities/api/client';
import type { Counterparty } from '@/entities/types';
import { normalizeCounterpartyType } from '../lib/helpers';

export function useCounterpartiesModel() {
  const navigate = useNavigate();

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
const [quickFilter, setQuickFilter] = useState<'all' | 'head' | 'branches' | 'active'>('all');
  const [expandedCompanies, setExpandedCompanies] = useState<Set<string>>(new Set());

  const [scanProgress, setScanProgress] = useState<{ loaded: number; total: number } | null>(null);

  const opened = useRef(false);

  const isSearchMode = !!debouncedSearch.trim() || !!typeFilter || quickFilter !== 'all';

  /* ── Debounce ─ */

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, typeFilter]);

  const result = useQuery({
    queryKey: ['counterparties', 'list', isSearchMode ? 'all' : page],
    queryFn: async ({ signal }) => {
      if (!isSearchMode) return counterpartiesApi.getAll(page, 10, undefined, signal);
      const all = await collectPages(async (n, size) => {
        const batch = await counterpartiesApi.getAll(n, size, undefined, signal);
        if (!signal.aborted) setScanProgress({ loaded: n, total: batch.total_pages });
        return batch;
      });
      return { ...all, total_pages: 1 };
    },
  });
  const counterparties = result.data?.items ?? [];
  const totalItems = result.data?.total_items ?? 0;
  const totalPages = result.data?.total_pages ?? 1;
  const loading = result.isPending;
  const initialLoad = loading && !opened.current;
  useEffect(() => {
    if (!loading) {
      opened.current = true;
      setScanProgress(null);
    }
  }, [loading]);

  /* ── Grouping ─ */

  const headCompanies = useMemo(
    () => counterparties.filter(cp => !cp.parent_id && !cp.is_branch),
    [counterparties]
  );

  const branchesByParent = useMemo(() => {
    const map = new Map<string, Counterparty[]>();

    counterparties.forEach(cp => {
      if (cp.parent_id && cp.is_branch) {
        if (!map.has(cp.parent_id)) map.set(cp.parent_id, []);
        map.get(cp.parent_id)!.push(cp);
      }
    });

    map.forEach(branches => branches.sort((a, b) => a.name.localeCompare(b.name)));
    return map;
  }, [counterparties]);

  /* ── Search logic ───────────────────────────────────────────────────── */

  const normalizedSearch = debouncedSearch.trim().toLowerCase();
  const hasSearch = !!normalizedSearch;

  const matchesText = useCallback(
    (value?: string | null) => (value || '').toLowerCase().includes(normalizedSearch),
    [normalizedSearch]
  );

  const branchMatchesSearch = useCallback((branch: Counterparty) => {
    return (
      matchesText(branch.name) ||
      matchesText(branch.legal_name) ||
      matchesText(branch.email) ||
      matchesText(branch.phone) ||
      (branch.inn || '').toLowerCase().includes(normalizedSearch)
    );
  }, [matchesText, normalizedSearch]);

  const companyMatchesSearch = useCallback((company: Counterparty) => {
    return (
      matchesText(company.name) ||
      matchesText(company.legal_name) ||
      matchesText(company.email) ||
      matchesText(company.phone) ||
      (company.inn || '').toLowerCase().includes(normalizedSearch)
    );
  }, [matchesText, normalizedSearch]);

  const filteredCompanies = useMemo(() => {
  // quickFilter = 'branches' → показываем филиалы отдельными карточками,
  // но так как список строится от головных компаний, отфильтруем
  // только те головные, у которых есть подразделения.
  if (quickFilter === 'branches') {
    return headCompanies.filter(company => {
      const branches = branchesByParent.get(company.id) || [];
      if (branches.length === 0) return false;


            const matchesType = !typeFilter || branches.some(b => normalizeCounterpartyType(b.counterparty_type) === typeFilter);
      if (!matchesType) return false;

      if (!hasSearch) return true;

      return branches.some(branchMatchesSearch);
    });
  }

  if (quickFilter === 'active') {
    return headCompanies.filter(company => {
      if (!company.is_active) return false;

            const matchesType = !typeFilter || normalizeCounterpartyType(company.counterparty_type) === typeFilter;
      if (!matchesType) return false;

      if (!hasSearch) return true;

      const branches = branchesByParent.get(company.id) || [];
      return companyMatchesSearch(company) || branches.some(branchMatchesSearch);
    });
  }

  if (quickFilter === 'head') {
    return headCompanies.filter(company => {
            const matchesType = !typeFilter || normalizeCounterpartyType(company.counterparty_type) === typeFilter;
      if (!matchesType) return false;

      if (!hasSearch) return true;

      const branches = branchesByParent.get(company.id) || [];
      return companyMatchesSearch(company) || branches.some(branchMatchesSearch);
    });
  }

  // quickFilter === 'all' — обычное поведение
  return headCompanies.filter(company => {
        const matchesType = !typeFilter || normalizeCounterpartyType(company.counterparty_type) === typeFilter;
    if (!matchesType) return false;

    if (!hasSearch) return true;

    const branches = branchesByParent.get(company.id) || [];
    return companyMatchesSearch(company) || branches.some(branchMatchesSearch);
  });
}, [
  headCompanies,
  branchesByParent,
  typeFilter,
  quickFilter,
  hasSearch,
  companyMatchesSearch,
  branchMatchesSearch,
]);

  useEffect(() => {
    if (!hasSearch) return;

    setExpandedCompanies(prev => {
      const next = new Set(prev);

      filteredCompanies.forEach(company => {
        const branches = branchesByParent.get(company.id) || [];
        if (branches.some(branchMatchesSearch)) {
          next.add(company.id);
        }
      });

      return next;
    });
  }, [hasSearch, filteredCompanies, branchesByParent, branchMatchesSearch]);

  /* ── Stats ──── */

  const visibleBranchesCount = useMemo(
    () => counterparties.filter(cp => cp.is_branch).length,
    [counterparties]
  );

  const visibleActiveCount = useMemo(
    () => counterparties.filter(cp => cp.is_active).length,
    [counterparties]
  );

  /* ── UI helpers ────────────────────────────────────────────────────── */

  const toggleCompany = (companyId: string) => {
    setExpandedCompanies(prev => {
      const next = new Set(prev);
      if (next.has(companyId)) next.delete(companyId);
      else next.add(companyId);
      return next;
    });
  };

 const resetFilters = () => {
  setSearch('');
  setTypeFilter('');
  setQuickFilter('all');
  setPage(1);
};

  const handleQuickFilter = (filter: 'all' | 'head' | 'branches' | 'active') => {
  setQuickFilter(filter);
  setPage(1);
};

  const hasFilters = !!(search || typeFilter || quickFilter !== 'all');

const getTypeIcon = (type: string, size: 'sm' | 'md' = 'md') => {
  const cls = size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';

  switch (normalizeCounterpartyType(type)) {
      case 'Юридическое лицо':
        return <Building2 className={`${cls} text-[var(--text-secondary)]`} />;
      case 'Физическое лицо':
        return <User className={`${cls} text-[var(--text-secondary)]`} />;
      case 'Индивидуальный предприниматель':
        return <Briefcase className={`${cls} text-[var(--text-secondary)]`} />;
      default:
        return <Building2 className={`${cls} text-[var(--text-secondary)]`} />;
    }
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  return {
    failed: result.isError, retry: result.refetch, initialLoad, totalItems, navigate, isSearchMode, counterparties, headCompanies,
    visibleBranchesCount, visibleActiveCount, quickFilter, handleQuickFilter, search,
    setSearch, debouncedSearch, typeFilter, setTypeFilter, hasFilters, setQuickFilter,
    resetFilters, filteredCompanies, loading, scanProgress, branchesByParent, hasSearch,
    companyMatchesSearch, branchMatchesSearch, expandedCompanies, getTypeIcon,
    formatDate, toggleCompany, totalPages, setPage, page,
  };
}
