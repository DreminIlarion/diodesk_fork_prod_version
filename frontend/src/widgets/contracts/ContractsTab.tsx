import { useState } from 'react';
import { ActionButton } from '@/shared/ui/ActionButton';
import { Link2, Plus } from 'lucide-react';
import { contractsApi } from '@/entities/api/client';
import { useContractsTabModel } from './model/useContractsTabModel';
import { ContractForm } from './ui/ContractForm';
import { ContractList } from './ui/ContractList';
export { ContractSelect } from './ui/ContractSelect';

// ─── ContractsTab ─────────────────────────────────────────────────────────────
export function ContractsTab(props: Parameters<typeof useContractsTabModel>[0]) {
  const model = useContractsTabModel(props);
  const {
    totalItems, load, projectId, setShowLinkModal, showForm,
    startCreate, fmtDate, showLinkModal, loadingLink, linkOptions
  } = model;

  const [query,search] = useState('');
  const [pending,setPending] = useState(false);
  const [error,setError] = useState('');
  const available = linkOptions.filter(c=>!c.project_ids?.includes(projectId??'') && c.name.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="desk-work work-stack">
    <div className="work-row">
      <h2 className="work-heading">Договоры · {totalItems}</h2>
      {!showForm && !showLinkModal && <div className="flex flex-wrap gap-2">
        {projectId && <button className="work-choice" onClick={()=>{setShowLinkModal(true);search('');setError('')}}><Link2 size={16}/>Привязать договор</button>}
        <ActionButton onClick={startCreate}><Plus size={16}/>Новый договор</ActionButton>
      </div>}
    </div>
    {showForm ? <ContractForm model={model}/> : showLinkModal && projectId ?
      <div className="work-panel work-stack">
        <div className="work-row"><strong>Договоры контрагента</strong>
          <button disabled={pending} className="work-choice" onClick={()=>setShowLinkModal(false)}>Отмена</button>
        </div>
        <input type="search" className="work-input" value={query} onChange={e=>search(e.target.value)} placeholder="Найти по названию" aria-label="Поиск договора"/>
        {error && <p role="alert" className="work-error">{error}</p>}
        {loadingLink?'Загрузка…':model.linkError || (!available.length?'Подходящих договоров нет':available.map(c=>
          <button key={c.id} disabled={pending} className="work-link text-left" onClick={async()=>{
            setPending(true);setError('');
            try {await contractsApi.linkProject(c.id,projectId);setShowLinkModal(false);await load()}
            catch {setError('Не удалось привязать договор. Повторите попытку.')}
            finally {setPending(false)}
          }}><span>{c.name}<small className="block work-muted">{fmtDate(c.date_start)} · {c.status}</small></span><Link2 size={16}/>Привязать</button>))}
      </div> : <ContractList model={model}/>}
  </section>;
}
