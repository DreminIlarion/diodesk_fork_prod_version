import { singleLine } from '@/shared/lib/displayText';
import { Trash2 } from 'lucide-react';
import type { useNewCounterpartyModel } from '../model/useNewCounterpartyModel';
import { labelCls } from '../model/config';
import { inputCls, emptyContactPerson } from '../lib/helpers';
import { ContactPhoneInput } from './ContactPhoneInput';
import { EmailInput } from './EmailInput';

export function ContactFields({ model }: { model: ReturnType<typeof useNewCounterpartyModel> }) {
  const {
    contactPersons, setContactPersons, updateContact
  } = model;

  return (
    <div className="p-6 border-b border-[var(--border-color)] space-y-4">
      <p className="work-muted">Для каждого контакта укажите имя или способ связи.</p>
      {contactPersons.map(
        (contact, index) => (
          <div
            key={index}
            className="p-5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] space-y-5"
          >
            <div className="flex justify-between">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Контакт {index + 1}
              </p>

              <button
                type="button"
                onClick={() =>
                  setContactPersons(
                    (prev) =>
                      prev.filter(
                        (_, i) =>
                          i !== index,
                      ),
                  )
                }
                className="p-1.5 text-[var(--text-primary)]/30 hover:text-[var(--accent)]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                [
                  'Фамилия',
                  'last_name',
                ],
                [
                  'Имя',
                  'first_name',
                ],
                [
                  'Отчество',
                  'middle_name',
                ],
              ].map(
                ([label, field]) => (
                  <div key={field}>
                    <label
                      className={
                        labelCls
                      }
                    >
                      {label} 
                    </label>

                    <input
                      value={
                        (contact as any)[
                        field
                        ] ?? ''
                      }
                      onChange={(
                        event,
                      ) =>
                        updateContact(
                          index,
                          {
                            ...contact,
                            [field]:
                              singleLine(event.target.value),
                          },
                        )
                      }
                      className={inputCls()}
                    />
                  </div>
                ),
              )}
            </div>

            <div>
              <label
                className={labelCls}
              >
                Должность
              </label>

              <input
                value={
                  contact.position ??
                  ''
                }
                onChange={(event) =>
                  updateContact(
                    index,
                    {
                      ...contact,
                      position:
                        event.target
                          .value,
                    },
                  )
                }
                placeholder="Главный бухгалтер"
                className={inputCls()}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_170px] gap-3">
              <div>
                <label
                  className={
                    labelCls
                  }
                >
                  Телефон
                </label>

                <ContactPhoneInput
                  value={
                    contact.phone ??
                    ''
                  }
                  onChange={(value) =>
                    updateContact(
                      index,
                      {
                        ...contact,
                        phone: value,
                      },
                    )
                  }
                />
              </div>

              <div>
                <label
                  className={
                    labelCls
                  }
                >
                  Добавочный
                </label>

                <input
                  value={
                    contact.extension ??
                    ''
                  }
                  inputMode="numeric"
                  onChange={(
                    event,
                  ) =>
                    updateContact(
                      index,
                      {
                        ...contact,
                        extension:
                          event.target.value.replace(
                            /\D/g,
                            '',
                          ),
                      },
                    )
                  }
                  placeholder="1234"
                  className={inputCls()}
                />
              </div>
            </div>

            <div>
              <label
                className={labelCls}
              >
                Email
              </label>

              <EmailInput
                value={
                  contact.email ?? ''
                }
                onChange={(value) =>
                  updateContact(
                    index,
                    {
                      ...contact,
                      email: value,
                    },
                  )
                }
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label
                  className={
                    labelCls
                  }
                >
                  Telegram
                </label>

                <input
                  value={
                    contact.messengers
                      ?.telegram ?? ''
                  }
                  onChange={(
                    event,
                  ) =>
                    updateContact(
                      index,
                      {
                        ...contact,
                        messengers: {
                          ...contact.messengers,
                          telegram:
                            event.target
                              .value,
                        },
                      },
                    )
                  }
                  placeholder="@username"
                  className={inputCls()}
                />
              </div>

              <div>
                <label
                  className={
                    labelCls
                  }
                >
                  ВКонтакте
                </label>

                <input
                  value={
                    contact.messengers
                      ?.vk ?? ''
                  }
                  onChange={(
                    event,
                  ) =>
                    updateContact(
                      index,
                      {
                        ...contact,
                        messengers: {
                          ...contact.messengers,
                          vk:
                            event.target
                              .value,
                        },
                      },
                    )
                  }
                  placeholder="username"
                  className={inputCls()}
                />
              </div>
            </div>
          </div>
        ),
      )}

      <button
        type="button"
        onClick={() =>
          setContactPersons(
            (prev) => [
              ...prev,
              emptyContactPerson(),
            ],
          )
        }
        className="w-full py-3 rounded-xl border border-dashed border-[var(--border-color)] text-sm text-[var(--text-primary)]/45 hover:text-[var(--text-primary)] hover:bg-[var(--hover-2)]"
      >
        + Добавить ещё контакт
      </button>
    </div>
  );
}
