import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Phone, Mail, Plus, Loader2, MapPinned, X, RefreshCcw, AlertTriangle,
  ChevronRight, GitBranch } from 'lucide-react';
import { counterpartiesApi } from '@/entities/api/client';
import type { Counterparty } from '@/entities/types';
import { phoneToApi } from '../lib/helpers';
import { inputCls, inputWithIconCls } from '../model/config';
import { PhoneInput } from './PhoneInput';

// ─── Вкладка подразделений ───────────────────────────────────────────────────
export function BranchesTab({
  counterpartyId,
  counterpartyName,
}: {
  counterpartyId: string;
  counterpartyName: string;
}) {
  const navigate = useNavigate();

  const [branches, setBranches] = useState<Counterparty[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: '',
    legal_name: '',
    kpp: '',
    okpo: '',
    phone: '',
    email: '',
    address: '',
  });

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [rateValidationAttempted, setRateValidationAttempted] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res =
        await counterpartiesApi.getBranches(counterpartyId);

      setBranches(res);
    } catch {
      setError('Не удалось загрузить подразделения');
    } finally {
      setLoading(false);
    }
  }, [counterpartyId]);

  useEffect(() => {
    load();
  }, [load]);

  const set = (f: string) => (v: string) =>
    setForm(p => ({
      ...p,
      [f]: v,
    }));

  const resetForm = () => {
    setForm({
      name: '',
      legal_name: '',
      kpp: '',
      okpo: '',
      phone: '',
      email: '',
      address: '',
    });

    setShowForm(false);
    setFormError(null);
  };

  const handleCreate = async () => {
    if (!form.name.trim()) return;

    setSaving(true);
    setFormError(null);

    try {
      const payload: any = {
        name: form.name.trim(),
      };

      if (form.legal_name.trim()) {
        payload.legal_name = form.legal_name.trim();
      }

      if (form.kpp.trim()) {
        payload.kpp = form.kpp.trim();
      }

      if (form.okpo.trim()) {
        payload.okpo = form.okpo.trim();
      }

      if (form.phone.trim()) {
        payload.phone = phoneToApi(form.phone);
      }

      if (form.email.trim()) {
        payload.email = form.email.trim();
      }

      if (form.address.trim()) {
        payload.address = form.address.trim();
      }

      await counterpartiesApi.createBranch(
        counterpartyId,
        payload,
      );

      resetForm();
      load();
    } catch (e: any) {
      setFormError(
        typeof e?.response?.data?.detail === 'string'
          ? e.response.data.detail
          : 'Не удалось создать подразделение',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[var(--hover-2)] rounded-2xl border border-[var(--border-color)] overflow-hidden">
      <div className="px-6 py-5 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-between">
        <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2.5">
          <GitBranch
            size={18}
            className="text-[var(--text-primary)]/40"
          />

          Подразделения

          {branches.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-[var(--hover-3)] text-sm text-[var(--text-primary)]/50">
              {branches.length}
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
                ? resetForm()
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
              <Plus size={16} />
            )}

            {showForm ? 'Отмена' : 'Добавить'}
          </button>
        </div>
      </div>

      {showForm && (
        <div className="border-b border-[var(--border-color)] bg-[var(--hover-1)] p-6 space-y-4">
          <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <GitBranch
              size={16}
              className="text-[var(--accent)]"
            />
            Новое подразделение
          </h3>

          <p className="text-sm text-[var(--text-primary)]/40 -mt-2">
            К: {counterpartyName}
          </p>

          {formError && (
            <div className="p-3 bg-[var(--accent)]/10 border border-[var(--accent)]/30 rounded-xl text-sm text-[var(--accent)] flex items-center gap-2">
              <AlertTriangle
                size={15}
                className="flex-shrink-0"
              />
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
              Название{' '}
              <span className="text-[var(--accent)]">*</span>
            </label>

            <input
              value={form.name}
              onChange={e =>
                set('name')(e.target.value)
              }
              placeholder="Подразделение в г. Казань"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
              Полное наименование
            </label>

            <input
              value={form.legal_name}
              onChange={e =>
                set('legal_name')(e.target.value)
              }
              placeholder="ООО «Название»"
              className={inputCls}
            />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
                КПП
              </label>

              <input
                value={form.kpp}
                onChange={e =>
                  set('kpp')(
                    e.target.value
                      .replace(/\D/g, '')
                      .slice(0, 9),
                  )
                }
                placeholder="770101001"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
                ОКПО
              </label>

              <input
                value={form.okpo}
                onChange={e =>
                  set('okpo')(
                    e.target.value
                      .replace(/\D/g, '')
                      .slice(0, 10),
                  )
                }
                placeholder="12345678"
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
                Телефон
              </label>

              <div className="relative">
                <Phone
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/25 pointer-events-none"
                />

                <PhoneInput
                  value={form.phone}
                  onChange={set('phone')}
                  className={inputWithIconCls}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
                Email
              </label>

              <div className="relative">
                <Mail
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/25 pointer-events-none"
                />

                <input
                  type="email"
                  value={form.email}
                  onChange={e =>
                    set('email')(e.target.value)
                  }
                  placeholder="branch@company.ru"
                  className={inputWithIconCls}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
              Адрес
            </label>

            <div className="relative">
              <MapPinned
                size={16}
                className="absolute left-3.5 top-3.5 text-[var(--text-primary)]/25 pointer-events-none"
              />

              <textarea
                value={form.address}
                onChange={e =>
                  set('address')(e.target.value)
                }
                placeholder="г. Казань, ул. Примерная, д. 1"
                rows={2}
                className="w-full pl-10 pr-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-base placeholder-white/25 resize-none focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              onClick={resetForm}
              disabled={saving}
              className="flex-1 px-4 py-3 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 text-base font-medium transition-colors disabled:opacity-50"
            >
              Отмена
            </button>

            <button
              onClick={handleCreate}
              disabled={
                saving || !form.name.trim()
              }
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[var(--accent)] text-white text-base font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
            >
              {saving ? (
                <Loader2
                  size={16}
                  className="animate-spin"
                />
              ) : (
                <GitBranch size={16} />
              )}

              {saving ? 'Создание...' : 'Создать'}
            </button>
          </div>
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
        ) : branches.length === 0 && !showForm ? (
          <div className="flex flex-col items-center py-20 text-center px-6">
            <GitBranch
              size={36}
              className="text-[var(--text-primary)]/15 mb-4"
            />

            <p className="text-[var(--text-primary)]/60 text-base font-semibold mb-1">
              Нет подразделений
            </p>

            <p className="text-[var(--text-primary)]/40 text-sm mb-5">
              Добавьте обособленное подразделение
            </p>

            <button
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)]/20 hover:bg-[var(--accent)]/30 border border-[var(--accent)]/15 text-[var(--accent)] text-base font-medium transition-colors"
            >
              <Plus size={16} />
              Добавить подразделение
            </button>
          </div>
        ) : (
          branches.map(branch => (
            <button
              key={branch.id}
              onClick={() =>
                navigate(
                  `/counterparties/${branch.id}`,
                )
              }
              className="w-full flex items-center gap-4 px-6 py-5 text-left hover:bg-[var(--hover-1)] transition-colors group"
            >
              <div className="w-11 h-11 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center text-[var(--accent)] flex-shrink-0 group-hover:scale-105 transition-transform">
                <Building2 size={20} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-base font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                    {branch.name}
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded-md text-xs font-medium flex-shrink-0 ${branch.is_active
                      ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                      : 'bg-[var(--hover-2)] text-[var(--text-primary)]/40 border border-[var(--border-color)]'
                      }`}
                  >
                    {branch.is_active
                      ? 'Активен'
                      : 'Неактивен'}
                  </span>
                </div>

                <p className="text-sm text-[var(--text-primary)]/40 truncate">
                  {branch.legal_name || '—'}
                </p>

                <div className="flex items-center gap-4 mt-1.5 text-xs text-[var(--text-primary)]/40">
                  {branch.inn && (
                    <span className="font-mono">
                      ИНН {branch.inn}
                    </span>
                  )}

                  {branch.kpp && (
                    <span className="font-mono">
                      КПП {branch.kpp}
                    </span>
                  )}

                  {branch.address && (
                    <span className="flex items-center gap-1 truncate max-w-[200px]">
                      <MapPinned size={11} />
                      {branch.address}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 flex-shrink-0">
                {branch.phone && (
                  <span className="hidden sm:flex items-center gap-1.5 text-sm text-[var(--text-primary)]/40">
                    <Phone size={13} />
                    {branch.phone}
                  </span>
                )}

                <ChevronRight
                  size={18}
                  className="text-[var(--text-primary)]/20 group-hover:text-[var(--accent)] transition-colors"
                />
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
