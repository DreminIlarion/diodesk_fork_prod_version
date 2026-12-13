import { useState, useEffect, useMemo } from 'react';
import { Clock, Plus, Calendar, ChevronRight, ChevronDown, CheckCircle2, XCircle, Send,
  FileText, Loader2, AlertCircle, Building2, FolderOpen, CalendarDays,
  Ticket as TicketIcon, ListTodo, AlertTriangle, Sparkles, TrendingUp } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';
import { useToast } from '@/shared/ui/use-toast';
import { type ViewMode, type Timesheet, type Worklog, type Task } from './model/types';
import { MOCK_TIMESHEETS, MOCK_WORKLOGS, MOCK_USER_ID, MOCK_APPROVER_ID, MOCK_TASKS,
  TIMESHEET_STATUSES } from './model/config';
import { dateISO, todayISO } from './lib/dates';
import { fmtHours, getGreeting, fmtRelative, getTSStatusMeta, fmtPeriod,
  getCounterpartyName, getProjectName } from './lib/helpers';
import { StatCard } from './ui/StatCard';
import { WorklogRow } from './ui/WorklogRow';
import { HoursBadge } from './ui/HoursBadge';
import { LogTimeModal } from './ui/LogTimeModal';
import { TimesheetModal } from './ui/TimesheetModal';
import { RejectModal } from './ui/RejectModal';

