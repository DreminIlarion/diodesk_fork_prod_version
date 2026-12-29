import { useTheme } from '@/shared/theme/ThemeContext';
import { singleLine } from '@/shared/lib/displayText';
import { accountRoles } from './navigation';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Link, useNavigate } from 'react-router-dom';
import { Sun, Moon, ChevronDown, CircleHelp, LogOut, User } from 'lucide-react';
import { useAuthStore } from '@/entities/session/model/authStore';

export function AccountMenu() {
  const {user,logout} = useAuthStore();
  const {theme,toggleTheme} = useTheme();
  const navigate = useNavigate();
  const name = singleLine(user?.full_name || user?.username || user?.email || 'Пользователь');
  const initials = name.trim().split(/\s+/).slice(0,2).map(part => part[0]).join('').toUpperCase();
  const getRoleLabel = (roles: string[] | undefined) => {
    if (!roles || roles.length === 0) return 'Пользователь';
    const labels: Record<string, string> = {
      customer: 'Клиент', customer_admin: 'Админ клиента',
      support_agent: 'Агент поддержки', support_manager: 'Менеджер',
      executor: 'Исполнитель', admin: 'Администратор',
    };
    return labels[roles[0]] || roles[0];
  };

  return <Menu.Root modal={false}>
    <Menu.Trigger className="shell-account" aria-label="Меню профиля">
      {user?.avatar_url ? <img src={user.avatar_url} alt=""/> : <b>{initials}</b>}
      <span>{name}<small>{getRoleLabel(accountRoles(user))}</small></span><ChevronDown size={16}/>
    </Menu.Trigger>
    <Menu.Portal>
      <Menu.Content className="shell-pop" sideOffset={10} align="end" collisionPadding={10}>
        <Menu.Label>{name}<small>{user?.email}</small></Menu.Label>
        <Menu.Item asChild><Link to="/profile"><User size={18}/>Профиль</Link></Menu.Item>
        <Menu.Item asChild><Link to="/support"><CircleHelp size={18}/>Поддержка</Link></Menu.Item>
        <Menu.Item onSelect={toggleTheme}>
          {theme==='dark'?<><Sun size={18}/>Светлая тема</>:<><Moon size={18}/>Тёмная тема</>}
        </Menu.Item>
        <Menu.Item className="shell-exit" onSelect={() => { logout(); navigate('/login'); }}>
          <LogOut size={18}/>Выйти
        </Menu.Item>
      </Menu.Content>
    </Menu.Portal>
  </Menu.Root>;
}
