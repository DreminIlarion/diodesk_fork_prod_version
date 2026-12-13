import { Phone, Mail, MessageSquare, Loader2, CheckCircle2, UserPlus, Globe } from 'lucide-react';
import type { useContactsTabModel } from '../model/useContactsTabModel';
import { inputCls, inputWithIconCls } from '../model/config';
import { PhoneInput } from './PhoneInput';

export function ContactsList({ model }: { model: ReturnType<typeof useContactsTabModel> }) {
  const {
    editingPerson, form, set, resetForm, saving, handleSave
  } = model;

  return (
    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--hover-1)] p-5 sm:p-6 mb-6">
      <div className="flex items-center gap-2.5 mb-6">
        <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center shrink-0">
          <UserPlus size={17} className="text-[var(--accent)]" />
        </div>

        <div>
          <h3 className="text-base font-semibold text-[var(--text-primary)]">
            {editingPerson
              ? 'Редактирование контактного лица'
              : 'Новое контактное лицо'}
          </h3>

          <p className="text-xs text-[var(--text-primary)]/35 mt-0.5">
            {editingPerson
              ? 'Измените данные сотрудника'
              : 'Укажите данные сотрудника'}
          </p>
        </div>
      </div>

      <div className="space-y-5">
        {/* ФИО */}
        <div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
                Фамилия
              </label>

              <input
                value={form.last_name}
                onChange={(e) => set('last_name')(e.target.value)}
                placeholder="Иванов"
                autoComplete="family-name"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
                Имя
              </label>

              <input
                value={form.first_name}
                onChange={(e) => set('first_name')(e.target.value)}
                placeholder="Иван"
                autoComplete="given-name"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
                Отчество
              </label>

              <input
                value={form.middle_name}
                onChange={(e) => set('middle_name')(e.target.value)}
                placeholder="Иванович"
                className={inputCls}
              />
            </div>
          </div>
        </div>

        {/* Должность */}
        <div>
          <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
            Должность
          </label>

          <input
            value={form.position}
            onChange={(e) => set('position')(e.target.value)}
            placeholder="Главный бухгалтер"
            autoComplete="organization-title"
            className={inputCls}
          />
        </div>

        {/* Телефон + добавочный */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_170px] gap-3">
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
              Добавочный
            </label>

            <input
              value={form.extension}
              onChange={(e) =>
                set('extension')(e.target.value.replace(/\D/g, ''))
              }
              placeholder="1234"
              inputMode="numeric"
              className={inputCls}
            />
          </div>
        </div>

        {/* Email */}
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
              onChange={(e) => set('email')(e.target.value)}
              placeholder="contact@company.ru"
              autoComplete="email"
              className={inputWithIconCls}
            />
          </div>
        </div>

        {/* Мессенджеры */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
              Telegram
            </label>

            <div className="relative">
              <MessageSquare
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/25 pointer-events-none"
              />

              <input
                value={form.telegram}
                onChange={(e) => set('telegram')(e.target.value)}
                placeholder="username"
                className={inputWithIconCls}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-[var(--text-primary)]/50 mb-1.5">
              ВКонтакте
            </label>

            <div className="relative">
              <Globe
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-primary)]/25 pointer-events-none"
              />

              <input
                value={form.vk}
                onChange={(e) => set('vk')(e.target.value)}
                placeholder="id или username"
                className={inputWithIconCls}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Form actions */}
      <div className="flex items-center justify-end gap-3 mt-6 pt-5 border-t border-[var(--border-color)]">
        <button
          type="button"
          onClick={resetForm}
          disabled={saving}
          className="
            px-5 py-2.5
            rounded-xl
            bg-[var(--hover-2)]
            hover:bg-[var(--hover-3)]
            text-[var(--text-primary)]/70
            text-sm font-medium
            transition-colors
            disabled:opacity-50
          "
        >
          Отмена
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={
            saving ||
            (!form.last_name.trim() &&
              !form.first_name.trim() &&
              !form.middle_name.trim())
          }
          className="
            min-w-[135px]
            flex items-center justify-center gap-2
            px-5 py-2.5
            rounded-xl
            bg-[var(--accent)]
            hover:bg-[var(--accent)]/90
            text-white
            text-sm font-medium
            transition-colors
            disabled:opacity-40
            disabled:cursor-not-allowed
            shadow-md
          "
        >
          {saving ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <CheckCircle2 size={16} />
          )}

          {saving
            ? 'Сохранение...'
            : editingPerson
              ? 'Сохранить изменения'
              : 'Сохранить'}
        </button>
      </div>
    </div>
  );
}
