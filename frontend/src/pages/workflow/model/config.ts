import { Bell, UserCheck, Mail, MessageSquare, Circle, Timer, Eye, AlertCircle, CheckCircle2,
  Ban, RotateCcw, Clock, Send, FileText, Target, Shield, Bot, Webhook, Database,
  Calendar, Play, Pause, StopCircle, Flag, Tag, Code, Star } from 'lucide-react';
import { type NodeCategory, type ActionType, type WfCondition, type WorkflowData } from './types';

/* ═══════════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════════ */
export const NODE_W = 240;

export const NODE_H = 96;

export const CANVAS_SIZE = 6000;

// Минимальное расстояние перетаскивания (px) чтобы считать действие "drag", а не "click"
export const DRAG_THRESHOLD = 5;

export const CATEGORY_META: Record<NodeCategory, {
    bg: string; border: string; text: string; dot: string; chip: string;
}> = {
    open: { bg: 'bg-blue-500/10', border: 'border-blue-500/30', text: 'text-blue-400', dot: 'bg-blue-400', chip: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
    progress: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400', dot: 'bg-yellow-400', chip: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30' },
    review: { bg: 'bg-violet-500/10', border: 'border-violet-500/30', text: 'text-violet-400', dot: 'bg-violet-400', chip: 'bg-violet-500/15 text-violet-400 border-violet-500/30' },
    done: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', dot: 'bg-emerald-400', chip: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
    cancelled: { bg: 'bg-neutral-500/10', border: 'border-neutral-500/30', text: 'text-neutral-400', dot: 'bg-neutral-400', chip: 'bg-neutral-500/15 text-neutral-400 border-neutral-500/30' },
    custom: { bg: 'bg-orange-500/10', border: 'border-orange-500/30', text: 'text-orange-400', dot: 'bg-orange-400', chip: 'bg-orange-500/15 text-orange-400 border-orange-500/30' },
};

export const CATEGORY_LABELS: Record<NodeCategory, string> = {
    open: 'Начальный', progress: 'В работе', review: 'Проверка',
    done: 'Завершён', cancelled: 'Отменён', custom: 'Другой',
};

export const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
    circle: Circle, timer: Timer, eye: Eye, alert: AlertCircle,
    check: CheckCircle2, ban: Ban, rotate: RotateCcw, clock: Clock,
    play: Play, pause: Pause, stop: StopCircle, target: Target,
    flag: Flag, star: Star, shield: Shield,
};

