export function TableHeader({showAssigneeCol}:{showAssigneeCol:boolean}) {
  return <div className="tl-grid tl-head" data-people={showAssigneeCol}>
    <span>Заявка</span><span className="tl-company-head">Контрагент и проект</span>
    {showAssigneeCol && <span>Участники</span>}
    <span>Статус и приоритет</span>
  </div>;
}
