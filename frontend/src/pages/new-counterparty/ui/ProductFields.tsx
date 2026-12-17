import { Plus, X, Loader2, Search } from 'lucide-react';
import type { useNewCounterpartyModel } from '../model/useNewCounterpartyModel';
import { inputCls, envLabel } from '../lib/helpers';
import { ENVIRONMENTS } from '../model/config';

export function ProductFields({ model }: { model: ReturnType<typeof useNewCounterpartyModel> }) {
  const {
    productFilter, setProductFilter, setProductEnv, productEnv, productIsPrimary,
    setProductIsPrimary, loadingProducts, filteredProducts, setLinkedProducts,
    linkedProducts
  } = model;

  return (
    <div className="p-6 border-t border-[var(--border-color)] space-y-5">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-primary)]/30" />

        <input
          value={productFilter}
          onChange={(event) =>
            setProductFilter(
              event.target.value,
            )
          }
          placeholder="Найти продукт..."
          className={`${inputCls()} pl-11`}
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-medium text-[var(--text-primary)]/40">
          Среда
        </p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {ENVIRONMENTS.map(
            (environment) => (
              <button
                key={
                  environment.value
                }
                type="button"
                onClick={() =>
                  setProductEnv(
                    environment.value,
                  )
                }
                className={`px-3 py-2.5 rounded-xl border text-sm ${productEnv ===
                    environment.value
                    ? 'border-[var(--accent)]/40 bg-[var(--accent)]/10 text-[var(--text-primary)]'
                    : 'border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-primary)]/45'
                  }`}
              >
                {
                  environment.label
                }
              </button>
            ),
          )}
        </div>
      </div>

      <label className="flex items-center gap-2.5 text-sm text-[var(--text-primary)]/60">
        <input
          type="checkbox"
          checked={
            productIsPrimary
          }
          onChange={(event) =>
            setProductIsPrimary(
              event.target
                .checked,
            )
          }
        />

        Основной продукт
      </label>

      <div className="max-h-60 overflow-y-auto rounded-xl border border-[var(--border-color)]">
        {loadingProducts ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : (
          filteredProducts
            .slice(0, 30)
            .map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() =>
                  setLinkedProducts(
                    (prev) => [
                      ...prev,
                      {
                        product,
                        environment:
                          productEnv,
                        is_primary:
                          productIsPrimary,
                      },
                    ],
                  )
                }
                className="w-full flex items-center gap-3 px-4 py-3 border-b last:border-0 border-[var(--border-color)] hover:bg-[var(--hover-2)] text-left"
              >
                <div className="flex-1">
                  <p className="text-sm text-[var(--text-primary)]">
                    {product.display_name ||
                      product.name}
                  </p>

                  <p className="text-xs text-[var(--text-primary)]/35">
                    {
                      product.vendor
                    }
                  </p>
                </div>

                <Plus className="w-4 h-4 text-[var(--text-primary)]/30" />
              </button>
            ))
        )}
      </div>

      {linkedProducts.length >
        0 && (
          <div className="space-y-2">
            {linkedProducts.map(
              (linked, index) => (
                <div
                  key={
                    linked.product.id
                  }
                  className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)]"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                      {linked.product
                        .display_name ||
                        linked.product
                          .name}
                    </p>

                    <p className="mt-0.5 text-xs text-[var(--text-primary)]/35">
                      {envLabel(
                        linked.environment,
                      )}
                      {linked.is_primary
                        ? ' · Основной'
                        : ''}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setLinkedProducts(
                        (prev) =>
                          prev.filter(
                            (_, i) =>
                              i !==
                              index,
                          ),
                      )
                    }
                    className="p-1.5 text-[var(--text-primary)]/30 hover:text-[var(--accent)]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ),
            )}
          </div>
        )}
    </div>
  );
}
