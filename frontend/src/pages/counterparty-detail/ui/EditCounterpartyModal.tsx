import '@/shared/ui/recordEditor.css';
import { singleLine } from '@/shared/lib/displayText';
import { useMutation } from '@tanstack/react-query';
import { ActionButton } from '@/shared/ui/ActionButton';
import { useState, useEffect } from 'react';
import { Phone, Mail, Edit, Loader2, CheckCircle2, MapPinned, X, AlertTriangle } from 'lucide-react';
import { counterpartiesApi } from '@/entities/api/client';
import type { Counterparty } from '@/entities/types';
import { formatPhone, phoneToApi } from '../lib/helpers';
import { inputCls, inputWithIconCls } from '../model/config';
import { PhoneInput } from './PhoneInput';

// ─── Модалка редактирования контрагента ──────────────────────────────────────
export function EditCounterpartyModal({
  counterparty,
  onSave,
  onClose,
}: {
  counterparty: Counterparty;
  onSave: (data: Counterparty) => void;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    name: counterparty.name || '',
    legal_name: counterparty.legal_name || '',
    okpo: counterparty.okpo || '',
    phone: counterparty.phone
      ? formatPhone(counterparty.phone.replace(/\D/g, ''))
      : '',
    email: counterparty.email || '',
    address: counterparty.address || '',
  });

  const update = useMutation({
    mutationKey: ['counterparties', 'edit', counterparty.id],
    mutationFn: (changes: Parameters<typeof counterpartiesApi.update>[1]) => counterpartiesApi.update(counterparty.id, changes),
  });
  const saving = update.isPending;
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) {
        onClose();
      }
    };

    document.addEventListener('keydown', h);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', h);
      document.body.style.overflow = '';
    };
  }, [onClose, saving]);

  const set = (f: string) => (v: string) =>
    setForm(p => ({
      ...p,
      [f]: v,
    }));

  const handleSave = async () => {
    if (!form.name.trim()) {
      return;
    }

    if (saving) return;
    setError(null);

    try {
      const payload: Parameters<typeof counterpartiesApi.update>[1] = {
        name: form.name.trim(),
      };

      if (form.legal_name.trim()) {
        payload.legal_name = form.legal_name.trim();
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

      const updated = await update.mutateAsync(payload);

      onSave(updated);
      onClose();
    } catch (e: any) {
      setError(
        typeof e?.response?.data?.detail === 'string'
          ? e.response.data.detail
          : 'Не удалось сохранить контрагента',
      );
    }
  };

  if (saving) return <div role="status" className="fixed bottom-6 right-6 z-[60] rounded-xl bg-[var(--bg-card)] p-4 shadow-lg">Сохраняем изменения…</div>;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !saving && onClose()}
      />

      <div
        role="dialog" aria-modal="true" aria-label="Редактирование контрагента" className="record-editor re-company relative w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden"
        style={{ boxShadow: 'var(--shadow-lg)' }}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[var(--border-color)]">
          <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2.5">
            <Edit
              size={18}
              className="text-[var(--accent)]"
            />
            Редактировать контрагента
          </h2>

          <button
            onClick={() => !saving && onClose()}
            className="p-2 rounded-xl hover:bg-[var(--hover-2)] text-[var(--text-primary)]/40 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="re-body">
          {error && (
            <div className="p-3 bg-[var(--accent)]/10 border border-[var(--accent)]/30 rounded-xl text-sm text-[var(--accent)] flex items-center gap-2">
              <AlertTriangle
                size={15}
                className="flex-shrink-0"
              />
              {error}
            </div>
          )}

          <section><h3>Реквизиты</h3>
          <div>
            <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
              Название{' '}
              <span className="text-[var(--accent)]">*</span>
            </label>

            <input
              value={form.name}
              onChange={e => set('name')(singleLine(e.target.value))}
              placeholder="Название"
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
              Полное наименование
            </label>

            <input
              value={form.legal_name}
              onChange={e => set('legal_name')(singleLine(e.target.value))}
              placeholder="ООО «Название»"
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

          </section><section><h3>Контакты</h3><div className="grid gap-4">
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
                  onChange={e => set('email')(e.target.value)}
                  placeholder="email@company.ru"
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
                onChange={e => set('address')(singleLine(e.target.value))}
                placeholder="г. Москва, ..."
                rows={2}
                className="w-full pl-10 pr-4 py-3 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl text-[var(--text-primary)] text-base placeholder-white/25 resize-none focus:outline-none focus:border-[var(--accent)]/30 focus:ring-2 focus:ring-[var(--accent-ring)] transition-all"
              />
            </div>
          </div>
          </section>
        </div>

        <div className="flex gap-3 px-6 py-5 border-t border-[var(--border-color)]">
          <button
            onClick={() => !saving && onClose()}
            disabled={saving}
            className="flex-1 px-4 py-3 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)] text-[var(--text-primary)]/70 text-base font-medium transition-colors disabled:opacity-50"
          >
            Отмена
          </button>

          <ActionButton variant="save"
            onClick={handleSave}
            disabled={saving || !form.name.trim()} className="flex-1"
          >
            {saving ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : (
              <CheckCircle2 size={16} />
            )}

            {saving ? 'Сохранение...' : 'Сохранить'}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