export const ACTION_META: Record<ActionType, {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    color: string;
    fields: { key: string; label: string; type: 'text' | 'select' | 'textarea'; options?: string[] }[];
}> = {
    notify_email: {
        icon: Mail, label: 'Email-уведомление', color: 'text-blue-400',
        fields: [
            { key: 'to', label: 'Кому', type: 'select', options: ['Исполнитель', 'Автор', 'Ревьюер', 'Все участники'] },
            { key: 'subject', label: 'Тема', type: 'text' },
            { key: 'body', label: 'Тело письма', type: 'textarea' },
        ],
    },
    notify_telegram: {
        icon: Send, label: 'Telegram-уведомление', color: 'text-sky-400',
        fields: [
            { key: 'to', label: 'Кому', type: 'select', options: ['Исполнитель', 'Автор', 'Ревьюер', 'Канал'] },
            { key: 'message', label: 'Сообщение', type: 'textarea' },
        ],
    },
    notify_push: {
        icon: Bell, label: 'Push-уведомление', color: 'text-amber-400',
        fields: [
            { key: 'to', label: 'Кому', type: 'select', options: ['Исполнитель', 'Автор', 'Все участники'] },
            { key: 'title', label: 'Заголовок', type: 'text' },
        ],
    },
    change_assignee: {
        icon: UserCheck, label: 'Сменить исполнителя', color: 'text-violet-400',
        fields: [
            { key: 'assignee', label: 'Назначить', type: 'select', options: ['Автор задачи', 'Руководитель', 'Следующий в очереди', 'Ревьюер'] },
        ],
    },
    create_subtask: {
        icon: FileText, label: 'Создать подзадачу', color: 'text-emerald-400',
        fields: [
            { key: 'title', label: 'Название', type: 'text' },
            { key: 'template', label: 'Шаблон', type: 'select', options: ['Без шаблона', 'Баг-репорт', 'Фича', 'Тестирование'] },
        ],
    },
    set_priority: {
        icon: Flag, label: 'Установить приоритет', color: 'text-orange-400',
        fields: [
            { key: 'priority', label: 'Приоритет', type: 'select', options: ['Низкий', 'Средний', 'Высокий', 'Критический'] },
        ],
    },
    run_webhook: {
        icon: Webhook, label: 'Вызвать webhook', color: 'text-pink-400',
        fields: [
            { key: 'url', label: 'URL', type: 'text' },
            { key: 'method', label: 'Метод', type: 'select', options: ['POST', 'GET', 'PUT'] },
            { key: 'payload', label: 'Payload (JSON)', type: 'textarea' },
        ],
    },
    send_template: {
        icon: MessageSquare, label: 'Отправить шаблон', color: 'text-teal-400',
        fields: [
            { key: 'template', label: 'Шаблон', type: 'select', options: ['Задача принята', 'Задача отклонена', 'Срок подходит', 'Срок истёк'] },
        ],
    },
    log_event: {
        icon: Database, label: 'Логировать событие', color: 'text-neutral-400',
        fields: [
            { key: 'level', label: 'Уровень', type: 'select', options: ['info', 'warning', 'error'] },
            { key: 'message', label: 'Сообщение', type: 'text' },
        ],
    },
    auto_assign: {
        icon: Bot, label: 'Авто-назначение', color: 'text-cyan-400',
        fields: [
            { key: 'strategy', label: 'Стратегия', type: 'select', options: ['Round-robin', 'По нагрузке', 'По навыкам', 'Случайный'] },
        ],
    },
    set_deadline: {
        icon: Calendar, label: 'Установить срок', color: 'text-rose-400',
        fields: [
            { key: 'offset', label: 'Через (дней)', type: 'text' },
            { key: 'notify', label: 'Уведомить за', type: 'select', options: ['1 день', '2 дня', '3 дня', '1 неделю'] },
        ],
    },
};

export const CONDITION_META: Record<WfCondition['type'], {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    color: string;
}> = {
    role: { icon: Shield, label: 'Проверка роли', color: 'text-violet-400' },
    field_required: { icon: Tag, label: 'Обязательные поля', color: 'text-blue-400' },
    custom_check: { icon: Code, label: 'Условный скрипт', color: 'text-orange-400' },
    assignee_set: { icon: UserCheck, label: 'Исполнитель назначен', color: 'text-emerald-400' },
};

/* ═══════════════════════════════════════════════════════════════════
   MOCK DATA
   ═══════════════════════════════════════════════════════════════════ */
