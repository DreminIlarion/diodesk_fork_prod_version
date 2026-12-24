import { Pagination } from '@/shared/ui/Pagination';
import { FilterTag } from '@/shared/ui/FilterTag';
import { FilterDropdown, type DropdownOption as FilterOption } from '@/shared/ui/FilterDropdown';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { useCallback, useEffect, useState, useRef } from 'react';
import {
  LayoutGrid, List, Plus, RefreshCcw, Search, Package,
  X,
  Filter,
} from 'lucide-react';
import { productsApi } from '@/entities/api/client';
import { useNavigate } from 'react-router-dom';
import { ActionButton } from '@/shared/ui/ActionButton';

import { ProductCard, type Product } from '@/entities/product/ProductCard';
import { CATEGORIES, STATUSES, catMeta, statusMeta } from '@/entities/product/presentation';
import { ProductModal } from './ProductModal';

// ─── Active Filters ────

function ActiveFilters({
  category, status, onClearCategory, onClearStatus, onClearAll,
}: {
  category: string;
  status: string;
  onClearCategory: () => void;
  onClearStatus: () => void;
  onClearAll: () => void;
}) {
  if (!category && !status) return null;

  const catInfo = catMeta(category);
  const sInfo = statusMeta(status);

  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      <span className="text-base text-[var(--text-primary)]/40 flex items-center gap-1.5">
        <Filter size={14} /> Фильтры:
      </span>

      {category && catInfo && (
        <FilterTag label={catInfo.label} icon={<catInfo.icon size={14} className={catInfo.color} />}
          onRemove={onClearCategory} />
      )}
      {status && sInfo && (
        <FilterTag label={sInfo.label} icon={<span className={`size-2 rounded-full ${sInfo.dot}`} />}
          onRemove={onClearStatus} />
      )}

      <button
        onClick={onClearAll}
        className="text-base text-[var(--accent)]/60 hover:text-[var(--accent)] transition-colors ml-1"
      >
        Сбросить
      </button>
    </div>
  );
}

// ─── Main ─────────

export default function ProductsPage() {
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [view, setView] = useState(() => localStorage.getItem('desk.products.view') === 'list' ? 'list' : 'grid');
  const [count, setCount] = useState<number>();
  const request = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const loadProducts = useCallback(async () => {
    const id = ++request.current;
    setLoading(true);
    setError(null);
    try {
      const res = await productsApi.getProducts({
        page, size: 30,
        category: filterCategory || undefined,
        status: filterStatus || undefined,
        query: debouncedSearch || undefined,
      });
      if (id !== request.current) return;
      setProducts(res.items);
      setTotalPages(res.total_pages);
      setCount(res.total_items);
    } catch {
      if (id === request.current) setError('Не удалось загрузить продукты');
    } finally {
      if (id === request.current) setLoading(false);
    }
  }, [page, filterCategory, filterStatus, debouncedSearch]);

  useEffect(() => {
    if (debouncedSearch === searchQuery.trim()) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const categoryOptions: FilterOption[] = CATEGORIES.map(c => ({
    value: c.value,
    label: c.label,
    icon: <c.icon size={16} className={c.color} />,
  }));

  const statusOptions: FilterOption[] = STATUSES.map(s => ({
    value: s.value,
    label: s.label,
    dot: s.dot,
  }));

  return (
    <div className="desk-section product-catalog">
      <SectionHeader title="Продукты" count={error ? undefined : count} subtitle="Справочник ПО и оборудования">
        <button type="button" onClick={loadProducts} title="Обновить" aria-label="Обновить"><RefreshCcw size={18} className={loading ? "animate-spin" : ""}/></button>
        <ActionButton onClick={() => navigate('/products/new')}><Plus size={18}/>Добавить продукт</ActionButton>
      </SectionHeader>

      {/* ── Поиск + фильтры ── */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/40 pointer-events-none"
          />
          <input
            value={searchQuery}
            aria-label="Поиск продуктов"
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Поиск по названию, вендору..."
            className="section-search"
          />

          {searchQuery && (
            <button
              type="button"
              aria-label="Очистить поиск" onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-md
                         text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/60 hover:bg-[var(--hover-2)] transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <FilterDropdown label="Категория"
          value={filterCategory}
          onChange={v => {
            setFilterCategory(v);
            setPage(1);
          }}
          options={categoryOptions}
          placeholder="Категория"
          icon={<Package size={16} />}
        />

        <FilterDropdown label="Статус"
          value={filterStatus}
          onChange={v => {
            setFilterStatus(v);
            setPage(1);
          }}
          options={statusOptions}
          placeholder="Статус"
          icon={<Filter size={16} />}
        />
        <div className="catalog-views" role="group" aria-label="Вид продуктов">
          {([['grid', 'Карточки', LayoutGrid], ['list', 'Список', List]] as const).map(([id, label, Icon]) => (
            <button type="button" key={id} data-control data-active={view === id} aria-pressed={view === id}
              onClick={() => {
                setView(id);
                localStorage.setItem('desk.products.view', id);
              }}>
              <Icon size={17}/>{label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Активные фильтры ── */}
      <ActiveFilters
        category={filterCategory}
        status={filterStatus}
        onClearCategory={() => {
          setFilterCategory('');
          setPage(1);
        }}
        onClearStatus={() => {
          setFilterStatus('');
          setPage(1);
        }}
        onClearAll={() => {
          setFilterCategory('');
          setFilterStatus('');
          setPage(1);
        }}
      />

      {loading ? (
        <div className="catalog-items" data-view={view} role="status" aria-label="Загрузка продуктов">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="catalog-item catalog-loading" />)}
        </div>
      ) : error ? (
        <div role="alert" className="catalog-empty">{error}
          <button data-control onClick={loadProducts}>Повторить</button>
        </div>
      ) : products.length === 0 ? (
        <div role="status" className="catalog-empty">
          <Package size={32}/>
          {debouncedSearch || filterCategory || filterStatus ? (
            <>
              <strong>Продукты не найдены</strong>
              <button data-control onClick={() => {
                setSearchQuery('');
                setDebouncedSearch('');
                setFilterCategory('');
                setFilterStatus('');
                setPage(1);
              }}>Сбросить поиск и фильтры</button>
            </>
          ) : 'В каталоге пока нет продуктов'}
        </div>
      ) : (
        <div className="catalog-items" data-view={view}>
          {products.map(product => (
            <ProductCard key={product.id} product={product} onClick={() => setSelectedProduct(product)} />
          ))}
        </div>
      )}

      {!loading && !error && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}

      {/* ── Модалка продукта ── */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
        />
      )}
    </div>
  );
}