const groups: Record<string, [string, string[]][]> = {
  ERP: [
    ['Лицензия и доступ', ['license_type', 'environment', 'max_concurrent_users', 'db_connection_ref']],
    ['Конфигурация', ['modules_enabled', 'integration_points', 'backup_policy_ref']],
  ],
  WEB: [
    ['Размещение', ['base_url', 'admin_url', 'environment', 'hosting_provider']],
    ['Технологии', ['cms_or_platform', 'tech_stack', 'ssl_expiry_date', 'cdn_enabled']],
  ],
  MOBILE: [
    ['Платформа и сборка', ['platform', 'min_os_version', 'sdk_framework', 'backend_api_version']],
    ['Публикация и уведомления', ['app_store_url', 'google_play_url', 'push_provider']],
  ],
  API: [
    ['Подключение', ['base_url', 'swagger_url', 'auth_method', 'data_format']],
    ['Обмен данными', ['versioning_strategy', 'rate_limit', 'health_check_url', 'webhook_endpoints']],
  ],
  DESKTOP: [
    ['Совместимость', ['os_compatibility', 'architecture', 'runtime_dependencies', 'license_type']],
    ['Установка', ['distribution_method', 'default_install_path', 'auto_update_enabled']],
  ],
  HARDWARE: [
    ['Устройство', ['model_sku', 'firmware_version', 'serial_prefix_pattern', 'physical_location']],
    ['Сеть и обслуживание', ['network_config', 'monitoring_agent', 'warranty_expiry', 'maintenance_contract_ref']],
  ],
  OTHER: [['Поддержка', ['support_group', 'notes']]],
};

export function attributeGroups(category: string, keys: string[]) {
  const remaining = new Set(keys);
  const result = (groups[category] ?? []).map(([title, fields]) => ({
    title, fields: fields.filter(key => remaining.delete(key)),
  })).filter(group => group.fields.length);
  if (remaining.size) result.push({ title: 'Другие параметры', fields: [...remaining] });
  return result;
}

export const examples: Record<string, string> = {
  base_url: 'https://example.com', admin_url: 'https://example.com/admin',
  swagger_url: 'https://example.com/docs', hosting_provider: 'Timeweb, Vercel',
  max_concurrent_users: '50', db_connection_ref: 'ID подключения без паролей',
  modules_enabled: 'Склад, CRM', integration_points: 'Почта, банки',
  backup_policy_ref: 'Ссылка или номер задачи', webhook_endpoints: 'https://example.com/events',
  app_store_url: 'https://apps.apple.com/…', google_play_url: 'https://play.google.com/…',
  backend_api_version: '2.0', physical_location: 'Офис 3, стойка А2',
  maintenance_contract_ref: 'Номер или ссылка на договор', serial_prefix_pattern: 'SN-',
  model_sku: 'ThinkPad T14', firmware_version: '1.2.0', support_group: 'Название команды или контакт',
};
