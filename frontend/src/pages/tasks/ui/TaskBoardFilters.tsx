import { FolderOpen, Ticket, UserCheck, List, LayoutGrid, BarChart3, ArrowUpRight,
  Milestone } from 'lucide-react';
import type { useTasksModel } from '../model/useTasksModel';
import { AsyncDD } from './AsyncDD';
import { SelectDD } from './SelectDD';
import { STAGE_STATUS_LABEL } from '../model/config';

export function TaskBoardFilters({ model }: { model: ReturnType<typeof useTasksModel> }) {
  const {
    ctxTabs, setMode, mode, selP, setFilter, ldProjAsync, selStage, projectStages,
    loadingStages, navigate, selT, setSelTLabel, ticketLabelsRef, ldTicketsAsync,
    selectedTicketNumber, selA, ldAssAsync, umap, setProfileUser, setViewMode, viewMode
  } = model;

  const person = umap.get(selA);
  const open = (path:string)=>navigate(path,{state:{fromTaskBoard:true}});

  return (
    <div className="mb-4 flex-shrink-0 space-y-3">
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[var(--hover-2)] p-1">
          <span className="px-2 text-sm text-[var(--text-secondary)]">Показать</span>
          {ctxTabs.map((t) => {
            const I = t.icon;
            return (
              <button
                key={t.id}
                aria-pressed={mode===t.id}
                onClick={() => setMode(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all ${mode === t.id
                  ? 'bg-[var(--text-primary)] text-[var(--bg-card)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]/80 hover:bg-[var(--hover-2)]'
                  }`}
              >
                <I className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div role="group" aria-label="Вид задач" className="flex max-w-full flex-wrap items-center gap-1 [&>button]:max-sm:px-2 rounded-lg bg-[var(--hover-2)] p-1">
          <button
            aria-pressed={viewMode === 'kanban'}
            onClick={() => setViewMode('kanban')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'kanban'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover-2)]'
              }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Доска
          </button>

          <button
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'list'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover-2)]'
              }`}
          >
            <List className="w-3.5 h-3.5" />
            Список
          </button>

          <button
            type="button"
            aria-pressed={viewMode === 'analytics'}
            onClick={() => setViewMode('analytics')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${viewMode === 'analytics'
              ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm'
              : 'text-[var(--text-secondary)] hover:bg-[var(--hover-2)]'
              }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Аналитика
          </button>
        </div>
      </div>

      {mode === 'project' && (
        <div className="flex flex-wrap gap-3">
          <div className="flex max-w-full items-center gap-1">
            <div className="w-72 min-w-0">
              <AsyncDD value={selP} selectedLabel={model.projectName}
                onChange={v=>setFilter({project_id:v || null,stage_id:null})}
                loadFn={ldProjAsync} countBy={model.staff ? 'project_id' : undefined}
                placeholder="Выберите проект" icon={FolderOpen}/>
            </div>
            {selP && <OpenFilter label="Проект" onClick={()=>open('/projects/'+selP)}/>}
          </div>
          {selP && <div className="flex max-w-full items-center gap-1">
            <div className="w-72 min-w-0">
              <SelectDD value={selStage} stageProject={selP}
                onChange={v=>setFilter({stage_id:v || null})}
                options={projectStages.map((s:any)=>({
                  value:s.id, label:s.execution_order+'. '+s.name,
                  sublabel:STAGE_STATUS_LABEL[s.status] ?? s.status,
                }))}
                placeholder={loadingStages?'Загрузка...':projectStages.length?'Все этапы':'В проекте нет этапов'}
                icon={Milestone} searchable disabled={loadingStages || !projectStages.length}/>
            </div>
            {selStage && <OpenFilter label="Этап" onClick={()=>open('/projects/'+selP+'/stages?stage_id='+selStage)}/>}
          </div>}
        </div>
      )}
      {mode === 'ticket' && (
        <div className="flex max-w-full items-center gap-1">
          <div className="w-80 min-w-0">
            <AsyncDD value={selT} selectedLabel={model.selTLabel}
              onChange={v=>{
                setFilter({ticket_id:v || null});
                setSelTLabel(v ? ticketLabelsRef.current[v] ?? '' : '');
              }}
              loadFn={ldTicketsAsync} countBy={model.staff ? 'ticket_id' : undefined}
              placeholder="Выберите заявку" icon={Ticket} wide/>
          </div>
          {selT && selectedTicketNumber && <OpenFilter label="Заявка"
            onClick={()=>open('/tickets/'+encodeURIComponent(selectedTicketNumber))}/>}
        </div>
      )}
      {mode === 'assignee' && (
        <div className="flex max-w-full items-center gap-1">
          <div className="w-72 min-w-0">
            <AsyncDD value={selA} selectedLabel={person?.full_name || person?.username || person?.email}
              onChange={v=>setFilter({assignee_id:v || null})}
              loadFn={ldAssAsync} countBy={model.staff ? 'assignee_id' : undefined}
              placeholder="Выберите исполнителя" icon={UserCheck}/>
          </div>
          {person && <OpenFilter label="Профиль" onClick={()=>setProfileUser(person)}/>}
        </div>
      )}
    </div>
  );
}

function OpenFilter({label,onClick}:{label:string;onClick:()=>void}) {
  return <button type="button" onClick={onClick} title={'Открыть · '+label}
    className="inline-flex h-[42px] shrink-0 items-center gap-1 rounded-xl border border-[var(--border-color)] px-2.5 text-sm font-medium hover:bg-[var(--hover-2)] transition-colors">
    {label}<ArrowUpRight size={16}/>
  </button>;
}
