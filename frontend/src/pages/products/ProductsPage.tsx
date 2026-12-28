import {companyDirectory} from '@/entities/api/directories';
import {linkedProducts, matchesProduct} from '@/entities/product/linked';
import {useEntryState} from '@/shared/hooks/useEntryState';
import { useMutationState, useQuery } from '@tanstack/react-query';
import { Pagination } from '@/shared/ui/Pagination';
import { ProductIdentity } from '@/entities/product/ProductIdentity';
import './directory.css';
import { FilterDropdown, type DropdownOption as FilterOption } from '@/shared/ui/FilterDropdown';
import { SectionHeader } from '@/shared/ui/SectionHeader';
import { useEffect, useState } from 'react';
import {
  Building2, LayoutGrid, List, ArrowUpRight, Pencil, Loader2, Plus, RefreshCcw, Search, Package,
  X,
  Filter,
} from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { productsApi } from '@/entities/api/client';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ActionButton } from '@/shared/ui/ActionButton';

import { ProductCard, type Product } from '@/entities/product/ProductCard';
import { CATEGORIES, STATUSES } from '@/entities/product/presentation';
import { ProductModal } from './ProductModal';

export default function ProductsPage() {
  const [params] = useSearchParams();
  return <ProductCatalog key={params.get('q') ?? ''}/>;
}

type CatalogItem = Product & {linkId?:string; serial?:string|null};

