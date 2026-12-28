# DIO Desk. Проверка разграничения доступа

Объём — существующие модульные тесты локальной сборки. Результат относится к тестам и не подтверждает защищённость всех HTTP-методов. Ориентир — [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html).

## Проверенные правила

| Область | Что подтверждают тесты |
|---|---|
| Заявки | В пяти сценариях просмотра и редактирования обычному клиенту нужна собственная заявка своего контрагента. Администратор клиента может работать с заявками других инициаторов внутри своего контрагента. Участие в проекте не расширяет эти права. |
| Договоры | Для обеих клиентских ролей область ограничена компанией до пагинации. Проверяется отказ при отсутствии компании и при изменении чужого договора. |
| Продукты | Проверены правила привязки и изменения отдельного экземпляра. Они сами по себе не подтверждают разграничение видимости серийных номеров между компаниями. |

## Повторная проверка в Docker

Два последовательных прогона расширенной выборки завершились успешно. В каждом прошли 249 тестов и 23 подтеста, pytest сообщил о пяти предупреждениях. Это не полный набор тестов репозитория и не заключение о безопасности продакшена.

- Тесты заявок и проектов используют TicketAuthZService и ProjectAuthZService. Старые ожидания, связанные с удалёнными методами, заменены матрицами по текущим действиям. Покрытие каждого исторического перехода статуса отдельно не подтверждено.
- Проверены фильтры по компании и инициатору, отсутствие компании, отказ при работе с данными другой компании, назначение сотрудников, архивирование и добавление участников.
- В обоих сервисах комментариев добавлены проверки доступа. Клиенту доступны публичные сообщения в его области видимости. Внутренние сообщения предназначены поддержке и администратору, личные заметки доступны автору. Проверка владельца вложения учитывает видимость комментария и обе формы связи с заявкой.
- Тесты изоляции используют фиктивные данные. Отдельно в интерфейсе Docker проверена загрузка чата под менеджером поддержки, клиентом и администратором клиента. Чтение вернуло HTTP 200. Отправка сообщений и скачивание реальных файлов в эту проверку не входили.
- Регистрационный номер продукта можно пропустить или передать как null. Пустая строка и строка из пробелов отклоняются. Серийный номер привязки проверяется отдельно.

## Остальные направления

| Направление | Проверено | Следующая проверка |
|---|---|---|
| Авторизация | Модульные тесты входа, проверки пароля, срока токена, переноса ролей и компании, отзыва версии сессии. Интеграционные проверки сброса пароля и ограничения входа на PostgreSQL и Redis | Проверить отправку писем на тестовом SMTP-сервере |
| Текст | Тесты допустимых языков, вложенных значений, скрытых символов и размера запроса | Отдельный регрессионный прогон редактора Markdown |
| Файлы | Модель вложения, имя, тип, размер и доступ через комментарий | Проверить срок действия ссылок на целевом S3. Загрузка и скачивание проверены на Moto |
| Секреты | Корневой .env и файлы .env в backend и frontend исключены правилами Git. Значения не выгружались | Проверить процесс ротации и разграничение доступа к секретам среды развёртывания |
| Конфигурация | docker compose config --quiet прошёл. В main.py CORS использует адрес фронтенда из настроек | Подтвердить разрешённый адрес, TLS и заголовки на целевом окружении |
| Зависимости | В Git есть uv.lock и package-lock.json | Контролировать обновления в CI. Проверка версий на известные уязвимости не проводилась |
| Журналирование | LoggingMiddleware устанавливает и сбрасывает контекст запроса, ограничивает длину идентификатора 64 символами | Проверить маскирование чувствительных данных на синтетических событиях, хранение и права чтения журналов |

## Воспроизведение

Из корня репозитория с локальным образом diodesk-backend:local. Стенд использует отдельные PostgreSQL, Redis и S3-эмулятор Moto. Почтовый транспорт заменён тестовой имитацией. Порты не публикуются.

```sh
docker compose -p diodesk-checks -f backend/compose.checks.yaml run --rm -T tests tests/integration/iam/test_password_reset.py tests/integration/iam/test_login_rate_limit.py tests/integration/media tests/unit/tickets/test_customer_scope.py tests/unit/tickets/domain/test_ticket_scopes.py tests/unit/tickets/domain/test_ticket_permissions.py tests/unit/test_contract_access.py tests/unit/projects/test_access_service.py tests/unit/crm/test_product_links.py tests/unit/products/test_service.py tests/unit/media tests/unit/iam/test_security.py tests/unit/iam/test_authentication_credentials.py tests/unit/notifications/test_customer_assignment.py tests/unit/notifications/test_stream.py tests/unit/test_text_guard.py tests/unit/tickets/domain/test_recover_canceled.py tests/unit/tickets/services/test_permanent_delete.py tests/unit/test_task_access.py tests/unit/tickets/services/test_comment_service.py tests/unit/tickets/services/test_reaction_service.py tests/unit/test_comment_scope.py tests/unit/test_api_versions.py --disable-warnings
docker compose -p diodesk-checks -f backend/compose.checks.yaml down
```

Методические материалы OWASP по [загрузке файлов](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html), [управлению секретами](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) и [журналированию](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html).
