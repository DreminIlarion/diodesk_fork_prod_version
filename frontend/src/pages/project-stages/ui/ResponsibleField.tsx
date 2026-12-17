import { useState } from 'react';
import { UserRound } from 'lucide-react';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import { ActionButton } from '@/shared/ui/ActionButton';
import type { UsersMap } from '../model/types';

interface Props {
  users: UsersMap;
  value: string;
  busy: boolean;
  onSave?: (id: string | null) => Promise<boolean>;
  onChange?: (id: string) => void;
}

export function ResponsibleField({ users, value, busy, onSave, onChange }: Props) {
  const [draft, setDraft] = useState(value);
  const selected = onSave ? draft : value;
  const options = Object.values(users)
    .sort((a, b) => a.full_name.localeCompare(b.full_name, 'ru'))
    .map(user => ({ value:user.id, label:user.full_name, sublabel:user.email || undefined }));
  if (selected && !users[selected]) options.unshift({ value:selected, label:'Сотрудник недоступен', sublabel:undefined });

  return <fieldset className="st-responsible" disabled={busy}>
    <FilterDropdown label="Назначить ответственного" placeholder="Без ответственного" searchable
      options={options} icon={<UserRound size={17}/>} value={selected} onChange={onChange ?? setDraft}/>
    {onSave && draft !== value && (
      <div className="st-buttons">
        <ActionButton variant="save" onClick={() => onSave(draft || null)}>{busy ? 'Сохраняем…' : !draft ? 'Снять назначение' : value ? 'Заменить' : 'Назначить'}</ActionButton>
        <button className="st-secondary" onClick={() => setDraft(value)}>Отмена</button>
      </div>
    )}
  </fieldset>;
}