function ProductCatalog() {
  const navigate = useNavigate();

  const [view, setView] = useState(() => localStorage.getItem('desk.products.view') === 'list' ? 'list' : 'grid');
  const canEdit=useAuthStore(s=>s.user?.roles?.some(r=>['admin','support_manager','support_agent'].includes(r)));
  const [page, setPage] = useEntryState('catalog-page',1);
  const [url] = useSearchParams();
  const [searchQuery, setSearchQuery] = useEntryState('catalog-search',url.get('q') ?? '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);
  const [filterCategory, setFilterCategory] = useEntryState('catalog-category','');
  const [filterStatus, setFilterStatus] = useEntryState('catalog-status','');
  const [openId,setOpenId] = useEntryState('catalog-open','');
  const [company,setCompany] = useEntryState('catalog-company','');
  const companyId = canEdit ? company : '';
  const companies = useQuery({...companyDirectory,enabled:!!canEdit});
  const linked = useQuery(linkedProducts(companyId));

  const params = {
    page, size: 30, category: filterCategory || undefined,
    status: filterStatus || undefined, query: debouncedSearch || undefined,
  };
  const catalog = useQuery<{ items: Product[]; total_items: number; total_pages: number }>({
    enabled: !companyId,
    queryKey: ['products', 'list', params],
    queryFn: ({ signal }) => productsApi.getProducts(params, signal),
  });
  const source = companyId ? linked : catalog;
  const matches = companyId ? linked.data?.items.filter(link =>
    (!filterCategory || link.product.category === filterCategory) &&
    (!filterStatus || link.product.status === filterStatus) &&
    matchesProduct(link,debouncedSearch)) : undefined;
  const products: CatalogItem[] = companyId
    ? (matches ?? []).slice((page-1)*params.size,page*params.size)
      .map(link=>({...link.product,linkId:link.id,serial:link.serial_number}))
    : catalog.data?.items ?? [];
  const current = products.find(p=>(p.linkId ?? p.id)===openId);
  // Keep the dialog open when editing a serial removes the row from a filtered catalog.
  const [opened,setOpened] = useState<CatalogItem>();
  useEffect(()=>{if(current) setOpened(current)},[current?.id,current?.linkId,openId]);
  const selectedProduct = current ?? (openId ? opened : undefined);
  const count = companyId ? matches?.length : catalog.data?.total_items;
  const totalPages = companyId ? Math.max(1,Math.ceil((count ?? 0)/params.size)) : catalog.data?.total_pages ?? 1;
  const loading = source.isPending;
  const error = source.isError ? 'Не удалось загрузить продукты' : null;
  const loadProducts = () => void source.refetch();
  useEffect(()=>{
    if (count !== undefined && page > totalPages) setPage(Math.max(1,totalPages));
  },[count,page,totalPages]);
  const [pending] = useMutationState({
    filters: { mutationKey: ['products', 'create'], status: 'pending' },
    select: mutation => mutation.state.variables as Parameters<typeof productsApi.createProduct>[0],
  });
  const account = useAuthStore(state => state.user?.id || state.user?.user_id);
  const { data: draft } = useQuery<unknown, Error, boolean>({
    queryKey: ['products', 'failed-draft', account], enabled: false, queryFn: () => null, select: Boolean,
  });

  useEffect(() => {
    if (debouncedSearch === searchQuery.trim()) return;
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, debouncedSearch]);



  const chooseCategory = (value:string) => {
    setFilterCategory(value);
    setPage(1);
  };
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
        <button type="button" onClick={loadProducts} title="Обновить" aria-label="Обновить"><RefreshCcw size={18} className={source.isFetching ? "animate-spin" : ""}/></button>
        {canEdit && <ActionButton disabled={!!pending} onClick={() => navigate('/products/new')}><Plus size={18}/>Добавить продукт</ActionButton>}
      </SectionHeader>

      {/* ── Поиск + фильтры ── */}
      <div className="pc-toolbar">
        <div className="relative pc-search">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/40 pointer-events-none"
          />
          <input
            value={searchQuery}
            aria-label="Поиск продуктов"
            onChange={e => setSearchQuery(e.target.value)}
            placeholder={companyId?'Название, вендор или серийный номер':'Поиск по названию, вендору…'}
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

        {canEdit && <div className="pc-company">
          {companies.isError ? <button data-control onClick={()=>void companies.refetch()}>Загрузить контрагентов повторно</button> :
            <FilterDropdown label="Контрагент" searchable loading={companies.isPending} icon={<Building2 size={17}/>}
              options={(companies.data?.items ?? []).map(c=>({value:c.id,label:c.name}))}
              value={companyId} placeholder="Все контрагенты"
              onChange={v=>{setCompany(v);setPage(1)}}/>}
        </div>}
        <div className="pc-mobile">
          <FilterDropdown label="Категория" value={filterCategory} onChange={chooseCategory}
            options={categoryOptions} placeholder="Категория" icon={<Package size={16}/>}/>
        </div>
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

      <div className="pc-categories" role="group" aria-label="Категории продуктов">
        <button onClick={()=>chooseCategory('')} aria-pressed={!filterCategory}>Все</button>
        {CATEGORIES.map(({value,label,icon:Icon})=><button key={value} data-category={value}
          onClick={()=>chooseCategory(filterCategory===value?'':value)} aria-pressed={filterCategory===value}>
          <Icon size={16}/>{label}
        </button>)}
      </div>
      {(companyId || filterCategory || filterStatus || debouncedSearch) && <div className="pc-results" role="status">
        <span>{loading?'Ищем…':'Найдено · '+(count ?? 0)}</span>
        <button onClick={()=>{setCompany('');chooseCategory('');setFilterStatus('');setSearchQuery('');setDebouncedSearch('')}}>
          Сбросить всё <X size={15}/>
        </button>
      </div>}

      {pending && <div role="status" className="space-y-2">
        <span className="flex items-center gap-2"><Loader2 className="animate-spin" size={16}/>Добавляем продукт…</span>
        <div className="catalog-items products-gallery" data-view={view}><ProductCard product={pending}/></div>
      </div>}
      {draft && !pending && <div role="alert" className="flex items-center gap-3">
        Продукт не сохранён.
        <button data-control onClick={() => navigate('/products/new', { state: { restoreProduct: true } })}>
          Вернуться к заполненной форме
        </button>
      </div>}
      {loading ? (
        <div className="catalog-items products-gallery" data-view={view} role="status" aria-label="Загрузка продуктов">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="catalog-item catalog-loading" />)}
        </div>
      ) : error ? (
        <div role="alert" className="catalog-empty">{error}
          <button data-control onClick={loadProducts}>Повторить</button>
        </div>
      ) : !products.length && pending ? null : products.length === 0 ? (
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
          ) : companyId ? 'У контрагента пока нет привязанных продуктов' : 'В каталоге пока нет продуктов'}
        </div>
      ) : (
        <div className="catalog-items products-gallery" data-view={view}>
          {products.map(product => (
            <article key={product.linkId ?? product.id} className="pc-record" data-category={product.category}>
              <button className="pc-read" onClick={()=>setOpenId(product.linkId ?? product.id)} aria-haspopup="dialog">
                <ProductIdentity product={product}/>
                {view==='grid' && product.description && <span className="pc-description">{product.description}</span>}
                <span className="pc-bottom">
                  {product.linkId ? <span>Серийный № {product.serial || 'не указан'}</span> : product.registration_number && <span>№ {product.registration_number}</span>}
                  <span className="pc-open">Подробнее <ArrowUpRight size={16}/></span>
                </span>
              </button>
              {canEdit && product.status!=='archived' && <button className="pc-edit" aria-label={'Редактировать '+product.name}
                title="Редактировать продукт" onClick={()=>navigate('/products/'+product.id+'/edit',{state:{fromCatalog:true}})}>
                <Pencil size={16}/>
              </button>}
            </article>
          ))}
        </div>
      )}

      {!loading && !error && <Pagination page={page} totalPages={totalPages} onChange={setPage} />}

      {/* ── Модалка продукта ── */}
      {selectedProduct && (
        <ProductModal
          product={selectedProduct}
          key={selectedProduct.id}
          onClose={() => setOpenId('')}
        />
      )}
    </div>
  );
}