import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, User, Briefcase } from 'lucide-react';
import { counterpartiesApi } from '@/entities/api/client';
import type { Counterparty } from '@/entities/types';
import { normalizeCounterpartyType } from '../lib/helpers';

export function useCounterpartiesModel() {
  const navigate = useNavigate();

  const [counterparties, setCounterparties] = useState<Counterparty[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
const [quickFilter, setQuickFilter] = useState<'all' | 'head' | 'branches' | 'active'>('all');
  const [expandedCompanies, setExpandedCompanies] = useState<Set<string>>(new Set());

  const [scanProgress, setScanProgress] = useState<{ loaded: number; total: number } | null>(null);

  const requestIdRef = useRef(0);

  const isSearchMode = !!debouncedSearch.trim() || !!typeFilter;

  /* ── Debounce ─ */

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, typeFilter]);

  /* ── Load data  */

  const loadCounterparties = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);

    try {
      // Обычный режим — обычная пагинация
      if (!isSearchMode) {
        setScanProgress(null);

        const response = await counterpartiesApi.getAll(page, 10);
        if (requestId !== requestIdRef.current) return;

        setCounterparties(response.items);
        setTotalPages(response.total_pages);
        setTotalItems(response.total_items);
        return;
      }

      // Режим поиска/фильтра — динамически грузим всю базу
      setCounterparties([]);
      setTotalPages(1);
      setScanProgress({ loaded: 0, total: 0 });

      let currentPage = 1;
      let lastTotalPages = 1;
      const itemsMap = new Map<string, Counterparty>();

      while (true) {
        const response = await counterpartiesApi.getAll(currentPage, 100);
        if (requestId !== requestIdRef.current) return;

        lastTotalPages = response.total_pages;
        setTotalItems(response.total_items);

        response.items.forEach(item => {
          itemsMap.set(item.id, item);
        });

        setCounterparties(Array.from(itemsMap.values()));
        setScanProgress({ loaded: currentPage, total: lastTotalPages });

        if (currentPage >= lastTotalPages) break;
        currentPage += 1;
      }
    } catch (error) {
      console.error('Failed to load counterparties:', error);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setInitialLoad(false);
        setScanProgress(null);
      }
    }
  }, [page, isSearchMode]);

  useEffect(() => {
    loadCounterparties();
  }, [loadCounterparties]);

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
    initialLoad, totalItems, navigate, isSearchMode, counterparties, headCompanies,
    visibleBranchesCount, visibleActiveCount, quickFilter, handleQuickFilter, search,
    setSearch, debouncedSearch, typeFilter, setTypeFilter, hasFilters, setQuickFilter,
    resetFilters, filteredCompanies, loading, scanProgress, branchesByParent, hasSearch,
    companyMatchesSearch, branchMatchesSearch, expandedCompanies, getTypeIcon,
    formatDate, toggleCompany, totalPages, setPage, page,
  };
}
