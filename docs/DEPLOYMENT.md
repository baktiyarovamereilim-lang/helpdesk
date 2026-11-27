# Руководство по развертыванию в продакшн — ALIAS DESK

В данном руководстве описаны способы развертывания платформы **ALIAS DESK** на корпоративном сервере компании **Alias-Soft**.

---

## Вариант 1: Развертывание через Docker и Docker Compose (Рекомендуемый)

В корне проекта может быть создан файл `docker-compose.yml`:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    restart: always
    environment:
      POSTGRES_USER: alias_user
      POSTGRES_PASSWORD: StrongProductionPassword2026!
      POSTGRES_DB: alias_desk
    volumes:
      - pgdata:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    restart: always
    environment:
      PORT: 5000
      NODE_ENV: production
      DATABASE_URL: postgresql://alias_user:StrongProductionPassword2026!@postgres:5432/alias_desk?schema=public
      JWT_SECRET: ProductionJwtSecretKeyForAliasDesk2026
      FRONTEND_URL: https://desk.alias-soft.kz
    volumes:
      - uploads_data:/app/uploads
    depends_on:
      - postgres
    ports:
      - "5000:5000"

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    restart: always
    ports:
      - "80:80"
      - "443:443"
    depends_on:
      - backend

volumes:
  pgdata:
  uploads_data:
```

Запуск контейнеров:
```bash
docker compose up -d --build
```

---

## Вариант 2: Традиционное развертывание на Linux VPS (Ubuntu / Debian)

### 1. Подготовка сервера
```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y nodejs npm postgresql nginx git certbot python3-certbot-nginx
sudo npm install -g pm2
```

### 2. Сборка проекта
```bash
git clone https://github.com/your-username/alias-desk.git /var/www/alias-desk
cd /var/www/alias-desk

# Установка зависимостей и сборка
npm --prefix backend install
npm --prefix backend run build
npm --prefix frontend install
npm --prefix frontend run build
```

### 3. Запуск бэкенда через PM2
```bash
cd /var/www/alias-desk/backend
pm2 start dist/server.js --name "alias-desk-api"
pm2 save
pm2 startup
```

### 4. Конфигурация Nginx
Создайте файл `/etc/nginx/sites-available/alias-desk`:

```nginx
server {
    server_name desk.alias-soft.kz;

    # Статические файлы фронтенда
    location / {
        root /var/www/alias-desk/frontend/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Проксирование REST API на Express
    location /api/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    # Проксирование WebSocket (Socket.IO)
    location /socket.io/ {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }

    # Раздача вложений
    location /uploads/ {
        proxy_pass http://localhost:5000;
    }
}
```

Активация сайта и получение бесплатного SSL-сертификата:
```bash
sudo ln -s /etc/nginx/sites-available/alias-desk /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
sudo certbot --nginx -d desk.alias-soft.kz
```

---

## 5. PWA (Progressive Web App) на смартфонах

Платформа ALIAS DESK включает манифест `manifest.webmanifest` и адаптирована для экранов 375px — 430px.

Для установки на смартфон:
- **iOS (Safari):** Нажмите кнопку «Поделиться» (Share) → **«На экран "Домой"»** (Add to Home Screen).
- **Android (Chrome):** Нажмите меню «⋮» → **«Установить приложение»** (Install App).
Приложение запустится в полноэкранном режиме с нативным интерфейсом без элементов браузера.
