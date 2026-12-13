import { collectPages } from '@/shared/lib/pagination';
import { useState, useEffect, useCallback } from 'react';
import { Building2, Trash2, Loader2, Hash, Package, X, Tag, Link2, Layers, RefreshCcw,
  ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { counterpartiesApi, productsApi } from '@/entities/api/client';
import { catMeta, statusDot, statusMeta, statusLabel, getAttrLabel, formatAttrValue } from '../lib/helpers';

// ─── Вкладка продуктов ────────────────────────────────────────────────────────
export function ProductsTab({
  counterpartyId,
  onCountChange,
}: {
  counterpartyId: string;
  onCountChange?: (n: number) => void;
}) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const [expandedId, setExpandedId] =
    useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [allProducts, setAllProducts] = useState<any[]>([]);
  const [loadingAll, setLoadingAll] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [selectedProduct, setSelectedProduct] =
    useState<any | null>(null);

  const [serialNumber, setSerialNumber] = useState('');
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [unlinkingProduct, setUnlinkingProduct] = useState<any | null>(null);
  const [unlinking, setUnlinking] = useState(false);

  const [editingSerialFor, setEditingSerialFor] = useState<string | null>(null);
  const [serialDraft, setSerialDraft] = useState('');
  const [savingSerial, setSavingSerial] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
const res =
  await counterpartiesApi.getProducts(
    counterpartyId,
    page,
    10,
  );

setProducts(
  res.items.map((it: any) => ({
    ...it.product,
    id: it.id,
    link_id: it.id,
    product_id: it.product_id,
    serial_number: it.serial_number,
    counterparty_id: it.counterparty_id,
  })),
);
setTotalPages(res.total_pages);
setTotalItems(res.total_items);
onCountChange?.(res.total_items);
    } catch {
      setError('Не удалось загрузить продукты');
    } finally {
      setLoading(false);
    }
  }, [counterpartyId, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!showForm) return;

    let cancelled = false;

    (async () => {
      setLoadingAll(true);

      try {
        const res = await collectPages((page, size) => productsApi.getProducts({
          page, size,
        }));

        if (!cancelled) {
          setAllProducts(res.items);
        }
      } catch {
        // noop
      } finally {
        if (!cancelled) {
          setLoadingAll(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [showForm]);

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
    if (!selectedProduct) return;
    setLinking(true);
    setLinkError(null);
    try {
      await counterpartiesApi.linkProduct(counterpartyId, {
        product_id: selectedProduct.id,
        serial_number: serialNumber.trim() || undefined,
      });
      setSelectedProduct(null);
      setFilterQuery('');
      setSerialNumber('');
      setShowForm(false);
      setPage(1);
      load();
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

  const handleUnlink = async (product: any) => {
    setUnlinking(true);

    try {
      await counterpartiesApi.unlinkProduct(
        counterpartyId,
        product.id,
      );

      setUnlinkingProduct(null);
      load();
    } catch (e) {
      console.error(e);
    } finally {
      setUnlinking(false);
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
    <div className="bg-[var(--hover-2)] rounded-2xl border border-[var(--border-color)] overflow-hidden">
      <div className="px-6 py-5 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--hover-1)]">
        <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2.5">
          <Layers className="w-5 h-5 text-[var(--text-primary)]/40" />

          Продукты

          {totalItems > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--hover-3)] text-sm text-[var(--text-primary)]/50">
              {totalItems}
            </span>
          )}
        </h2>

        <div className="flex items-center gap-2">
          <button
            onClick={load}
            className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 hover:text-[var(--text-primary)]/70 transition-colors"
          >
            <RefreshCcw size={16} />
          </button>

          <button
            onClick={() =>
              showForm
                ? closeForm()
                : setShowForm(true)
            }
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-base font-medium transition-all ${showForm
              ? 'bg-[var(--hover-2)] text-[var(--text-primary)]/70'
              : 'bg-[var(--accent)] text-white shadow-md'
              }`}
          >
            {showForm ? (
              <X size={16} />
            ) : (
              <Link2 size={16} />
            )}

            {showForm ? 'Отмена' : 'Привязать'}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="border-b border-[var(--border-color)] bg-[var(--hover-1)] p-6 space-y-5">
          {linkError && (
            <div className="p-3 bg-[var(--accent)]/30 border border-red-700/50 rounded-xl text-base text-[var(--accent-hover)] flex items-start gap-2">
              <X
                size={16}
                className="mt-0.5 flex-shrink-0"
              />
              {linkError}
            </div>
          )}

          <div>
            <label className="block text-base text-[var(--text-primary)]/60 mb-2">
              Выберите продукт{' '}
              <span className="text-[var(--accent)]">*</span>
            </label>

            {selectedProduct ? (
              <div className="flex items-center gap-3 p-4 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl">
                {(() => {
                  const c = catMeta(
                    selectedProduct.category,
                  );

                  const I = c?.icon || Package;

                  return (
                    <div
                      className={`w-11 h-11 rounded-xl ${c?.bg || 'bg-[var(--hover-2)]'
                        } flex items-center justify-center ${c?.color ||
                        'text-[var(--text-primary)]/40'
                        } flex-shrink-0`}
                    >
                      <I size={20} />
                    </div>
                  );
                })()}

                <div className="flex-1 min-w-0">
                 <p
  className="text-base font-medium text-[var(--text-primary)] line-clamp-2 break-words"
  title={selectedProduct.display_name || selectedProduct.name}
>
  {selectedProduct.display_name || selectedProduct.name}
                  </p>

                  <p className="text-sm text-[var(--text-primary)]/40">
                    {selectedProduct.vendor}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setSelectedProduct(null);
                    setFilterQuery('');
                  }}
                  className="p-1.5 rounded-lg text-[var(--text-primary)]/40 hover:text-[var(--accent)] transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="relative">
                  <Search
                    size={16}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/40 pointer-events-none"
                  />

                  <input
                    value={filterQuery}
                    onChange={e =>
                      setFilterQuery(e.target.value)
                    }
                    placeholder="Фильтр по названию..."
                    className="w-full pl-10 pr-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-base text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all"
                  />
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] divide-y divide-[var(--border-color)]">
                  {loadingAll ? (
                    <div className="flex justify-center py-10">
                      <Loader2
                        size={20}
                        className="text-[var(--text-primary)]/20 animate-spin"
                      />
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="py-10 text-center">
                      <Package
                        size={32}
                        className="mx-auto mb-2 text-[var(--text-primary)]/15"
                      />

                      <p className="text-base text-[var(--text-primary)]/40">
                        {filterQuery
                          ? 'Ничего не найдено'
                          : 'Нет продуктов'}
                      </p>
                    </div>
                  ) : (
                    filtered.map(p => {
                      const c = catMeta(p.category);
                      const I = c?.icon || Package;

                      return (
                        <button
                          key={p.id}
                          onClick={() => {
                            setSelectedProduct(p);
                            setFilterQuery('');
                          }}
                          className="w-full flex items-center gap-3 px-4 py-3.5 text-left hover:bg-[var(--hover-2)] transition-colors"
                        >
                          <div
                            className={`w-10 h-10 rounded-lg ${c?.bg ||
                              'bg-[var(--hover-2)]'
                              } flex items-center justify-center ${c?.color ||
                              'text-[var(--text-primary)]/40'
                              } flex-shrink-0`}
                          >
                            <I size={18} />
                          </div>

                          <div className="flex-1 min-w-0">
                            <p
  className="text-base text-[var(--text-primary)] line-clamp-2 break-words"
  title={p.display_name || p.name}
>
  {p.display_name || p.name}
                            </p>

                            <p className="text-sm text-[var(--text-primary)]/40">
                              {p.vendor}
                            </p>
                          </div>

                          <div
                            className={`w-2 h-2 rounded-full ${statusDot(
                              p.status,
                            )} flex-shrink-0`}
                          />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

                    {selectedProduct && (
            <>
              <div>
                <label className="block text-base text-[var(--text-primary)]/60 mb-2">
                  Серийный номер
                </label>
                <input
                  value={serialNumber}
                  onChange={e => setSerialNumber(e.target.value)}
                  placeholder="Например, SN-123456789"
                  className="w-full px-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-base text-[var(--text-primary)] placeholder-[var(--text-primary)]/40 focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all"
                />
                <p className="mt-2 text-sm text-[var(--text-primary)]/40">
                  Необязательно. Можно указать позже.
                </p>
              </div>

             <button
  onClick={handleLink}
  disabled={linking}
  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[var(--accent)] text-white text-base font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-md"
>
  {linking ? (
    <Loader2 size={18} className="animate-spin" />
  ) : (
    <Link2 size={18} />
  )}
  Привязать продукт
</button>
            </>
          )}
        </div>
      )}

      <div className="divide-y divide-[var(--border-color)]">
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
        ) : products.length === 0 ? (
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
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 border border-[var(--accent)]/15 text-[var(--accent)] text-base font-medium transition-colors"
              >
                <Link2 size={16} />
                Привязать
              </button>
            )}
          </div>
        ) : (
          products.map(product => {
            const cat = catMeta(product.category);
            const Icon = cat?.icon || Package;
            const sInfo = statusMeta(product.status);
            const isExpanded =
              expandedId === product.id;

            const attrs = Object.entries(
              product.attributes || {},
            ).filter(
              ([, v]) =>
                v !== null &&
                v !== '' &&
                !(
                  Array.isArray(v) &&
                  (v as any[]).length === 0
                ),
            );

            return (
              <div
                key={product.id}
                className={
                  isExpanded
                    ? 'bg-[var(--hover-1)]'
                    : ''
                }
              >
                <button
                  onClick={() =>
                    setExpandedId(
                      isExpanded
                        ? null
                        : product.id,
                    )
                  }
                  className="w-full flex items-center gap-4 px-6 py-4 text-left hover:bg-[var(--hover-1)] transition-colors group"
                >
                  <div
                    className={`w-11 h-11 rounded-xl ${cat?.bg ||
                      'bg-[var(--hover-2)]'
                      } flex items-center justify-center ${cat?.color ||
                      'text-[var(--text-primary)]/40'
                      } group-hover:scale-105 transition-transform flex-shrink-0`}
                  >
                    <Icon size={20} />
                  </div>

                                    <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                     <span
  className="text-base font-semibold text-[var(--text-primary)] line-clamp-2 break-words"
  title={product.display_name || product.name}
>
                        {product.display_name || product.name}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--text-primary)]/40">
                      {product.vendor}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${statusDot(product.status)}`} />
                      <span className={`text-sm hidden sm:block ${sInfo?.color || 'text-[var(--text-primary)]/40'}`}>
                        {statusLabel(product.status)}
                      </span>
                    </div>
                    {isExpanded ? (
  <ChevronUp size={18} className="text-[var(--text-primary)]/40" />
) : (
  <ChevronDown size={18} className="text-[var(--text-primary)]/20" />
)}
                  </div>

                 
                </button>

                {isExpanded && (
                  <div className="px-6 pb-6 pl-20 space-y-5 border-t border-[var(--border-color)]">
                    <div className="flex flex-wrap gap-2.5 pt-4">
                      <span className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--hover-2)] text-base text-[var(--text-primary)]/60 border border-[var(--border-color)]">
                        <Building2
                          size={16}
                          className="text-[var(--text-primary)]/40"
                        />
                        {product.vendor}
                      </span>

                      {product.version && (
                        <span className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--hover-2)] text-base text-[var(--text-primary)]/60 border border-[var(--border-color)] font-mono">
                          <Tag
                            size={16}
                            className="text-[var(--text-primary)]/40"
                          />
                          v{product.version}
                        </span>
                      )}
                    </div>

                    {product.description && (
                      <div>
                        <p className="text-xs uppercase tracking-widest text-[var(--text-primary)]/40 mb-2 font-semibold">
                          Описание
                        </p>

                        <p className="text-base text-[var(--text-primary)]/70 leading-relaxed whitespace-pre-wrap">
                          {product.description}
                        </p>
                      </div>
                    )}


                                        {/* Серийный номер */}
                    <div>
                      <p className="text-xs uppercase tracking-widest text-[var(--text-primary)]/40 mb-2 font-semibold">
                        Серийный номер
                      </p>

                      {editingSerialFor === product.id ? (
                        <div className="flex gap-2 flex-wrap">
                          <input
                            value={serialDraft}
                            onChange={e => setSerialDraft(e.target.value)}
                            placeholder="SN-..."
                            className="flex-1 min-w-[200px] px-3 py-2 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-lg text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]/30"
                          />
                          <button
                            type="button"
                            disabled={savingSerial}
                            onClick={async () => {
                              setSavingSerial(true);
                              try {
                                await counterpartiesApi.updateProductLink(
                                  counterpartyId,
                                  product.id,
                                  { serial_number: serialDraft.trim() || null },
                                );
                                setEditingSerialFor(null);
                                load();
                              } catch (e) {
                                console.error(e);
                              } finally {
                                setSavingSerial(false);
                              }
                            }}
                            className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-sm font-medium disabled:opacity-50"
                          >
                            {savingSerial ? <Loader2 size={14} className="animate-spin" /> : 'Сохранить'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSerialFor(null)}
                            className="px-4 py-2 rounded-lg bg-[var(--hover-2)] text-[var(--text-primary)]/70 text-sm font-medium"
                          >
                            Отмена
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--hover-2)] text-base text-[var(--text-primary)]/80 border border-[var(--border-color)] font-mono">
                            <Hash size={16} className="text-[var(--text-primary)]/40" />
                            {product.serial_number || '—'}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSerialFor(product.id);
                              setSerialDraft(product.serial_number ?? '');
                            }}
                            className="px-3 py-2 rounded-lg bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/60 text-sm font-medium"
                          >
                            {product.serial_number ? 'Изменить' : 'Указать'}
                          </button>
                        </div>
                      )}
                    </div>

                    {attrs.length > 0 && (
                      <div>
                        <p className="text-xs uppercase tracking-widest text-[var(--text-primary)]/40 mb-3 font-semibold">
                          Характеристики
                        </p>

                        <div className="rounded-xl border border-[var(--border-color)] divide-y divide-white/[0.06] bg-[var(--hover-1)]">
                          {attrs.map(
                            ([key, value]) => (
                              <div
                                key={key}
                                className="flex items-start gap-4 px-5 py-3.5"
                              >
                                <span className="text-base text-[var(--text-primary)]/40 w-[140px] flex-shrink-0">
                                  {getAttrLabel(key)}
                                </span>

                                <span className="text-base text-[var(--text-primary)]/80 break-words min-w-0">
                                  {formatAttrValue(
                                    value,
                                  )}
                                </span>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    )}

                    {unlinkingProduct?.id ===
                      product.id ? (
                      <div className="px-4 py-3 rounded-xl bg-[var(--accent)]/5 border border-[var(--accent)]/20">
                        <p className="text-sm text-[var(--text-primary)] mb-3">
                          Отвязать{' '}
                          <span className="font-semibold">
                            {product.display_name ||
                              product.name}
                          </span>
                          ?
                        </p>

                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              setUnlinkingProduct(
                                null,
                              )
                            }
                            className="flex-1 px-3 py-2 rounded-lg bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 text-sm font-medium transition-colors"
                          >
                            Отмена
                          </button>

                          <button
                            onClick={() =>
                              handleUnlink(product)
                            }
                            disabled={unlinking}
                            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 border border-[var(--accent)]/30 text-[var(--accent)] text-sm font-medium transition-colors disabled:opacity-50"
                          >
                            {unlinking ? (
                              <Loader2
                                size={14}
                                className="animate-spin"
                              />
                            ) : (
                              <Trash2
                                size={14}
                              />
                            )}

                            Отвязать
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() =>
                          setUnlinkingProduct(
                            product,
                          )
                        }
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)]/10 hover:bg-[var(--accent)]/20 border border-[var(--accent)]/20 text-[var(--accent)] text-sm font-medium transition-colors"
                      >
                        <Trash2 size={16} />
                        Отвязать
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between px-6 py-4 border-t border-[var(--border-color)]">
          <span className="text-base text-[var(--text-primary)]/40">
            Стр. {page} из {totalPages}
          </span>

          <div className="flex gap-1.5">
            <button
              onClick={() =>
                setPage(p => Math.max(1, p - 1))
              }
              disabled={page <= 1}
              className="p-2 rounded-lg hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 disabled:opacity-20"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              onClick={() =>
                setPage(p =>
                  Math.min(totalPages, p + 1),
                )
              }
              disabled={page >= totalPages}
              className="p-2 rounded-lg hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 disabled:opacity-20"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
