import { Server, Globe, Smartphone, Monitor, Cpu, Code, HelpCircle } from 'lucide-react';
import { type ProductForm } from './types';

/* ═══════════════════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════════════════ */
export const PRODUCT_CATEGORIES = [
  {
    value: 'ERP',
    label: 'ERP-система',
    description: 'Корпоративные системы',
    icon: Server,
  },
  {
    value: 'WEB',
    label: 'Веб-приложение',
    description: 'Сайты и веб-сервисы',
    icon: Globe,
  },
  {
    value: 'MOBILE',
    label: 'Мобильное приложение',
    description: 'Приложения для смартфонов',
    icon: Smartphone,
  },
  {
    value: 'API',
    label: 'API / Сервис',
    description: 'Интеграции и API',
    icon: Code,
  },
  {
    value: 'DESKTOP',
    label: 'Десктоп-приложение',
    description: 'Программы для компьютеров',
    icon: Monitor,
  },
  {
    value: 'HARDWARE',
    label: 'Оборудование',
    description: 'Серверы и устройства',
    icon: Cpu,
  },
  {
    value: 'OTHER',
    label: 'Прочее',
    description: 'Другие продукты',
    icon: HelpCircle,
  },
] as const;

export const PRODUCT_STATUSES = [
  {
    value: 'active',
    label: 'Активный',
  },
  {
    value: 'beta',
    label: 'Бета',
  },
  {
    value: 'deprecated',
    label: 'Устаревший',
  },
] as const;

export const ATTRIBUTE_LABELS: Record<string, string> = {
  license_type: 'Лицензия',
  environment: 'Среда',
  db_connection_ref: 'Подключение к БД',
  modules_enabled: 'Модули',
  max_concurrent_users: 'Макс. пользователей',
  integration_points: 'Интеграции',
  backup_policy_ref: 'Политика резервного копирования',

  base_url: 'URL',
  admin_url: 'Админ-панель',
  hosting_provider: 'Хостинг',
  tech_stack: 'Технологический стек',
  ssl_expiry_date: 'Срок действия SSL',
  cdn_enabled: 'CDN',
  cms_or_platform: 'Платформа',

  platform: 'Платформа',
  app_store_url: 'App Store',
  google_play_url: 'Google Play',
  min_os_version: 'Минимальная версия ОС',
  sdk_framework: 'Фреймворк',
  push_provider: 'Push-уведомления',

  backend_api_version: 'Версия API',
  swagger_url: 'Swagger',
  auth_method: 'Авторизация',
  rate_limit: 'Ограничение запросов',
  versioning_strategy: 'Версионирование',
  webhook_endpoints: 'Webhooks',
  health_check_url: 'Health Check',
  data_format: 'Формат данных',

  os_compatibility: 'Совместимость с ОС',
  architecture: 'Архитектура',
  default_install_path: 'Путь установки',
  runtime_dependencies: 'Зависимости',
  auto_update_enabled: 'Автообновление',
  distribution_method: 'Способ распространения',

  model_sku: 'Модель',
  firmware_version: 'Версия прошивки',
  network_config: 'Сетевые настройки',
  physical_location: 'Расположение',
  warranty_expiry: 'Гарантия до',
  maintenance_contract_ref: 'Договор обслуживания',
  monitoring_agent: 'Мониторинг',
  serial_prefix_pattern: 'Серийный номер',

  notes: 'Заметки',
  support_group: 'Группа поддержки',
};

export const EMPTY_FORM: ProductForm = {
  name: '',
  vendor: '',
  category: '',
  description: '',
  version: '',
  status: 'active',
  attributes: {},
};

/* ═══════════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════════ */
export const INPUT_CLASS = `
  w-full
  px-4 py-3.5
  rounded-xl
  border border-[var(--border-color)]
  bg-[var(--hover-2)]
  text-base
  text-[var(--text-primary)]
  placeholder:text-[var(--text-primary)]/30
  focus:outline-none
  focus:border-[var(--accent)]/40
  focus:ring-2
  focus:ring-[var(--accent-ring)]
  transition-all
`;

export const LABEL_CLASS = `
  block
  mb-2
  text-sm
  font-medium
  text-[var(--text-primary)]/70
`;
