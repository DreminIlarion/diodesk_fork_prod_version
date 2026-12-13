import { Link } from 'react-router-dom';
import { Loader2, ChevronDown, Archive, FolderOpen, Ticket,
  UserCheck, Pencil } from 'lucide-react';
import { tasksApi } from '@/entities/api/client';
import { TicketDescriptionContent } from '@/entities/ticket/ui/TicketDescriptionContent';
import { useDetailModel } from '../model/useDetailModel';
import { ST_LABEL, CM } from '../model/config';
import { TaskAttachmentItem } from './TaskAttachmentItem';
import { getAttachmentName } from '../lib/attachments';
import { TaskLinksPanel } from './TaskLinksPanel';
import { TaskProperties } from './TaskProperties';
import { SelectDD } from './SelectDD';
import { AttachmentPreviewModal } from './AttachmentPreviewModal';

export function TaskDetail(props: Parameters<typeof useDetailModel>[0]) {
  const model = useDetailModel(props);
  const {
    t, cm, ticketPath, ticketNo, canEdit, onEdit,
    attachments, setPreviewItem, tags, onNeedCreateSubtask, allowed,
    setShowSt, busy, showSt, chSt, canAssign, assignSectionRef, showAssign,
    setShowAssign, setShowRR, revealExpandedSection, aId, setAId, uOpts, act, canRR,
    users, reviewSectionRef, showRR, rvId, setRvId, rvOpts, canReview, onNeedComplete,
    setShowArchive, showArchive, previewItem
  } = model;


  return (
    <article aria-labelledby="task-detail-title">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-5">
        <div className="min-w-0 flex-[1_1_26rem]">
          <h1 id="task-detail-title" className="break-words text-2xl font-extrabold leading-tight tracking-tight md:text-3xl">
            {t.title}
          </h1>
          {(ticketPath || t.project_id) && (
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[var(--text-secondary)]">
              {t.project_id && (
                <Link to={`/projects/${t.project_id}`} className="inline-flex min-w-0 items-center gap-1.5 hover:underline">
                  <FolderOpen className="size-4 shrink-0" /><span className="truncate">{t.project_name || 'Открыть проект'}</span>
                </Link>
              )}
              {ticketPath && (
                <Link to={ticketPath} className="inline-flex items-center gap-1.5 hover:underline">
                  <Ticket className="size-4" />{ticketNo ?? 'Открыть заявку'}
                </Link>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <button type="button" aria-expanded={showSt} disabled={!!busy || !allowed.length}
              onClick={() => setShowSt(!showSt)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-bold ${cm.chip}`}>
              {busy === 'st' ? <Loader2 className="size-4 animate-spin" /> : <span className={`size-2 rounded-full ${cm.dot}`} />}
              <span className="text-[var(--text-primary)]">{ST_LABEL[t.status]}</span>
              {!!allowed.length && <ChevronDown className="size-4 text-[var(--text-secondary)]" />}
            </button>
            {showSt && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowSt(false)} />
                <div className="absolute left-0 top-full z-20 mt-2 max-h-[50vh] w-56 overflow-y-auto rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5 shadow-xl md:left-auto md:right-0">
                  {allowed.map(status => (
                    <button type="button" key={status} onClick={() => chSt(status)}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:bg-[var(--hover-2)]">
                      <span className={`size-2 rounded-full ${CM[status].dot}`} />{ST_LABEL[status]}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
          {canEdit && (
            <button type="button" onClick={() => onEdit(t)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--accent-dark)]">
              <Pencil className="size-4" /> Редактировать
            </button>
          )}
        </div>
      </header>

      {t.status ===
        'in_progress' &&
        !t.assignee_id && (
          <div className="mb-5 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm text-amber-500">
            У задачи нет исполнителя,
            хотя она находится в статусе
            «В работе».
          </div>
        )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_346px] xl:gap-7 items-start">

        {/* LEFT */}
        <div className="min-w-0 space-y-5">
          {/* Description */}
          <section className="min-w-0 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4 md:p-6">
            <div className="pb-3">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                Описание
              </h3>
            </div>

            <div>
              {t.description ? (
                <TicketDescriptionContent
                  text={t.description}
                  className="text-[15px] text-[var(--text-primary)] leading-7"
                />
              ) : (
                <div className="text-sm text-[var(--text-primary)]/60">
                  Описание не заполнено
                </div>
              )}
            </div>
          </section>

          <TaskLinksPanel key={t.subtasks?.join()} task={t} onCreate={onNeedCreateSubtask} onRefresh={props.onRefresh} />

          {/* Attachments */}
          {attachments.length > 0 && (
            <section className="border-t border-[var(--border-color)] pt-4">
              <div className="flex items-center justify-between pb-3">
                <h3 className="text-lg font-bold text-[var(--text-primary)]">
                  Вложения
                </h3>

                <span className="text-xs text-[var(--text-primary)]/35">
                  {attachments.length}
                </span>
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                {attachments.map(
                  (att, i) => (
                    <TaskAttachmentItem
                      key={
                        att.id ??
                        `${getAttachmentName(
                          att,
                        )}-${i}`
                      }
                      attachment={att}
                      onPreview={
                        setPreviewItem
                      }
                    />
                  ),
                )}
              </div>
            </section>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <section className="border-t border-[var(--border-color)] pt-4">
              <div className="pb-3">
                <h3 className="text-lg font-bold text-[var(--text-primary)]">
                  Теги
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={`${tag.name}-${tag.color ?? 'x'}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border"
                    style={{
                      borderColor:
                        tag.color ??
                        'var(--border-color)',
                      color:
                        tag.color ??
                        'var(--text-primary)',
                      background: `${tag.color ??
                        '#888'
                        }14`,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        background:
                          tag.color ??
                          '#888',
                      }}
                    />

                    {tag.name}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT */}
        <aside className="min-w-0 space-y-5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-5">


          {/* Details */}
          <TaskProperties model={model} />

          {/* Assignment */}
          {canAssign && (
            <section
              ref={assignSectionRef}
              className="border-t border-[var(--border-color)] pt-4"
            >
              <button
                type="button"
                onClick={() => {
                  const opening = !showAssign;

                  setShowAssign(opening);

                  if (opening) {
                    // Заодно закрываем другой раскрытый блок,
                    // чтобы sidebar не разрастался.
                    setShowRR(false);
                    revealExpandedSection(assignSectionRef);
                  }
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-sm text-[var(--text-primary)]/65 hover:bg-[var(--hover-1)] font-medium transition-colors"
              >
                <span>
                  {t.assignee_id
                    ? 'Сменить исполнителя'
                    : 'Назначить исполнителя'}
                </span>

                <ChevronDown
                  className={`w-4 h-4 text-[var(--text-primary)]/30 transition-transform ${showAssign
                    ? 'rotate-180'
                    : ''
                    }`}
                />
              </button>

              {showAssign && (
                <div className="px-4 pb-4 pt-1 space-y-2.5">
                  <SelectDD
                    value={aId}
                    onChange={
                      setAId
                    }
                    options={uOpts}
                    placeholder="Выберите исполнителя"
                    icon={
                      UserCheck
                    }
                    searchable
                  />

                  <button
                    type="button"
                    onClick={() =>
                      act(
                        'assign',
                        () =>
                          tasksApi.assign(
                            t.id,
                            {
                              assignee_id:
                                aId,
                            },
                          ),
                        'Исполнитель назначен',
                      )
                    }
                    disabled={
                      !aId ||
                      busy ===
                      'assign'
                    }
                    className="w-full py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium disabled:opacity-40"
                  >
                    {busy ===
                      'assign' ? (
                      <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                    ) : (
                      'Сохранить'
                    )}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Review request */}
          {canRR &&
            users.length > 0 && (
              <section
                ref={reviewSectionRef}
                className="border-t border-[var(--border-color)] pt-4"
              >
                <button
                  type="button"
                  onClick={() => {
                    const opening = !showRR;

                    setShowRR(opening);

                    if (opening) {
                      setShowAssign(false);
                      revealExpandedSection(reviewSectionRef);
                    }
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-sm text-[var(--text-primary)]/65 hover:bg-[var(--hover-1)] font-medium transition-colors"
                >
                  <span>
                    Отправить на
                    ревью
                  </span>

                  <ChevronDown
                    className={`w-4 h-4 text-[var(--text-primary)]/30 transition-transform ${showRR
                      ? 'rotate-180'
                      : ''
                      }`}
                  />
                </button>

                {showRR && (
                  <div className="px-4 pb-4 pt-1 space-y-2.5">
                    <SelectDD
                      value={rvId}
                      onChange={
                        setRvId
                      }
                      options={rvOpts}
                      placeholder="Выберите ревьюера"
                      searchable
                    />

                    <button
                      type="button"
                      onClick={() =>
                        act(
                          'rr',
                          () =>
                            tasksApi.requestReview(
                              t.id,
                              {
                                reviewer_id:
                                  rvId,
                              },
                            ),
                          'Задача отправлена на ревью',
                        )
                      }
                      disabled={
                        !rvId ||
                        busy ===
                        'rr'
                      }
                      className="w-full py-2.5 rounded-xl bg-violet-500/10 border border-violet-500/25 text-violet-400 text-sm font-medium disabled:opacity-40 hover:bg-violet-500/15 transition-colors"
                    >
                      {busy ===
                        'rr' ? (
                        <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                      ) : (
                        'Отправить'
                      )}
                    </button>
                  </div>
                )}
              </section>
            )}

          {/* Review */}
          {canReview && (
            <section className="border-t border-[var(--border-color)] pt-4">
              <div className="text-sm font-semibold text-[var(--text-secondary)] mb-2.5">
                Решение по ревью
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onNeedComplete(
                      t,
                      'review_done',
                    )
                  }
                  disabled={
                    busy === 'rv'
                  }
                  className="py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-sm font-medium disabled:opacity-50 hover:bg-emerald-500/15 transition-colors"
                >
                  Принять
                </button>

                <button
                  type="button"
                  onClick={() =>
                    act(
                      'rv',
                      () =>
                        tasksApi.review(
                          t.id,
                          {
                            decision:
                              'to_fix',
                          },
                        ),
                      'Задача возвращена на доработку',
                    )
                  }
                  disabled={
                    busy === 'rv'
                  }
                  className="py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-sm font-medium disabled:opacity-50 hover:bg-red-500/15 transition-colors"
                >
                  Вернуть
                </button>
              </div>
            </section>
          )}
          <div className="border-t border-[var(--border-color)] pt-4">
            <button type="button" onClick={() => setShowArchive(true)} disabled={!!busy}
              className="flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-red-600 dark:hover:text-red-300">
              <Archive className="size-4" /> В архив
            </button>
          </div>
        </aside>
      </div>

      {/* Archive confirmation */}
      {showArchive && (
        <div role="dialog" aria-modal="true" aria-label="Архивировать задачу" className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() =>
              setShowArchive(false)
            }
          />

          <div className="relative w-full max-w-sm bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl overflow-hidden shadow-2xl">
            <div className="p-6 text-center">
              <Archive className="w-9 h-9 text-[var(--text-primary)]/20 mx-auto mb-3" />

              <p className="text-lg font-bold text-[var(--text-primary)]">
                Архивировать задачу?
              </p>

              <p className="text-sm text-[var(--text-primary)]/50 mt-1 line-clamp-2">
                {t.title}
              </p>
            </div>

            <div className="flex border-t border-[var(--border-color)]">
              <button
                type="button"
                onClick={() =>
                  setShowArchive(false)
                }
                className="flex-1 py-3 text-sm text-[var(--text-primary)]/60 hover:bg-[var(--hover-1)] font-medium"
              >
                Отмена
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowArchive(
                    false,
                  );

                  act(
                    'arch',
                    () =>
                      tasksApi.archive(
                        t.id,
                      ),
                    'Задача архивирована',
                  );
                }}
                className="flex-1 py-3 text-sm font-bold text-red-500 hover:bg-red-500/10 border-l border-[var(--border-color)]"
              >
                Архивировать
              </button>
            </div>
          </div>
        </div>
      )}

      {previewItem && (
        <AttachmentPreviewModal
          item={previewItem}
          onClose={() =>
            setPreviewItem(null)
          }
        />
      )}


    </article>
  );
}
