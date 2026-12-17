import { MessageSquare, AlertCircle, Lightbulb } from 'lucide-react';

// =============================================================================
// Constants
// =============================================================================
export const SUPPORT_EMAIL = 'dio.ilarion@mail.ru';

export const MAX_FILES = 10;

export const MAX_FILE_SIZE = 25 * 1024 * 1024;

export const CATEGORIES = [
  {
    value: 'question' as const,
    label: 'Вопрос',
    description: 'Помощь в работе',
    icon: MessageSquare,
  },
  {
    value: 'bug' as const,
    label: 'Ошибка',
    description: 'Что-то не работает',
    icon: AlertCircle,
  },
  {
    value: 'suggestion' as const,
    label: 'Предложение',
    description: 'Идея по улучшению',
    icon: Lightbulb,
  },
];

export const STAFF_ROLES = [
  'admin',
  'support_agent',
  'support_manager',
  'executor',
];
