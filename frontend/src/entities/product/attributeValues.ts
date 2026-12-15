const labels: Record<string, Record<string, string>> = {
  environment: { production: 'Рабочая', staging: 'Предпродакшен', development: 'Разработка', test: 'Тестовая' },
  license_type: { cloud: 'Облачная', 'on-premise': 'Локальная', subscription: 'Подписка', perpetual: 'Бессрочная', trial: 'Пробная', freeware: 'Бесплатная' },
  platform: { ios: 'iOS', android: 'Android', 'cross-platform': 'Кроссплатформенное приложение' },
  auth_method: { None: 'Без авторизации', 'API-Key': 'Ключ API', Basic: 'Базовая' },
  versioning_strategy: { path: 'В пути URL', header: 'В заголовке', query: 'В параметрах запроса', none: 'Без версий' },
  architecture: { Universal: 'Универсальная' },
  distribution_method: { Manual: 'Вручную' },
  network_config: { static: 'Статический IP', dhcp: 'DHCP', pppoe: 'PPPoE', 'mac-bound': 'Привязка к MAC-адресу' },
};

export function attributeValue(key: string, value: string) {
  return labels[key]?.[value] ?? value;
}
