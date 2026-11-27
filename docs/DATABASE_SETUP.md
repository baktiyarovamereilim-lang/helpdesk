# Руководство по интеграции и эксплуатации базы данных PostgreSQL — ALIAS DESK

В данном документе описывается архитектура базы данных платформы **ALIAS DESK**, порядок запуска локального PostgreSQL в Docker Compose, регламент первого запуска (создание Владельца), резервного копирования (`pg_dump` / `pg_restore`) и безопасного подключения к корпоративной базе данных компании **Alias-Soft**.

---

## 1. Архитектура и Схема Данных

ALIAS DESK использует ORM **Prisma** с реляционной СУБД **PostgreSQL 16**.

Основные сущности схемы (`backend/prisma/schema.prisma`):
- `User`: Учётные записи пользователей 4 ролей (`OWNER`, `ADMIN`, `DEVELOPER`, `CLIENT`). Пароли защищены `bcrypt` (10 раундов соли).
- `Company`: Организации на сопровождении 1С (БИН/ИИН, номер договора, контактные данные, статус `ACTIVE` / `SUSPENDED`).
- `Invitation`: Хранилище разовых кодов доступа (OTP) для клиентов с криптографическим хэшем, маской и сроком действия 24 часа.
- `Ticket`: Заявки на обслуживание 1С (`ALS-XXXX`), привязанные к организации, клиенту и назначенному разработчику.
- `TicketMessage`: Сообщения чата по заявкам с разделением на публичные и внутренние заметки специалистов (`isInternal: Boolean`).
- `Attachment`: Метаданные файлов, дампов 1С, скриншотов ошибок и логов.
- `Notification`: Системные уведомления пользователей.
- `AIConversation` и `AIMessage`: История диалогов с ассистентом ALIAS AI.
- `AIKnowledgeBase`: База знаний по типичным регламентным ошибкам 1С.
- `ActivityLog`: Журнал аудита действий (входы, выпуск кодов, создание сотрудников).
- `SystemSetting`: Конфигурационные параметры платформы.

---

## 2. Локальная база данных в Docker Compose

Платформа ALIAS DESK поставляется с готовым файлом `docker-compose.yml` для автоматического развертывания изолированного контейнера PostgreSQL 16 с постоянным томом (`postgres_data`).

### Запуск контейнера
```bash
docker compose up -d
```

### Проверка статуса и health check
```bash
docker compose ps
# Контейнер: alias_desk_postgres
# Порт: 127.0.0.1:5433 -> 5432 (привязан строго к localhost, не светится наружу)
# Статус: Up (healthy)
```

> [!NOTE]
> В конфигурации по умолчанию используется порт **5433** (`127.0.0.1:5433`), чтобы предотвратить конфликты с системной службой PostgreSQL, если она уже установлена на компьютере разработчика на порту 5432.

### Конфигурация подключения (`backend/.env`)
```ini
POSTGRES_USER=alias_user
POSTGRES_PASSWORD=alias_secure_pwd_2026
POSTGRES_DB=alias_desk
POSTGRES_PORT=5433

DATABASE_URL="postgresql://alias_user:alias_secure_pwd_2026@127.0.0.1:5433/alias_desk?schema=public"
```

### Синхронизация структуры таблиц
```bash
# Из корневой папки:
npm run db:push

# Или создание миграции:
npm run db:migrate
```

---

## 3. Мастер первичной настройки аккаунта Владельца (Owner)

Для защиты коммерческой системы первый аккаунт Владельца создается строго контролируемым образом.

### Вариант А: Через терминал (CLI)
```bash
npm run setup:owner
```
По умолчанию создается:
- Email: `owner@alias-soft.kz`
- Пароль: `OwnerSecure2026!`
- Роль: `OWNER`

Можно передать собственные учетные данные:
```bash
npm.cmd --prefix backend run setup:owner "ceo@alias-soft.kz" "MyStrongPass2026!" "Директор Компании"
```

### Вариант Б: Через веб-интерфейс (Setup Wizard)
Если база данных только что развернута и в ней нет ни одного пользователя с ролью `OWNER`, при открытии сайта ALIAS DESK автоматически открывается **Мастер первичной настройки**:
1. Введите ФИО руководителя, корпоративный email и надежный пароль (минимум 8 знаков).
2. Нажмите «Завершить настройку и войти».
3. Аккаунт Владельца сохранится в PostgreSQL, после чего открытая форма первичной настройки блокируется навсегда.

> [!CAUTION]
> Создание повторного аккаунта Владельца через открытый мастер заблокировано как на уровне API (`GET /api/auth/setup-status` -> `403 Forbidden`), так и в скрипте CLI.

---

## 4. Резервное копирование и Восстановление данных

Все данные контейнера сохраняются в именованном Docker-томе `alias-desk_postgres_data` и выдерживают перезапуск контейнера или компьютера.

### Создание резервной копии (Backup / Dump)

1. **Создание текстового SQL-дампа:**
```bash
docker exec -t alias_desk_postgres pg_dump -U alias_user -d alias_desk > backup_alias_desk_$(date +%Y%m%d).sql
```

2. **Создание бинарного сжатого дампа (`custom` format):**
```bash
docker exec -t alias_desk_postgres pg_dump -U alias_user -F c -d alias_desk > backup_alias_desk_$(date +%Y%m%d).dump
```

### Восстановление из резервной копии (Restore)

1. **Восстановление из текстового SQL-дампа:**
```bash
cat backup_alias_desk.sql | docker exec -i alias_desk_postgres psql -U alias_user -d alias_desk
```

2. **Восстановление из бинарного дампа (`pg_restore`):**
```bash
docker exec -i alias_desk_postgres pg_restore -U alias_user -d alias_desk -c < backup_alias_desk.dump
```

---

## 5. Переключение на внешнюю корпоративную базу данных Alias-Soft

> [!IMPORTANT]
> **ПРАВИЛО БЕЗОПАСНОСТИ:** Никогда не удаляйте и не модифицируйте существующие таблицы компании. Всегда используйте изолированную схему PostgreSQL.

Если компания Alias-Soft переводит ALIAS DESK на корпоративный сервер PostgreSQL:

1. Создайте в целевой базе данных изолированную схему:
```sql
CREATE SCHEMA IF NOT EXISTS alias_desk;
```

2. В файле `backend/.env` измените `DATABASE_URL`, указав схему `alias_desk`:
```ini
DATABASE_URL="postgresql://corp_user:corp_password@db.alias-soft.kz:5432/corp_database?schema=alias_desk"
```

3. Примените схему:
```bash
npm run db:push
```
Prisma создаст все таблицы HelpDesk исключительно внутри схемы `alias_desk`, не затрагивая таблицы 1С, CRM или бухгалтерского учета компании.

4. Запустите скрипт создания владельца:
```bash
npm run setup:owner
```

5. Платформа готова к промышленной эксплуатации на корпоративном сервере.
