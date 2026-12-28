import { Pagination } from '@/shared/ui/Pagination';
import { ActionButton } from '@/shared/ui/ActionButton';
import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Product } from '@/entities/product/ProductCard';
import {Loader2, Package, X, Link2, RefreshCcw} from 'lucide-react';
import {linkedProducts, matchesProduct} from '@/entities/product/linked';
import {LinkedProduct} from './LinkedProduct';
import { counterpartiesApi, productsApi } from '@/entities/api/client';


// ─── Вкладка продуктов ────────────────────────────────────────────────────────
export function ProductsTab({ counterpartyId }: { counterpartyId: string }) {
  const [page, setPage] = useState(1);
  const [search,setSearch] = useState('');
  const linked = useQuery(linkedProducts(counterpartyId));
  const all = linked.data?.items ?? [];
  const matches = all.filter(link=>matchesProduct(link,search));
  const products = matches.slice((page-1)*10,page*10);
  const totalPages = Math.max(1,Math.ceil(matches.length/10));
  const loading = linked.isPending;
  const error = linked.isError ? 'Не удалось загрузить продукты' : null;
  useEffect(() => {
    if (linked.data && page > Math.max(1, totalPages)) setPage(Math.max(1, totalPages));
  }, [linked.data, page, totalPages]);

  const [expandedId, setExpandedId] =
    useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const choices = useQuery({
    queryKey: ['products', 'list', 'all'],
    enabled: showForm,
    queryFn: ({ signal }) => collectPages<Product>((page, size) =>
      productsApi.getProducts({ page, size }, signal)),
  });
  const allProducts = choices.data?.items ?? [];
  const loadingAll = choices.isPending;
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedProduct, setSelectedProduct] =
    useState<Product | null>(null);

  const [serialNumber, setSerialNumber] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const filtered = filterQuery.trim()
    ? allProducts.filter(
      p =>
        (p.display_name || p.name || '')
          .toLowerCase()
          .includes(filterQuery.toLowerCase()) ||
        (p.vendor || '')
          .toLowerCase()
          .includes(filterQuery.toLowerCase()),
    )
    : allProducts;

  const handleLink = async () => {
    if (!selectedProduct || !serialNumber.trim() || linking) return;
    setLinking(true);
    setLinkError(null);
    try {
      await counterpartiesApi.linkProduct(counterpartyId, {
        product_id: selectedProduct.id,
        serial_number: serialNumber.trim(),
      });
      setSelectedProduct(null);
      setFilterQuery('');
      setSerialNumber('');
      setShowForm(false);
      setSearch('');
      setPage(1);
    } catch (err: any) {
      setLinkError(
        typeof err?.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Не удалось привязать продукт',
      );
    } finally {
      setLinking(false);
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setSelectedProduct(null);
    setFilterQuery('');
    setSerialNumber('');
    setLinkError(null);
  };

  return (
    <div className="cp-products">
      <div className="cp-product-tools">
        <input type="search" className="work-input" aria-label="Поиск привязанных продуктов"
          placeholder="Продукт, производитель или серийный номер"
          value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}}/>
        <button title="Обновить" aria-label="Обновить продукты" onClick={()=>void linked.refetch()}>
          <RefreshCcw size={17} className={linked.isFetching?'animate-spin':''}/>
        </button>
        <ActionButton disabled={linking} onClick={()=>showForm?closeForm():setShowForm(true)}>
          {showForm?<X size={16}/>:<Link2 size={16}/>}{showForm?'Отмена':'Привязать продукт'}
        </ActionButton>
      </div>

      {showForm && <div className="work-panel work-stack">
        <h3 className="work-heading">Привязать продукт</h3>
        {linkError && <p role="alert" className="work-error">{linkError}</p>}
        <div className="work-grid">
          <section className="work-stack">
            <label className="work-label">1. Найдите продукт
              <input type="search" className="work-input" value={filterQuery} onChange={e=>setFilterQuery(e.target.value)} placeholder="Название или производитель"/>
            </label>
            <div className="grid gap-1 max-h-60 overflow-auto">
              {choices.isError?'Не удалось загрузить продукты':loadingAll?'Загрузка…':!filtered.length?'Нет подходящих продуктов':filtered.map(p=>
                <button key={p.id} className="work-choice text-left" aria-pressed={p.id===selectedProduct?.id} disabled={linking}
                  onClick={()=>{setSelectedProduct(p);setLinkError(null);setSerialNumber('')}}>
                  <span className="flex-1">{p.name||p.display_name}<small className="block work-muted">{[p.vendor,p.version].filter(Boolean).join(' · ')}</small></span>
                </button>)}
            </div>
          </section>
          <section className="work-stack rounded-xl bg-[var(--hover-1)] p-4">
            <strong>{selectedProduct?.display_name || selectedProduct?.name || 'Продукт не выбран'}</strong>
            <label className="work-label">2. Серийный номер *
              <input className="work-input" disabled={!selectedProduct||linking} value={serialNumber} onChange={e=>setSerialNumber(e.target.value)} placeholder="SN-123456789"/>
            </label>
            <ActionButton onClick={handleLink} disabled={linking||!selectedProduct||!serialNumber.trim()}><Link2 size={16}/>{linking?'Привязываем…':'Привязать продукт'}</ActionButton>
          </section>
        </div>
      </div>}

      <div className="cp-product-grid">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2
              size={24}
              className="text-[var(--accent)]/40 animate-spin"
            />
          </div>
        ) : error ? (
          <div className="py-12 text-center text-base text-[var(--accent)]">
            {error}
          </div>
        ) : !matches.length && search.trim() ? (
          <button className="work-choice" onClick={()=>{setSearch('');setPage(1)}}>Ничего не найдено · Сбросить поиск</button>
        ) : products.length === 0 && !showForm ? (
          <div className="flex flex-col items-center py-20 text-center px-6">
            <Package
              size={36}
              className="text-[var(--text-primary)]/15 mb-4"
            />

            <p className="text-[var(--text-primary)]/60 text-base font-semibold mb-1">
              Нет привязанных продуктов
            </p>

            <p className="text-[var(--text-primary)]/40 text-sm mb-5">
              Привяжите продукты к контрагенту
            </p>

            {!showForm && (
              <ActionButton
                onClick={() => setShowForm(true)}
              >
                <Link2 size={16} />
                Привязать
              </ActionButton>
            )}
          </div>
        ) : (
          products.map(link=><LinkedProduct key={link.id} company={counterpartyId} link={link}
            expanded={expandedId===link.id} toggle={()=>setExpandedId(current=>current===link.id?null:link.id)}/>)
        )}
      </div>
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  );
}
