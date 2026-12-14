import { Filter } from 'lucide-react';
import { FilterDropdown } from '@/shared/ui/FilterDropdown';
import type { ProjectRole } from '../model/types';
import { ROLE_OPTIONS } from '../model/config';

export function RoleDropdown({ value, onChange }: { value: ProjectRole; onChange: (value: ProjectRole) => void }) {
  return (
    <FilterDropdown
      label={ROLE_OPTIONS[0].label}
      placeholder={ROLE_OPTIONS[0].label}
      icon={<Filter size={16} />}
      value={value === 'all' ? '' : value}
      options={ROLE_OPTIONS.slice(1)}
      onChange={next => onChange(ROLE_OPTIONS.find(role => role.value === next)?.value ?? 'all')}
    />
  );
}
