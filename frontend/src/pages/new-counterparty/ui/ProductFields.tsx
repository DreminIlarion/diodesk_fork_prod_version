import { Plus, X, Loader2, Search } from 'lucide-react';
import type { useNewCounterpartyModel } from '../model/useNewCounterpartyModel';
import { inputCls } from '../lib/helpers';

export function ProductFields({ model }: { model: ReturnType<typeof useNewCounterpartyModel> }) {
  const {
    productFilter, setProductFilter,
    loadingProducts, filteredProducts, setLinkedProducts,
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

      <p className="work-muted">Выберите продукты и укажите серийный номер каждого экземпляра.</p>
      <div className="max-h-60 overflow-y-auto rounded-xl border border-[var(--border-color)]">
        {loadingProducts ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : (
          filteredProducts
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
                        serial_number: '',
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


                  </div>
                  <label className="work-label">Серийный номер *
                    <input className="work-input" value={linked.serial_number}
                      onChange={e=>setLinkedProducts(prev=>prev.map((p,i)=>i===index?{...p,serial_number:e.target.value}:p))}/>
                  </label>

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
