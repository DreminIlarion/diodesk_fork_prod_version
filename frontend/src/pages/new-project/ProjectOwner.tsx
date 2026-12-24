import { directories } from '@/entities/api/directories';
import { useEffect, useState } from 'react';
import { Crown } from 'lucide-react';
import type { SimpleUser, User } from '@/entities/types';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';

interface Props {
  creator: User;
  value: string;
  onChange: (id: string) => void;
}

export function ProjectOwner({ creator, value, onChange }: Props) {
  const [people, setPeople] = useState<SimpleUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const creatorId = creator.id || creator.user_id;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    directories.users().then(({ items }) => {
      if (active) setPeople(items.filter(person => person.is_active !== false));
    }).catch(() => {
      if (active) setFailed(true);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [retry]);

  const options = [creator, ...people.filter(person => person.id !== creatorId)].map(person => ({
    value: person.id || creatorId,
    label: person.full_name?.trim() || person.username || person.email,
    sublabel: [person === creator && 'Вы', person.email].filter(Boolean).join(' · '),
  }));

  return (
    <div className="np-owner">
      <h2>Владелец проекта</h2>
      <FilterDropdown label="Владелец проекта" placeholder="Назначить себя" icon={<Crown size={17}/>}
        searchable loading={loading} options={options} value={value} onChange={id => onChange(id || creatorId)}/>
      {failed ? (
        <small role="alert">Не удалось загрузить список. <button type="button" onClick={() => setRetry(n => n + 1)}>Повторить</button></small>
      ) : <small>{value === creatorId ? 'По умолчанию владелец — вы.' : 'Вы останетесь автором проекта.'}</small>}
    </div>
  );
}
