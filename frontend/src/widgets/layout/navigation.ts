import { canViewTasks } from '@/entities/session/model/taskAccess';
import type { User as DeskUser } from '@/entities/types';
import { ChartNoAxesCombined, Bell, Building2, CheckSquare, CircleHelp, FolderOpen, LayoutDashboard,
  Package, Star, Ticket, User, UserPlus, type LucideIcon } from 'lucide-react';

type Entry = { to:string; label:string; icon:LucideIcon; group:string; staff?:boolean; customer?:boolean };

const entries: Entry[] = [
  {group:'Работа', to:'/dashboard', label:'Главная', icon:LayoutDashboard},
  {group:'Работа', to:'/tickets', label:'Заявки', icon:Ticket},
  {group:'Работа', to:'/projects', label:'Проекты', icon:FolderOpen},
  {group:'Работа', to:'/tasks', label:'Задачи', icon:CheckSquare, staff:true},
  {group:'Результаты', to:'/analytics', label:'Аналитика', icon:ChartNoAxesCombined},
  {group:'Результаты', to:'/feedbacks', label:'Отзывы', icon:Star},
  {group:'Управление', to:'/counterparties', label:'Контрагенты', icon:Building2, customer:false},
  {group:'Работа', to:'/my-company', label:'Мой контрагент', icon:Building2, customer:true},
  {group:'Управление', to:'/products', label:'Продукты', icon:Package, staff:true},
  {group:'Управление', to:'/invitations', label:'Приглашения', icon:UserPlus, staff:true},
  {group:'Личное', to:'/notifications', label:'Уведомления', icon:Bell},
  {group:'Личное', to:'/profile', label:'Профиль', icon:User},
  {group:'Личное', to:'/support', label:'Поддержка', icon:CircleHelp},
];

export function accountRoles(user: DeskUser | null): string[] {
  if (!user) return [];
  if ('roles' in user && Array.isArray(user.roles)) return user.roles;
  return user.role ? [user.role] : [];
}

export function navigation(user: DeskUser | null) {
  const roles = accountRoles(user);
  const customer = roles.some(r => ['customer','customer_admin'].includes(r));
  const staff = roles.some(r => ['support_agent','support_manager','executor','admin'].includes(r));
  return entries.filter(item => item.to === '/tasks' ? canViewTasks(user) : (!item.staff || staff) && (item.customer === undefined || item.customer === customer));
}
