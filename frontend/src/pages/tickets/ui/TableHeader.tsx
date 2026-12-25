export function TableHeader({showAssigneeCol}:{showAssigneeCol:boolean}) {
  return <div className="tl-grid tl-head" data-people={showAssigneeCol}>
    <span>Название заявки</span><span>Контрагент и проект</span>
    {showAssigneeCol && <span>Участники</span>}
    <span>Статус и приоритет</span><span>Создана</span>
  </div>;
}
