import { User, Briefcase, HeadphonesIcon, Settings } from 'lucide-react';
import { type RoleOption } from './types';

export const ROLES: RoleOption[] = [
  {
    value: 'customer',
    label: 'Клиент',
    desc: 'Создаёт и отслеживает заявки',
    icon: <User className="w-5 h-5" />,
    group: 'client',
  },
  {
    value: 'customer_admin',
    label: 'Администратор клиента',
    desc: 'Управляет заявками и сотрудниками контрагента',
    icon: <Briefcase className="w-5 h-5" />,
    group: 'client',
  },
  {
    value: 'support_agent',
    label: 'Агент поддержки',
    desc: 'Обрабатывает входящие заявки',
    icon: <HeadphonesIcon className="w-5 h-5" />,
    group: 'staff',
  },
  {
    value: 'support_manager',
    label: 'Менеджер поддержки',
    desc: 'Управляет командой и распределяет задачи',
    icon: <Settings className="w-5 h-5" />,
    group: 'staff',
  },
];