export default function TimesheetsPage() {
  const { user } = useAuthStore();
  const { toast } = useToast();

  const [view, setView] = useState<ViewMode>('my_time');
  const [timesheets, setTimesheets] = useState<Timesheet[]>([]);
  const [worklogs, setWorklogs] = useState<Worklog[]>([]);
  const [loading, setLoading] = useState(true);

  const [expandedTS, setExpandedTS] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Модалки
  const [logTimeTask, setLogTimeTask] = useState<Task | null | undefined>(undefined); // undefined = закрыто
  const [logTimeDate, setLogTimeDate] = useState<string | undefined>(undefined);
  const [savingLog, setSavingLog] = useState(false);

  const [showTSModal, setShowTSModal] = useState(false);
  const [savingTS, setSavingTS] = useState(false);

  const [rejectingTS, setRejectingTS] = useState<Timesheet | null>(null);
  const [rejectLoading, setRejectLoading] = useState(false);

  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const isApprover = ['admin', 'support_manager'].includes(user?.role ?? '');

  // ── Загрузка ──────────────────────────────────────────────────────────────
  useEffect(() => {
    (async () => {
      setLoading(true);
      await new Promise(r => setTimeout(r, 300));
      setTimesheets(MOCK_TIMESHEETS);
      setWorklogs(MOCK_WORKLOGS);
      setLoading(false);
    })();
  }, []);

  // ── Метрики ───────────────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const totalH = worklogs.reduce((s, w) => s + parseFloat(w.hours_spent), 0);
    const approvedH = worklogs.filter(w => w.status === 'approved').reduce((s, w) => s + parseFloat(w.hours_spent), 0);
    const pendingH = worklogs.filter(w => w.status === 'submitted').reduce((s, w) => s + parseFloat(w.hours_spent), 0);
    const freeH = worklogs.filter(w => !w.timesheet_id && w.status === 'draft').reduce((s, w) => s + parseFloat(w.hours_spent), 0);

    // Часы за сегодня и неделю
    const today = dateISO(new Date());
    const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 6);
    const weekStartISO = dateISO(weekStart);

    const todayH = worklogs.filter(w => w.entry_date === today).reduce((s, w) => s + parseFloat(w.hours_spent), 0);
    const weekH = worklogs.filter(w => w.entry_date >= weekStartISO).reduce((s, w) => s + parseFloat(w.hours_spent), 0);

    return { totalH, approvedH, pendingH, freeH, todayH, weekH };
  }, [worklogs]);

  // ── Фильтрация ────────────────────────────────────────────────────────────
  const filteredTimesheets = useMemo(() => {
    return timesheets.filter(ts => statusFilter === 'all' || ts.status === statusFilter);
  }, [timesheets, statusFilter]);

  // Группировка свободных записей по дате
  const freeWorklogsByDate = useMemo(() => {
    const free = worklogs.filter(w => !w.timesheet_id && w.status === 'draft');
    const map = new Map<string, Worklog[]>();
    free.forEach(w => {
      const arr = map.get(w.entry_date) ?? [];
      arr.push(w);
      map.set(w.entry_date, arr);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [worklogs]);

  // ── Действия ──────────────────────────────────────────────────────────────
  const toggleExpand = (id: string) => {
    setExpandedTS(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const openLogTime = (task: Task | null = null, date?: string) => {
    setLogTimeTask(task);
    setLogTimeDate(date);
  };

  const handleSaveLog = async (data: any) => {
    setSavingLog(true);
    await new Promise(r => setTimeout(r, 400));
    const newWL: Worklog = {
      id: `wl-${Date.now()}`, created_at: todayISO(), updated_at: todayISO(),
      timesheet_id: null, user_id: MOCK_USER_ID,
      ticket_id: data.ticket_id, task_id: data.task_id,
      hours_spent: data.hours_spent, entry_date: data.entry_date, description: data.description,
      status: 'draft', approved_by: null, approved_at: null, rejection_reason: null,
    };
    setWorklogs(prev => [newWL, ...prev]);
    toast({ title: 'Время списано', description: `${fmtHours(data.hours_spent)} добавлено` });
    setLogTimeTask(undefined);
    setLogTimeDate(undefined);
    setSavingLog(false);
  };

  const handleDeleteWorklog = (wl: Worklog) => {
    if (wl.status !== 'draft' || wl.timesheet_id) {
      toast({ title: 'Нельзя удалить', description: 'Можно удалить только свободные черновики', variant: 'destructive' });
      return;
    }
    setWorklogs(prev => prev.filter(w => w.id !== wl.id));
    toast({ title: 'Удалено', description: 'Запись удалена' });
  };

  const handleCreateTS = async (data: any) => {
    setSavingTS(true);
    await new Promise(r => setTimeout(r, 500));

    const newId = `t-${Date.now()}`;
    let attachedIds: string[] = [];
    let totalH = 0;
    if (data.auto_add_worklogs) {
      const matched = worklogs.filter(w =>
        !w.timesheet_id && w.status === 'draft' &&
        w.entry_date >= data.period_start && w.entry_date <= data.period_end
      );
      attachedIds = matched.map(w => w.id);
      totalH = matched.reduce((s, w) => s + parseFloat(w.hours_spent), 0);
      setWorklogs(prev => prev.map(w => attachedIds.includes(w.id) ? { ...w, timesheet_id: newId } : w));
    }

    const newTS: Timesheet = {
      id: newId, created_at: todayISO(), updated_at: todayISO(),
      user_id: MOCK_USER_ID,
      period_start: data.period_start, period_end: data.period_end, name: data.name,
      counterparty_id: data.counterparty_id ?? null, project_id: data.project_id ?? null,
      status: 'draft',
      total_hours: totalH.toFixed(2), approved_hours: '0.00', pending_hours: '0.00', draft_hours: totalH.toFixed(2),
      worklogs_count: attachedIds.length, worklog_ids: attachedIds,
      submitted_at: null, approved_at: null, approved_by: null,
    };
    setTimesheets(prev => [newTS, ...prev]);
    toast({
      title: 'ЛУРВ создан',
      description: attachedIds.length ? `Включено ${attachedIds.length} записей (${totalH.toFixed(1)} ч)` : 'Пустой ЛУРВ',
    });
    setShowTSModal(false);
    setSavingTS(false);
    setView('timesheets');
  };

  const handleSubmitTS = async (ts: Timesheet) => {
    setActionLoading(ts.id);
    await new Promise(r => setTimeout(r, 400));
    setTimesheets(prev => prev.map(t => t.id === ts.id
      ? { ...t, status: 'submitted', submitted_at: todayISO(), pending_hours: t.total_hours, draft_hours: '0.00' }
      : t));
    setWorklogs(prev => prev.map(w => ts.worklog_ids.includes(w.id) ? { ...w, status: 'submitted' } : w));
    toast({ title: 'Отправлено', description: 'ЛУРВ отправлен на согласование' });
    setActionLoading(null);
  };

  const handleApproveTS = async (ts: Timesheet) => {
    setActionLoading(ts.id);
    await new Promise(r => setTimeout(r, 400));
    setTimesheets(prev => prev.map(t => t.id === ts.id
      ? {
        ...t, status: 'approved', approved_at: todayISO(), approved_by: MOCK_APPROVER_ID,
        approved_hours: t.total_hours, pending_hours: '0.00'
      }
      : t));
    setWorklogs(prev => prev.map(w => ts.worklog_ids.includes(w.id)
      ? { ...w, status: 'approved', approved_at: todayISO(), approved_by: MOCK_APPROVER_ID } : w));
    toast({ title: 'Согласовано', description: 'ЛУРВ успешно согласован' });
    setActionLoading(null);
  };

  const handleRejectTS = async (reason: string) => {
    if (!rejectingTS) return;
    setRejectLoading(true);
    await new Promise(r => setTimeout(r, 400));
    setTimesheets(prev => prev.map(t => t.id === rejectingTS.id ? { ...t, status: 'rejected' } : t));
    setWorklogs(prev => prev.map(w => rejectingTS.worklog_ids.includes(w.id)
      ? { ...w, status: 'rejected', rejection_reason: reason } : w));
    toast({ title: 'Отклонено', description: 'ЛУРВ отклонён' });
    setRejectingTS(null);
    setRejectLoading(false);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Loader2 className="w-10 h-10 text-[var(--accent)] animate-spin" />
    </div>
  );

  const greeting = getGreeting();
  const GreetIcon = greeting.icon;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[var(--accent)] flex items-center justify-center shadow-[var(--shadow-md)]">
            <Clock className="w-7 h-7 text-white" />
          </div>
          <div>

            <h1 className="text-3xl font-bold text-[var(--text-primary)]">Лист учета рабочего времени</h1>
          </div>
        </div>

        <div className="flex gap-2.5">
          <button onClick={() => openLogTime()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-medium
                       transition-colors shadow-[var(--shadow-md)] hover:opacity-90">
            <Plus className="w-4 h-4" />
            Списать время
          </button>
          {isApprover || metrics.freeH > 0 ? (
            <button onClick={() => setShowTSModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--hover-2)] hover:bg-[var(--hover-3)]
                         border border-[var(--border-color)] text-[var(--text-primary)] text-sm font-medium transition-colors">
              <FileText className="w-4 h-4" />
              Сформировать ЛУРВ
            </button>
          ) : null}
        </div>
      </div>

      {/* Метрики */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Calendar} label="Сегодня" value={metrics.todayH.toFixed(1)} suffix="ч" color="text-[var(--accent)]" />
        <StatCard icon={TrendingUp} label="За неделю" value={metrics.weekH.toFixed(1)} suffix="ч" color="text-blue-400" />
        <StatCard icon={CheckCircle2} label="Согласовано" value={metrics.approvedH.toFixed(1)} suffix="ч" color="text-[var(--success)]" />
        <StatCard icon={FileText} label="Не в ЛУРВ" value={metrics.freeH.toFixed(1)} suffix="ч" color="text-[var(--warning)]"
          subtitle="готово к отчёту" highlight={metrics.freeH > 0} />
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-[var(--border-color)]">
        {([
          { id: 'my_time' as ViewMode, label: 'Моё время', icon: Clock, count: freeWorklogsByDate.reduce((s, [, items]) => s + items.length, 0) },
          { id: 'timesheets' as ViewMode, label: 'Мои ЛУРВ', icon: FileText, count: timesheets.length },
        ]).map(tab => (
          <button key={tab.id} onClick={() => setView(tab.id)}
            className={`flex items-center gap-2 px-5 py-3 rounded-t-xl transition-all whitespace-nowrap ${view === tab.id
                ? 'bg-[var(--accent)]/50 text-white border-b-2 border-red-500'
                : 'text-[var(--text-primary)]/50 hover:text-[var(--text-primary)]/70 hover:bg-[var(--hover-2)]'
              }`}>
            <tab.icon className="w-4 h-4" />
            <span className="text-base font-medium">{tab.label}</span>
            {tab.count > 0 && (
              <span className="ml-0.5 px-2 py-0.5 rounded-full bg-[var(--hover-3)] text-sm">{tab.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ─── MY TIME VIEW ─── */}
      {view === 'my_time' && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Левая колонка: задачи для быстрого списания */}
          <div className="lg:col-span-1">
            <div className="bg-[var(--hover-2)] rounded-2xl border border-[var(--border-color)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--border-color)] bg-[var(--hover-1)]">
                <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <ListTodo className="w-4 h-4 text-[var(--text-primary)]/40" />
                  Мои задачи
                </h3>
                <p className="text-l text-[var(--text-primary)]/40 mt-0.5">
                  Кликните, чтобы списать время
                </p>
              </div>
              <div className="p-3 space-y-2 max-h-[600px] overflow-y-auto">
                {MOCK_TASKS.map(t => {
                  const taskWLs = worklogs.filter(w => w.task_id === t.id);
                  const totalH = taskWLs.reduce((s, w) => s + parseFloat(w.hours_spent), 0);
                  return (
                    <button key={t.id} onClick={() => openLogTime(t)}
                      className="w-full text-left p-3 rounded-xl bg-[var(--hover-1)] hover:bg-[var(--accent-soft)]
                                 border border-[var(--border-color)] hover:border-[var(--accent)]/30
                                 transition-all group">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <p className="text-sm font-medium text-[var(--text-primary)] line-clamp-2">{t.title}</p>
                        <Plus className="w-4 h-4 text-[var(--text-primary)]/40 group-hover:text-[var(--accent)] flex-shrink-0" />
                      </div>
                      <div className="flex items-center gap-2 flex-wrap text-[13px] text-[var(--text-primary)]/50">
                        {t.ticket_number && (
                          <span className="flex items-center gap-0.5">
                            <TicketIcon className="w-3 h-3" />#{t.ticket_number}
                          </span>
                        )}
                        {t.project_name && (
                          <span className="flex items-center gap-0.5">
                            <FolderOpen className="w-3 h-3" />{t.project_name}
                          </span>
                        )}
                        {totalH > 0 && (
                          <span className="ml-auto px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--text-primary)] font-medium">
                            {totalH.toFixed(1)} ч
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Правая колонка: журнал времени по дням */}
          <div className="lg:col-span-2">
            <div className="bg-[var(--hover-2)] rounded-2xl border border-[var(--border-color)] overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--border-color)] bg-[var(--hover-1)] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-[var(--text-primary)]/40" />
                    Списанное время (не в ЛУРВ)
                  </h3>
                  <p className="text-l text-[var(--text-primary)]/40 mt-0.5">
                    {metrics.freeH > 0
                      ? `${metrics.freeH.toFixed(1)} ч готовы попасть в ЛУРВ`
                      : 'Свободных записей нет'}
                  </p>
                </div>
                {metrics.freeH > 0 && (
                  <button onClick={() => setShowTSModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-l font-medium shadow-[var(--shadow-md)]">
                    <FileText className="w-3 h-3" />
                    В ЛУРВ
                  </button>
                )}
              </div>

              <div className="p-5">
                {freeWorklogsByDate.length === 0 ? (
                  <div className="text-center py-12">
                    <Sparkles className="w-12 h-12 text-[var(--text-primary)]/10 mx-auto mb-3" />
                    <p className="text-[var(--text-primary)]/50 text-base font-semibold mb-1">Всё чисто!</p>
                    <p className="text-[var(--text-primary)]/40 text-sm mb-4">
                      Все ваши записи времени включены в ЛУРВ
                    </p>
                    <button onClick={() => openLogTime()}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm font-medium">
                      <Plus className="w-4 h-4" />
                      Списать время
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {freeWorklogsByDate.map(([date, items]) => {
                      const totalH = items.reduce((s, w) => s + parseFloat(w.hours_spent), 0);
                      return (
                        <div key={date}>
                          <div className="flex items-center justify-between mb-3 pb-2 border-b border-[var(--border-color)]/40">
                            <h4 className="text-sm font-bold text-[var(--text-primary)]">{fmtRelative(date)}</h4>
                            <div className="flex items-center gap-3">
                              <span className="text-l text-[var(--text-primary)]/50">
                                {items.length} {items.length === 1 ? 'запись' : 'записей'}
                              </span>
                              <span className="text-sm font-bold text-[var(--accent)]">{totalH.toFixed(1)} ч</span>
                              <button onClick={() => openLogTime(null, date)}
                                className="p-1 rounded hover:bg-[var(--hover-1)] text-[var(--text-primary)]/40 hover:text-[var(--accent)]">
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <div className="space-y-2">
                            {items.map(wl => <WorklogRow key={wl.id} worklog={wl} onDelete={handleDeleteWorklog} />)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── TIMESHEETS VIEW ─── */}
      {view === 'timesheets' && (
        <>
          <div className="flex items-center gap-3 flex-wrap">
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              className="px-3 py-2 bg-[var(--hover-2)] border border-[var(--border-color)] rounded-xl
                         text-[var(--text-primary)] text-sm focus:outline-none focus:border-[var(--accent)]/30">
              <option value="all">Все статусы</option>
              {TIMESHEET_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </div>

          {!filteredTimesheets.length ? (
            <div className="bg-[var(--hover-2)] border border-[var(--border-color)] rounded-2xl p-16 text-center">
              <FileText className="w-16 h-16 text-[var(--text-primary)]/10 mx-auto mb-4" />
              <p className="text-[var(--text-primary)]/50 text-base font-semibold mb-1">Нет ЛУРВ</p>
              <p className="text-[var(--text-primary)]/40 text-sm mb-4">
                Создайте первый лист учёта рабочего времени
              </p>
              <button onClick={() => setShowTSModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--accent)] text-white text-sm font-medium">
                <FileText className="w-4 h-4" />
                Сформировать ЛУРВ
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTimesheets.map(ts => {
                const meta = getTSStatusMeta(ts.status);
                const Icon = meta.icon;
                const isExpanded = expandedTS.has(ts.id);
                const tsWLs = worklogs.filter(w => ts.worklog_ids.includes(w.id));
                const total = parseFloat(ts.total_hours);
                const isLoading = actionLoading === ts.id;

                return (
                  <div key={ts.id}
                    className="bg-[var(--hover-2)] border border-[var(--border-color)] rounded-2xl overflow-hidden hover:border-[var(--border-color)]/80 transition-all">
                    <div className="p-5">
                      <div className="flex items-start gap-3">
                        <button onClick={() => toggleExpand(ts.id)}
                          className="p-1.5 rounded-lg hover:bg-[var(--hover-1)] mt-0.5">
                          {isExpanded
                            ? <ChevronDown className="w-4 h-4 text-[var(--text-primary)]/50" />
                            : <ChevronRight className="w-4 h-4 text-[var(--text-primary)]/50" />}
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-[var(--text-primary)] font-semibold text-base truncate">{ts.name}</h3>
                              <div className="flex items-center gap-4 mt-1.5 flex-wrap">
                                <span className="flex items-center gap-1.5 text-l text-[var(--text-primary)]/50">
                                  <CalendarDays className="w-3.5 h-3.5" />{fmtPeriod(ts.period_start, ts.period_end)}
                                </span>
                                {getCounterpartyName(ts.counterparty_id) && (
                                  <span className="flex items-center gap-1.5 text-l text-[var(--text-primary)]/50">
                                    <Building2 className="w-3.5 h-3.5" />{getCounterpartyName(ts.counterparty_id)}
                                  </span>
                                )}
                                {getProjectName(ts.project_id) && (
                                  <span className="flex items-center gap-1.5 text-l text-[var(--text-primary)]/50">
                                    <FolderOpen className="w-3.5 h-3.5" />{getProjectName(ts.project_id)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-l font-medium border flex-shrink-0
                                             ${meta.bg} ${meta.color} ${meta.border}`}>
                              <Icon className="w-3 h-3" />
                              {meta.label}
                            </span>
                          </div>

                          {/* Прогресс-бар */}
                          <div className="mb-3">
                            <div className="flex items-center justify-between mb-1.5 text-l">
                              <span className="text-[var(--text-primary)]/50">
                                {ts.worklogs_count} {ts.worklogs_count === 1 ? 'запись' : 'записей'} · {fmtHours(ts.total_hours)}
                              </span>
                              {total > 0 && (
                                <span className="text-[var(--text-primary)]/70 font-medium">
                                  {((parseFloat(ts.approved_hours) / total) * 100).toFixed(0)}% согласовано
                                </span>
                              )}
                            </div>
                            <div className="h-1.5 bg-[var(--hover-1)] rounded-full overflow-hidden flex">
                              {parseFloat(ts.approved_hours) > 0 && total > 0 && (
                                <div className="bg-[var(--success)]" style={{ width: `${(parseFloat(ts.approved_hours) / total) * 100}%` }} />
                              )}
                              {parseFloat(ts.pending_hours) > 0 && total > 0 && (
                                <div className="bg-[var(--warning)]" style={{ width: `${(parseFloat(ts.pending_hours) / total) * 100}%` }} />
                              )}
                              {parseFloat(ts.draft_hours) > 0 && total > 0 && (
                                <div className="bg-[var(--text-primary)]/20" style={{ width: `${(parseFloat(ts.draft_hours) / total) * 100}%` }} />
                              )}
                            </div>
                          </div>

                          {/* Часы по статусам */}
                          <div className="flex items-center gap-4 flex-wrap text-l mb-3">
                            {parseFloat(ts.approved_hours) > 0 && (
                              <HoursBadge color="bg-[var(--success)]" label="Согласовано" hours={ts.approved_hours} />
                            )}
                            {parseFloat(ts.pending_hours) > 0 && (
                              <HoursBadge color="bg-[var(--warning)]" label="На согласовании" hours={ts.pending_hours} />
                            )}
                            {parseFloat(ts.draft_hours) > 0 && (
                              <HoursBadge color="bg-[var(--text-primary)]/40" label="Черновик" hours={ts.draft_hours} />
                            )}
                          </div>

                          {/* Действия */}
                          <div className="flex items-center gap-2 flex-wrap">
                            {(ts.status === 'draft' || ts.status === 'rejected') && (
                              <button onClick={() => handleSubmitTS(ts)} disabled={isLoading || ts.worklogs_count === 0}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] text-white text-l font-medium
                                           transition-colors disabled:opacity-40 shadow-[var(--shadow-md)]">
                                {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                                Отправить на согласование
                              </button>
                            )}
                            {ts.status === 'submitted' && isApprover && (
                              <>
                                <button onClick={() => handleApproveTS(ts)} disabled={isLoading}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--success)]/15 hover:bg-[var(--success)]/25
                                             border border-[var(--success)]/30 text-[var(--success)] text-l font-medium transition-colors disabled:opacity-40">
                                  {isLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />}
                                  Согласовать
                                </button>
                                <button onClick={() => setRejectingTS(ts)} disabled={isLoading}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25
                                             border border-red-500/30 text-red-400 text-l font-medium transition-colors disabled:opacity-40">
                                  <XCircle className="w-3 h-3" />
                                  Отклонить
                                </button>
                              </>
                            )}
                            {ts.status === 'submitted' && !isApprover && (
                              <div className="flex items-center gap-1.5 text-l text-[var(--text-primary)]/40">
                                <AlertCircle className="w-3 h-3" />
                                Ожидание решения от руководителя
                              </div>
                            )}
                            {ts.status === 'rejected' && (
                              <div className="flex items-center gap-1.5 text-l text-red-400">
                                <AlertTriangle className="w-3 h-3" />
                                Отклонён — исправьте и отправьте снова
                              </div>
                            )}
                            {ts.status === 'approved' && ts.approved_at && (
                              <div className="flex items-center gap-1.5 text-l text-[var(--success)]">
                                <CheckCircle2 className="w-3 h-3" />
                                Согласован {fmtRelative(ts.approved_at)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Раскрытие */}
                    {isExpanded && (
                      <div className="border-t border-[var(--border-color)] bg-[var(--hover-1)]/50 px-5 py-4">
                        <p className="text-l uppercase tracking-widest text-[var(--text-primary)]/40 mb-3 font-semibold">
                          Записи в ЛУРВ ({tsWLs.length})
                        </p>
                        {tsWLs.length === 0 ? (
                          <p className="text-sm text-[var(--text-primary)]/40 py-4 text-center">Нет записей</p>
                        ) : (
                          <div className="space-y-2">
                            {tsWLs.map(wl => <WorklogRow key={wl.id} worklog={wl} compact />)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* MODALS */}
      {logTimeTask !== undefined && (
        <LogTimeModal task={logTimeTask} defaultDate={logTimeDate} loading={savingLog}
          onSubmit={handleSaveLog}
          onClose={() => { setLogTimeTask(undefined); setLogTimeDate(undefined); }} />
      )}
      {showTSModal && (
        <TimesheetModal loading={savingTS} freeHours={metrics.freeH}
          onSubmit={handleCreateTS} onClose={() => setShowTSModal(false)} />
      )}
      {rejectingTS && (
        <RejectModal timesheetName={rejectingTS.name} loading={rejectLoading}
          onConfirm={handleRejectTS} onClose={() => setRejectingTS(null)} />
      )}
    </div>
  );
}
