import { DateField } from '@/shared/ui/DateField';
import type { useTaskEditorModel } from '../model/useTaskEditorModel';
import { INP } from '../model/config';

export function TaskSchedule({model}:{model:ReturnType<typeof useTaskEditorModel>}){
  const {plannedStart,setPlannedStart,dueDate,setDueDate,estimatedHours,setEstimatedHours,projectStages,stageId}=model;
  const stage=projectStages.find(s=>s.id===stageId);
  const start=stage?.planned_start, end=stage?.planned_end;
  const format=(s?:string)=>s?s.split('-').reverse().join('.'):'—';
  const invalid=plannedStart && dueDate && plannedStart>dueDate;
  const outside=[plannedStart,dueDate].some(d=>d&&((start&&d<start)||(end&&d>end)));
  return <section className="space-y-3 rounded-xl border border-[var(--border-color)] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <strong>План работы</strong>
      {(start||end)&&<small className="text-[var(--text-secondary)]">Этап · {format(start)} – {format(end)}</small>}
    </div>
    <div className="grid gap-3 md:grid-cols-[1fr_1fr_minmax(95px,.65fr)]">
      <div className="min-w-0"><span className="block mb-1.5 text-sm">Начало</span>
        <DateField label="Плановое начало" value={plannedStart} onChange={setPlannedStart}/></div>
      <div className="min-w-0"><span className="block mb-1.5 text-sm">Срок выполнения</span>
        <DateField label="Срок выполнения" value={dueDate} onChange={setDueDate}/></div>
      <label className="min-w-0 text-sm">Оценка, ч
        <input inputMode="decimal" value={estimatedHours.replace('.', ',')} placeholder="Например 1,5"
          onChange={e=>setEstimatedHours(e.target.value.replace('.',','))} className={INP+' mt-1.5 min-w-0'}/></label>
    </div>
    {(invalid||outside)&&<p role="status" className="text-sm text-[var(--priority-critical-text)]">
      {invalid?'Начало позже срока выполнения':'Задача выходит за сроки этапа'}</p>}
  </section>;
}
