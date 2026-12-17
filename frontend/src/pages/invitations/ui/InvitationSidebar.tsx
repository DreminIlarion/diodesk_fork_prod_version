import { Clock, HelpCircle, Users } from 'lucide-react';
import type { useInvitationsModel } from '../model/useInvitationsModel';

export function InvitationSidebar({ model }: { model: ReturnType<typeof useInvitationsModel> }) {
  const {
    activeTab, invitations, stats, loading
  } = model;

  return (
    <div className="space-y-6">

      {/* =========================================================
      Вкладка: Новое приглашение
  ========================================================= */}
      {activeTab === 'send' && (
        <>
          {/* Как это работает */}
          <div className="desk-surface bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-5">
            <div className="flex items-center gap-2.5 mb-5">
              <HelpCircle className="w-5 h-5 text-[var(--info)]" />

              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Как это работает?
              </h3>
            </div>

            <div className="space-y-5">
              {[
                {
                  n: '1',
                  title: 'Заполните данные',
                  desc: 'Укажите email и выберите права доступа.',
                },
                {
                  n: '2',
                  title: 'Отправьте приглашение',
                  desc: 'Пользователь получит письмо со ссылкой.',
                },
                {
                  n: '3',
                  title: 'Пользователь зарегистрируется',
                  desc: 'После регистрации ему будут назначены выбранные права.',
                },
              ].map((step) => (
                <div key={step.n} className="flex gap-3">
                  <div
                    className="
              w-7 h-7 rounded-full shrink-0
              bg-[var(--accent)]/10
              text-[var(--accent)]
              flex items-center justify-center
              text-xs font-bold
            "
                  >
                    {step.n}
                  </div>

                  <div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {step.title}
                    </p>

                    <p className="mt-0.5 text-sm leading-5 text-[var(--text-primary)]/40">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Срок действия */}
          <div className="rounded-xl border border-yellow-500/15 bg-yellow-500/5 p-5">
            <div className="flex items-center gap-2.5 mb-2">
              <Clock className="w-5 h-5 text-[var(--warning)]" />

              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Срок действия приглашения
              </h3>
            </div>

            <p className="text-sm leading-6 text-[var(--text-primary)]/50">
              Ссылка в письме действует{' '}
              <span className="font-medium text-[var(--text-primary)]">
                7 дней
              </span>
              . После истечения срока нужно отправить новое приглашение.
            </p>
          </div>
        </>
      )}

      {/* =========================================================
      Вкладка: История
  ========================================================= */}
      {activeTab === 'history' && invitations.length > 0 && (
        <div className="desk-surface bg-[var(--hover-1)] backdrop-blur-sm rounded-xl border border-[var(--border-color)] p-5">
          <div className="flex items-center gap-2.5 mb-5">
            <Users className="w-5 h-5 text-[var(--text-primary)]/50" />

            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Статистика
            </h3>
          </div>

          <div className="space-y-1">
            {[
              {
                label: 'Всего',
                value: stats.total,
                color: 'text-[var(--text-primary)]',
                dot: 'bg-[var(--text-primary)]/35',
              },
              {
                label: 'Ожидает',
                value: stats.pending,
                color: 'text-[var(--warning)]',
                dot: 'bg-yellow-400',
              },
              {
                label: 'Принято',
                value: stats.used,
                color: 'text-[var(--success)]',
                dot: 'bg-green-400',
              },
              {
                label: 'Истекло',
                value: stats.expired,
                color: 'text-[var(--accent)]',
                dot: 'bg-red-400',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between py-2.5 border-b border-[var(--border-color)] last:border-b-0"
              >
                <span className="flex items-center gap-2.5 text-sm text-[var(--text-primary)]/55">
                  <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                  {item.label}
                </span>

                <span className={`text-base font-semibold ${item.color}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Пустая история */}
      {activeTab === 'history' && invitations.length === 0 && !loading && (
        <div className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] p-5">
          <p className="text-sm text-[var(--text-primary)]/40">
            Здесь будет отображаться статистика после отправки приглашений.
          </p>
        </div>
      )}
    </div>
  );
}
