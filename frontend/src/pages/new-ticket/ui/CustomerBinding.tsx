import { stageStatusLabel } from '../model/config';
import {useQuery} from '@tanstack/react-query';
import {myProjectDirectory} from '@/entities/api/directories';
import {FilterDropdown} from '@/shared/ui/FilterDropdown';
import type {useNewTicketModel} from '../model/useNewTicketModel';

export function CustomerBinding({model:m}:{model:ReturnType<typeof useNewTicketModel>}){
  const projects=useQuery(myProjectDirectory(m.currentUserId));
  const selected=m.selectedProject;
  const available=projects.data?.items??[];
  const options=selected && !available.some(p=>p.id===selected.id) ? [selected,...available] : available;
  function choose(id:string){
    const project=options.find(p=>p.id===id)??null;
    if((selected?.id??'')===id)return;
    m.setTicketViewType('counterparty');
    m.setSelectionType(project?'project':'counterparty');
    m.setSelectedProject(project);
    m.setProjectSearch(project?m.prjName(project):'');
    m.setSelectedStage(null);
    m.setProjectStages([]);
    m.setSelectedCounterparty(m.customerCounterparty);
  }
  return <section className="nt-customer-binding">
    <strong>Проект и этап</strong>
    <p>Если вопрос общий, можно оставить только контрагента.</p>
    {projects.isError?<button type="button" onClick={()=>void projects.refetch()}>Не удалось загрузить проекты · Повторить</button>:
      projects.isPending?<p role="status">Загружаем проекты…</p>:
      options.length?<FilterDropdown label="Выбрать проект" placeholder="Без проекта" searchable
        value={selected?.id??''} options={options.map(p=>({value:p.id,label:p.name,sublabel:p.key}))} onChange={choose}/>:
        <p>У контрагента нет доступных проектов.</p>}
    {selected&&(m.loadingStages?<p>Загружаем этапы…</p>:m.projectStages.length?
      <FilterDropdown label="Выбрать этап" placeholder="Без этапа" searchable
        value={m.selectedStage?.id??''} onChange={id=>m.setSelectedStage(m.projectStages.find(s=>s.id===id)??null)}
        options={m.projectStages.map(s=>({value:s.id,label:s.execution_order+'. '+s.name,sublabel:stageStatusLabel(s.status)}))}/>:
      <p>В проекте пока нет этапов.</p>)}
  </section>;
}
