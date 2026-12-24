# Optimistic UI в DIO Desk

Используем React и TanStack Query. После действия пользователя интерфейс сразу показывает ожидаемый результат записи. Сервер проверяет права и бизнес-правила. Когда приходит ответ, фронтенд сохраняет подтверждённые данные или убирает предварительное изменение.

Общий клиент находится в [src/shared/lib/queryClient.ts](src/shared/lib/queryClient.ts#L3). [src/app/main.tsx](src/app/main.tsx#L13) подключает его через QueryClientProvider. Кэширование GET-запросов само по себе не является Optimistic UI.

## 1. Предварительная запись в кэш с откатом

Пример — [прочтение уведомлений](src/entities/notification/model/queries.ts#L35), хук `useMarkNotifications`.

1. В `onMutate` отменяем конкурирующее чтение и сохраняем прежний счётчик и страницы уведомлений.
2. Через `setQueryData` сразу меняем счётчик и видимые строки.
3. В `onError` возвращаем снимок, если пользователь не сменил аккаунт. Показываем ошибку.
4. В `onSuccess` при необходимости запрашиваем страницы непрочитанных заново, поскольку состав страниц мог сдвинуться.

## 2. Предварительное отображение поверх ответа сервера

Пример — [изменение статуса заявки](src/entities/ticket/queries.ts#L19). Хук `useTicketStatus` запускает запись. Хук `usePendingStatuses` через `useMutationState` читает параметры незавершённых операций по ключу `['tickets', 'change-status']`. [Список](src/pages/tickets/model/useTicketResults.ts#L61) использует следующий код.

```ts
const change = changes.find(c => c.id === item.id);
return change ? { ...item, status: change.status as typeof item.status } : item;
```

[Карточка](src/pages/ticket-detail/model/useTicketData.ts#L68) показывает тот же статус. [Счётчики](src/pages/tickets/model/useTicketResults.ts#L141) пересчитываются через `adjustCounts`. После успеха [обработчик](src/entities/ticket/queries.ts#L45) обновляет кэш и помечает связанные запросы устаревшими. При ошибке операция выходит из состояния pending. Её предварительное значение исчезает, а остальные изменения остаются.

## Где ещё работает

| Сценарий | Запись | Что видно до ответа |
|---|---|---|
| Перенос задачи | [useTaskTransitions](src/pages/tasks/model/useTaskTransitions.ts#L32) | [useTaskQueries](src/pages/tasks/model/useTaskQueries.ts#L23) выбирает перенос для текущей доски. [moveCard](src/pages/tasks/model/boardCache.ts#L34) перестраивает колонки. |
| Этап проекта | [useProjectStagesModel](src/pages/project-stages/model/useProjectStagesModel.ts#L95) | [isPending и variables](src/pages/project-stages/model/useProjectStagesModel.ts#L109) подставляют статус или ответственного. |
| Изменение контрагента | [EditCounterpartyModal](src/pages/counterparty-detail/ui/EditCounterpartyModal.tsx#L34) | [useCounterpartyDetailModel](src/pages/counterparty-detail/model/useCounterpartyDetailModel.ts#L20) накладывает изменённые поля на карточку. |
| Создание продукта | [CreateProductPage](src/pages/create-product/CreateProductPage.tsx#L43) | [ProductsPage](src/pages/products/ProductsPage.tsx#L89) показывает [предварительную карточку](src/pages/products/ProductsPage.tsx#L208) во время сохранения. |

При переносе через несколько скрытых статусов сервер выполняет несколько последовательных операций. Если часть уже выполнена, сбой следующего шага не отменяет предыдущие. Доска заново запрашивает фактический статус.

## Как показать на демо

В тестовом окружении включить замедление сети в DevTools → Network. Открыть непрочитанные уведомления и нажать «Прочитать». Счётчик меняется до завершения запроса. Для демонстрации отката заблокировать в DevTools только запрос записи для тестового уведомления, повторить действие и снять блокировку. После ошибки должны восстановиться строка и счётчик.