export const MOCK_WORKFLOWS: WorkflowData[] = [
    {
        id: 'wf-task-default',
        name: 'Жизненный цикл задачи',
        entityKind: 'task',
        description: 'Основной workflow для задач сотрудников',
        isDefault: true,
        updatedAt: '2026-07-28T14:30:00Z',
        nodes: [
            { id: 'n1', label: 'Резерв', category: 'open', color: '#3b82f6', iconKey: 'circle', x: 80, y: 80, isInitial: true, description: 'Задача создана, но не готова к выполнению' },
            { id: 'n2', label: 'Готово к выполнению', category: 'open', color: '#3b82f6', iconKey: 'alert', x: 380, y: 80, description: 'Задача оценена и готова к взятию в работу' },
            { id: 'n3', label: 'В работе', category: 'progress', color: '#eab308', iconKey: 'timer', x: 680, y: 80, description: 'Исполнитель работает над задачей' },
            { id: 'n4', label: 'На проверке', category: 'review', color: '#8b5cf6', iconKey: 'eye', x: 980, y: 80, description: 'Задача отправлена на ревью' },
            { id: 'n5', label: 'На доработку', category: 'custom', color: '#f97316', iconKey: 'alert', x: 980, y: 260, description: 'Ревьюер вернул задачу на доработку' },
            { id: 'n6', label: 'На тестировании', category: 'review', color: '#06b6d4', iconKey: 'check', x: 680, y: 260, description: 'Задача проходит QA' },
            { id: 'n7', label: 'Выполнено', category: 'done', color: '#10b981', iconKey: 'check', x: 380, y: 260, isTerminal: true, description: 'Задача успешно завершена' },
            { id: 'n8', label: 'Отменено', category: 'cancelled', color: '#6b7280', iconKey: 'ban', x: 80, y: 260, isTerminal: true, description: 'Задача отменена' },
        ],
        transitions: [
            { id: 't1', fromId: 'n1', toId: 'n2', label: 'Подготовить', conditions: [{ id: 'c1', type: 'field_required', params: { fields: 'priority,story_points' } }], actions: [{ id: 'a1', type: 'notify_push', label: 'Уведомить о готовности', enabled: true, params: { to: 'Все участники', title: 'Задача готова к выполнению' }, order: 0 }] },
            { id: 't2', fromId: 'n2', toId: 'n3', label: 'Взять в работу', conditions: [{ id: 'c2', type: 'assignee_set', params: {} }], actions: [{ id: 'a2', type: 'notify_telegram', label: 'TG: задача взята', enabled: true, params: { to: 'Автор', message: '{{assignee}} взял задачу {{task_number}}' }, order: 0 }, { id: 'a3', type: 'set_deadline', label: 'Установить дедлайн', enabled: true, params: { offset: '7', notify: '2 дня' }, order: 1 }] },
            { id: 't3', fromId: 'n3', toId: 'n4', label: 'На ревью', conditions: [{ id: 'c3', type: 'field_required', params: { fields: 'description' } }], actions: [{ id: 'a4', type: 'notify_email', label: 'Email ревьюеру', enabled: true, params: { to: 'Ревьюер', subject: 'Задача на ревью', body: 'Проверьте задачу' }, order: 0 }] },
            { id: 't4', fromId: 'n4', toId: 'n6', label: 'Принято → Тесты', conditions: [], actions: [{ id: 'a5', type: 'auto_assign', label: 'Назначить QA', enabled: true, params: { strategy: 'По нагрузке' }, order: 0 }] },
            { id: 't5', fromId: 'n4', toId: 'n5', label: 'На доработку', conditions: [], actions: [{ id: 'a6', type: 'notify_push', label: 'Уведомить исполнителя', enabled: true, params: { to: 'Исполнитель', title: 'Задача возвращена' }, order: 0 }] },
            { id: 't6', fromId: 'n5', toId: 'n3', label: 'Доработать', conditions: [], actions: [] },
            { id: 't7', fromId: 'n6', toId: 'n7', label: 'Тесты пройдены', conditions: [], actions: [{ id: 'a7', type: 'notify_email', label: 'Email автору', enabled: true, params: { to: 'Автор', subject: 'Выполнена', body: 'Готово' }, order: 0 }] },
            { id: 't8', fromId: 'n6', toId: 'n5', label: 'Баг', conditions: [], actions: [] },
            { id: 't9', fromId: 'n1', toId: 'n8', label: 'Отменить', conditions: [{ id: 'c4', type: 'role', params: { role: 'admin,manager' } }], actions: [{ id: 'a10', type: 'log_event', label: 'Лог отмены', enabled: true, params: { level: 'info', message: 'Отменено' }, order: 0 }] },
            { id: 't10', fromId: 'n2', toId: 'n8', label: 'Отменить', conditions: [], actions: [] },
            { id: 't11', fromId: 'n3', toId: 'n7', label: 'Быстро', conditions: [{ id: 'c5', type: 'role', params: { role: 'admin' } }], actions: [] },
        ],
    },
    {
        id: 'wf-ticket-default',
        name: 'Жизненный цикл заявки',
        entityKind: 'ticket',
        description: 'Workflow для обращений',
        isDefault: true,
        updatedAt: '2026-07-25T09:15:00Z',
        nodes: [
            { id: 'tn1', label: 'Новая', category: 'open', color: '#3b82f6', iconKey: 'circle', x: 80, y: 80, isInitial: true },
            { id: 'tn2', label: 'В работе', category: 'progress', color: '#eab308', iconKey: 'timer', x: 380, y: 80 },
            { id: 'tn3', label: 'Ожидание клиента', category: 'custom', color: '#f97316', iconKey: 'clock', x: 680, y: 80 },
            { id: 'tn4', label: 'Решена', category: 'done', color: '#10b981', iconKey: 'check', x: 380, y: 260, isTerminal: true },
            { id: 'tn5', label: 'Закрыта', category: 'done', color: '#10b981', iconKey: 'shield', x: 680, y: 260, isTerminal: true },
            { id: 'tn6', label: 'Отклонена', category: 'cancelled', color: '#6b7280', iconKey: 'ban', x: 80, y: 260, isTerminal: true },
        ],
        transitions: [
            { id: 'tt1', fromId: 'tn1', toId: 'tn2', label: 'Взять', conditions: [{ id: 'tc1', type: 'assignee_set', params: {} }], actions: [{ id: 'ta1', type: 'notify_email', label: 'Email', enabled: true, params: { to: 'Автор', subject: 'Принята', body: 'Взята в работу' }, order: 0 }] },
            { id: 'tt2', fromId: 'tn2', toId: 'tn3', label: 'Ожидание', conditions: [], actions: [] },
            { id: 'tt3', fromId: 'tn3', toId: 'tn2', label: 'Продолжить', conditions: [], actions: [] },
            { id: 'tt4', fromId: 'tn2', toId: 'tn4', label: 'Решить', conditions: [], actions: [] },
            { id: 'tt5', fromId: 'tn4', toId: 'tn5', label: 'Закрыть', conditions: [], actions: [] },
            { id: 'tt6', fromId: 'tn1', toId: 'tn6', label: 'Отклонить', conditions: [{ id: 'tc2', type: 'role', params: { role: 'admin' } }], actions: [] },
        ],
    },
    {
        id: 'wf-task-bugfix',
        name: 'Быстрый баг-фикс',
        entityKind: 'task',
        description: 'Упрощённый workflow',
        isDefault: false,
        updatedAt: '2026-07-20T16:45:00Z',
        nodes: [
            { id: 'bn1', label: 'Буг-репорт', category: 'open', color: '#ef4444', iconKey: 'alert', x: 80, y: 80, isInitial: true },
            { id: 'bn2', label: 'Фикс в процессе', category: 'progress', color: '#eab308', iconKey: 'timer', x: 380, y: 80 },
            { id: 'bn3', label: 'Задеплоено', category: 'done', color: '#10b981', iconKey: 'check', x: 680, y: 80, isTerminal: true },
        ],
        transitions: [
            { id: 'bt1', fromId: 'bn1', toId: 'bn2', label: 'Взять', conditions: [], actions: [{ id: 'ba1', type: 'notify_telegram', label: 'Алерт', enabled: true, params: { to: 'Канал', message: '🔥 Баг взят' }, order: 0 }] },
            { id: 'bt2', fromId: 'bn2', toId: 'bn3', label: 'Задеплоено', conditions: [], actions: [{ id: 'ba2', type: 'notify_telegram', label: 'Деплой', enabled: true, params: { to: 'Канал', message: '✅ Исправлен' }, order: 0 }] },
        ],
    },
];
