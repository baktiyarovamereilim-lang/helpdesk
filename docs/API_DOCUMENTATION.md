# Документация REST API и WebSocket — ALIAS DESK

Базовый префикс API: `/api`  
По умолчанию сервер слушает порт `5000` (http://localhost:5000/api).

Все защищённые маршруты требуют передачи заголовка:
```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 1. Аутентификация (`/api/auth`)

### `POST /api/auth/login/code` — Вход клиента по разовому коду (OTP)
Вход по одноразовому коду доступа, выданному администратором. Ограничен Rate Limiting (максимум 10 попыток за 15 минут).
- **Тело запроса:**
  ```json
  {
    "email": "client@astanatrade.kz",
    "code": "<ONE_TIME_CODE>"
  }
  ```
- **Успешный ответ (200 OK):**
  ```json
  {
    "success": true,
    "message": "Вход успешно выполнен",
    "token": "eyJhbGciOi...",
    "user": {
      "id": "uuid",
      "email": "client@astanatrade.kz",
      "fullName": "Ержан Алиев",
      "role": "CLIENT",
      "company": { "id": "c-uuid", "name": "Astana Trade" }
    }
  }
  ```

### `POST /api/auth/login/password` — Вход сотрудников по паролю
- **Тело запроса:**
  ```json
  {
    "email": "admin@example.com",
    "password": "<USER_PASSWORD>"
  }
  ```

### `GET /api/auth/me` — Получение профиля текущей сессии
- Требует заголовок `Authorization`.
- Возвращает пользователя, роль, компанию и статус активного приглашения.

### `POST /api/auth/demo/switch-role` — Быстрое переключение тестовой роли
- **Тело запроса:** `{ "role": "OWNER" | "ADMIN" | "DEVELOPER" | "CLIENT" }`

---

## 2. Заявки на обслуживание (`/api/tickets`)

### `GET /api/tickets` — Список обращений
- **Параметры запроса (Query Params):**
  - `status`: Фильтр по статусу (`NEW`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`)
  - `priority`: Фильтр по приоритету (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`)
  - `category`: Фильтр по категории 1С (`ONEC_ERROR`, `DATABASE_ISSUE`, `UPDATES` и др.)
  - `search`: Строка поиска по номеру (`ALS-1042`), теме или компании
  - `page`, `limit`: Пагинация
- **Правило изоляции (Multi-Tenancy):** Если роль пользователя `CLIENT`, выдаются **только** заявки его собственной компании.

### `GET /api/tickets/:ticketId` — Детали обращения
- Возвращает информацию о заявке, заявителе, назначенном разработчике и сообщения чата.
- **Безопасность:** Для роли `CLIENT` служебные заметки (`isInternal: true`) автоматически удаляются из ответа.

### `POST /api/tickets` — Регистрация новой заявки
- **Тело запроса:**
  ```json
  {
    "title": "Ошибка при закрытии месяца в 1С",
    "description": "Счёт 8110 не закрывается из-за деления на ноль...",
    "category": "ONEC_ERROR",
    "priority": "HIGH",
    "companyId": "uuid"
  }
  ```

### `PATCH /api/tickets/:ticketId/status` — Изменение статуса заявки
- **Тело запроса:** `{ "status": "IN_PROGRESS", "resolutionSummary": "Текст решения" }`

### `PATCH /api/tickets/:ticketId/assign` — Назначение исполнителя
- Доступно: `OWNER`, `ADMIN`.
- **Тело запроса:** `{ "developerId": "uuid" }`

---

## 3. Чат и сообщения (`/api/messages`)

### `GET /api/messages/:ticketId` — История сообщений заявки
- Клиент получает только сообщения с `isInternal: false`.

### `POST /api/messages/:ticketId` — Отправка сообщения в тикет
- **Тело запроса:**
  ```json
  {
    "content": "Текст комментария...",
    "isInternal": false,
    "attachmentIds": ["att-uuid-1"]
  }
  ```
- **Безопасность:** Если запрос отправлен клиентом, параметр `isInternal` принудительно устанавливается в `false`.

---

## 4. Разовые коды доступа (OTP) (`/api/invitations`)
Доступно: `OWNER`, `ADMIN`.

### `GET /api/invitations` — Список кодов и статусы активации
### `POST /api/invitations/generate` — Генерация нового разового кода
- **Тело запроса:** `{ "userId": "client-uuid" }`
- **Ответ:** Содержит открытый код (`plainCode`), который администратор передаёт клиенту, и маску `ALS-****XX` для таблицы.
### `POST /api/invitations/:invitationId/revoke` — Отзыв кода

---

## 5. Вложения и файлы (`/api/attachments`)

### `POST /api/attachments/upload` — Загрузка файла
- `multipart/form-data`, поле `file`.
- Допустимые типы: JPG, PNG, WEBP, PDF, DOCX, XLSX, TXT, ZIP. Ограничение: 15 МБ.
### `GET /api/attachments/:filename` — Скачивание или просмотр файла

---

## 6. Интеллектуальный ассистент ALIAS AI (`/api/ai`)

### `POST /api/ai/chat` — Диалог с ассистентом 1С
- **Тело запроса:** `{ "message": "Как исправить блокировку транзакций в 1С?", "conversationId": "uuid" }`
- **Ответ:** Рекомендации эксперта, ссылки на регламенты и черновик тикета (`suggestedTicketDraft`).

---

## 7. События WebSocket (Socket.IO)

Подключение: `ws://localhost:5000` с передачей JWT токена в `auth.token`.

| Событие | Направление | Описание |
|---|---|---|
| `join_ticket` | Клиент -> Сервер | Подключение к комнате чата заявки `ticket:ALS-1042` |
| `leave_ticket` | Клиент -> Сервер | Выход из комнаты заявки |
| `typing` | Клиент -> Сервер | Индикатор набора текста (`{ ticketId, isTyping }`) |
| `new_message` | Сервер -> Клиент | Новое сообщение в тикете (с фильтрацией внутренних заметок) |
| `STATUS_CHANGED` | Сервер -> Клиент | Изменение статуса заявки |
| `DEVELOPER_ASSIGNED` | Сервер -> Клиент | Назначение разработчика на тикет |
