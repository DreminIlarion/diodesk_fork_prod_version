import { SectionHeader } from '@/shared/ui/SectionHeader';
import { ArrowRight, CheckCircle2, Mail, MessageSquare, Lightbulb,
  ExternalLink } from 'lucide-react';
import { useSupportModel } from './model/useSupportModel';
import { SupportContent } from './ui/SupportContent';
import { SUPPORT_EMAIL } from './model/config';

// =============================================================================
// Component
// =============================================================================
export default function SupportPage() {
  const model = useSupportModel();
  const {
    navigate, createdTicket, uploadWarning, resetForm
  } = model;

  // ===========================================================================
  // Render
  // ===========================================================================

  return (
    <div className="desk-section">
      <SectionHeader title="Поддержка" subtitle="Задайте вопрос, сообщите об ошибке или предложите улучшение DIO Desk" />

      {/* Success */}

      {createdTicket ? (
        <div
          className="
            desk-surface rounded-2xl border border-[var(--border-color)]
            bg-[var(--bg-secondary)]
            p-8 text-center sm:p-12
          "
        >
          <div
            className="
              mx-auto mb-5 flex h-16 w-16
              items-center justify-center rounded-2xl
              bg-emerald-500/10
            "
          >
            <CheckCircle2 className="h-8 w-8 text-emerald-400" />
          </div>

          <h2 className="text-2xl font-semibold text-[var(--text-primary)]">
            Обращение отправлено
          </h2>

          <p className="mx-auto mt-3 max-w-md text-base leading-7 text-[var(--text-primary)]/60">
            Ваше обращение зарегистрировано в DIO Desk.
            Вы можете открыть заявку и отслеживать её статус.
          </p>

          <div
            className="
              mx-auto mt-5 w-fit rounded-lg
              border border-[var(--border-color)]
              bg-[var(--hover-1)]
              px-4 py-2 text-sm font-semibold
              text-[var(--text-primary)]
            "
          >
            {createdTicket.number}
          </div>

          {uploadWarning && (
            <div className="mx-auto mt-5 max-w-lg rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3">
              <p className="text-sm leading-6 text-amber-400">
                {uploadWarning}
              </p>
            </div>
          )}

          <div className="mt-7 flex flex-wrap justify-center gap-3">

            <button
              type="button"
              onClick={() =>
                navigate(`/tickets/${createdTicket.number}`)
              }
              className="
                inline-flex items-center gap-2
                rounded-xl bg-[var(--accent)]
                px-5 py-3 text-sm font-semibold text-white
                transition hover:brightness-110
              "
            >
              Перейти к заявке
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="
                rounded-xl border border-[var(--border-color)]
                bg-[var(--hover-1)]
                px-5 py-3 text-sm font-medium
                text-[var(--text-primary)]
                hover:bg-[var(--hover-2)]
              "
            >
              Новое обращение
            </button>

          </div>
        </div>
      ) : (

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">

          {/* Form */}

          <SupportContent model={model} />

          {/* Right column */}

          <aside className="space-y-5">

            {/* How it works */}

            <div className="desk-surface rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">

              <div className="mb-3 flex items-center gap-2.5">
                <MessageSquare className="h-5 w-5 text-amber-500" />

                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  Как это работает
                </h3>
              </div>

              <p className="text-sm leading-6 text-[var(--text-primary)]/60">
                После отправки обращения в DIO Desk будет создана заявка.
                Вы сможете открыть её, отслеживать статус и получать
                информацию о ходе рассмотрения.
              </p>

            </div>

            {/* Email */}

            <div className="desk-surface rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)] p-5">

              <div className="mb-3 flex items-center gap-2.5">
                <Mail className="h-5 w-5 text-amber-500" />

                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  Электронная почта
                </h3>
              </div>

              <p className="mb-3 text-sm leading-6 text-[var(--text-primary)]/60">
                Если удобнее связаться напрямую или у вас остались
                дополнительные вопросы, напишите нам.
              </p>

              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="
                  inline-flex max-w-full items-center gap-2
                  break-all text-sm font-semibold
                  text-[var(--accent)]
                  hover:underline
                "
              >
                {SUPPORT_EMAIL}

                <ExternalLink className="h-4 w-4 shrink-0" />
              </a>

            </div>

            {/* Tip */}

            <div className="rounded-xl border border-[var(--border-color)] bg-[var(--hover-1)] p-4">

              <div className="flex items-start gap-3">

                <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />

                <p className="text-sm leading-6 text-[var(--text-primary)]/65">
                  Если вы сообщаете об ошибке, приложите скриншот.
                  Это поможет быстрее определить причину проблемы.
                </p>

              </div>

            </div>

          </aside>

        </div>
      )}

    </div>
  );
}
