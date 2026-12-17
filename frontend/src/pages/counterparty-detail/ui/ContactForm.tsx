import { ContactLink } from '@/shared/ui/CopyValue';
import { Phone, Mail, Trash2, MessageSquare, Loader2, ExternalLink, UserCheck, Globe,
  AlertTriangle, AlertCircle, Pencil } from 'lucide-react';
import type { useContactsTabModel } from '../model/useContactsTabModel';
import { Avatar } from './Avatar';

export function ContactForm({ model }: { model: ReturnType<typeof useContactsTabModel> }) {
  const {
    persons, confirmDelete, customers, startEdit, deleting, saving, setConfirmDelete,
    handleDelete
  } = model;

  return (
    <div className="space-y-3">
      {persons.map((person, i) => {
        const telegram =
          person.messengers?.telegram?.replace('@', '');

        const isConfirmingDelete = confirmDelete === person;

        return (
          <div
            key={person.id || `${person.full_name || person.email || person.phone || 'Контакт без имени'}-${i}`}
            className="
              rounded-2xl
              border border-[var(--border-color)]
              bg-[var(--hover-1)]
              overflow-hidden
            "
          >
            {/* Person header */}
            <div className="flex items-start justify-between gap-4 px-5 py-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <Avatar name={person.full_name} size="md" />

                <div className="min-w-0 pt-0.5">
                  <p className="text-base font-semibold text-[var(--text-primary)] break-words">
                    {person.full_name}
                  </p>

                  {person.user_id &&
                    (() => {
                      const linkedUser = customers.find(
                        (user) => user.id === person.user_id,
                      );
                      const linkedUserName =
                        linkedUser?.full_name || linkedUser?.email;

                      return (
                        <span
                          title={
                            linkedUserName
                              ? `Связанный пользователь: ${linkedUserName}`
                              : 'Пользователь привязан'
                          }
                          className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[var(--accent)]/20 bg-[var(--accent)]/10 px-2.5 py-1 text-xs font-medium text-[var(--accent)]"
                        >
                          <UserCheck
                            size={13}
                            className="flex-shrink-0"
                          />
                          <span className="min-w-0 whitespace-normal break-words">
                            {linkedUserName
                              ? `Пользователь: ${linkedUserName}`
                              : 'Пользователь привязан'}
                          </span>
                        </span>
                      );
                    })()}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(person)}
                  disabled={!person.id || deleting || saving}
                  className="
                    p-2
                    rounded-xl
                    text-[var(--text-primary)]/30
                    hover:text-[var(--accent)]
                    hover:bg-[var(--accent)]/10
                    transition-colors
                    disabled:opacity-40
                  "
                  title="Редактировать"
                  aria-label="Редактировать контактное лицо"
                >
                  <Pencil size={16} />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setConfirmDelete(isConfirmingDelete ? null : person)
                  }
                  disabled={deleting || saving}
                  className="
                    p-2
                    rounded-xl
                    text-[var(--text-primary)]/30
                    hover:text-[var(--accent)]
                    hover:bg-[var(--accent)]/10
                    transition-colors
                    disabled:opacity-40
                  "
                  title="Удалить"
                  aria-label="Удалить контактное лицо"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {/* Delete confirmation */}
            {isConfirmingDelete && (
              <div className="mx-4 mb-4 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent)]/5 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    size={18}
                    className="text-[var(--accent)] mt-0.5 shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Удалить контактное лицо?
                    </p>

                    <p className="text-xs text-[var(--text-primary)]/45 mt-1">
                      {person.full_name} будет удалён из списка
                      контактов.
                    </p>

                    <div className="flex items-center gap-2 mt-3">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(null)}
                        disabled={deleting}
                        className="
                          px-3 py-2
                          rounded-lg
                          bg-[var(--hover-2)]
                          hover:bg-[var(--hover-3)]
                          text-xs font-medium
                          text-[var(--text-primary)]/65
                          disabled:opacity-50
                        "
                      >
                        Отмена
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(person)}
                        disabled={deleting}
                        className="
                          inline-flex items-center gap-1.5
                          px-3 py-2
                          rounded-lg
                          bg-[var(--accent)]/15
                          hover:bg-[var(--accent)]/25
                          text-xs font-medium
                          text-[var(--accent)]
                          disabled:opacity-50
                        "
                      >
                        {deleting ? (
                          <Loader2
                            size={13}
                            className="animate-spin"
                          />
                        ) : (
                          <Trash2 size={13} />
                        )}
                        Удалить
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Contact details */}
            <div className="border-t border-[var(--border-color)] px-5 py-2">
              {/* Position */}
              {person.position && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 min-h-[48px] py-2">
                  <div className="flex items-center gap-2 sm:w-32 shrink-0">
                    <UserCheck
                      size={15}
                      className="text-[var(--text-primary)]/35"
                    />

                    <span className="text-sm text-[var(--text-primary)]/40">
                      Должность
                    </span>
                  </div>

                  <div className="sm:pl-0 pl-[23px] min-w-0">
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {person.position}
                    </span>
                  </div>
                </div>
              )}

              {/* Phone */}
              {person.phone && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 min-h-[48px] py-2">
                  <div className="flex items-center gap-2 sm:w-32 shrink-0">
                    <Phone
                      size={15}
                      className="text-[var(--text-primary)]/35"
                    />

                    <span className="text-sm text-[var(--text-primary)]/40">
                      Телефон
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap sm:pl-0 pl-[23px] min-w-0">
                    <ContactLink
                      href={`tel:${person.phone}`}
                      className="
                        text-sm font-medium
                        text-[var(--text-primary)]
                        hover:text-[var(--accent)]
                        transition-colors
                      "
                    >
                      {person.phone}
                    </ContactLink>

                    {person.extension && (
                      <span
                        className="
                          inline-flex items-center
                          px-2 py-0.5
                          rounded-md
                          border border-[var(--border-color)]
                          bg-[var(--hover-3)]
                          text-xs font-semibold
                          text-[var(--text-primary)]/85
                        "
                      >
                        доб. {person.extension}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Email */}
              {person.email && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 min-h-[48px] py-2">
                  <div className="flex items-center gap-2 sm:w-32 shrink-0">
                    <Mail
                      size={15}
                      className="text-[var(--text-primary)]/35"
                    />

                    <span className="text-sm text-[var(--text-primary)]/40">
                      Email
                    </span>
                  </div>

                  <div className="sm:pl-0 pl-[23px] min-w-0">
                    <ContactLink
                      href={`mailto:${person.email}`}
                      className="
                        text-sm font-medium
                        text-[var(--text-primary)]
                        hover:text-[var(--accent)]
                        transition-colors
                        break-all
                      "
                    >
                      {person.email}
                    </ContactLink>
                  </div>
                </div>
              )}

              {/* Telegram */}
              {telegram && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 min-h-[48px] py-2">
                  <div className="flex items-center gap-2 sm:w-32 shrink-0">
                    <MessageSquare
                      size={15}
                      className="text-[var(--text-primary)]/35"
                    />

                    <span className="text-sm text-[var(--text-primary)]/40">
                      Telegram
                    </span>
                  </div>

                  <div className="sm:pl-0 pl-[23px] min-w-0">
                    <a
                      href={`https://t.me/${telegram}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="
                        inline-flex items-center gap-1.5
                        text-sm font-medium
                        text-[var(--text-primary)]
                        hover:text-[var(--accent)]
                        transition-colors
                      "
                    >
                      @{telegram}

                      <ExternalLink
                        size={12}
                        className="text-[var(--text-primary)]/30"
                      />
                    </a>
                  </div>
                </div>
              )}

              {/* VK */}
              {person.messengers?.vk && (
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-4 min-h-[48px] py-2">
                  <div className="flex items-center gap-2 sm:w-32 shrink-0">
                    <Globe
                      size={15}
                      className="text-[var(--text-primary)]/35"
                    />

                    <span className="text-sm text-[var(--text-primary)]/40">
                      ВКонтакте
                    </span>
                  </div>

                  <div className="sm:pl-0 pl-[23px] min-w-0">
                    <a
                      href={`https://vk.com/${person.messengers.vk}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="
                        inline-flex items-center gap-1.5
                        text-sm font-medium
                        text-[var(--text-primary)]
                        hover:text-[var(--accent)]
                        transition-colors
                        break-all
                      "
                    >
                      {person.messengers.vk}

                      <ExternalLink
                        size={12}
                        className="text-[var(--text-primary)]/30"
                      />
                    </a>
                  </div>
                </div>
              )}

              {/* Если вообще нет способов связи */}
              {!person.phone &&
                !person.email &&
                !telegram &&
                !person.messengers?.vk && (
                  <div className="flex items-center gap-2 py-4 text-sm text-[var(--text-primary)]/30">
                    <AlertCircle size={15} />
                    Контактные данные не указаны
                  </div>
                )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
