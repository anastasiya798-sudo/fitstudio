# Деплой FitStudio в облако (Render + PostgreSQL)

Цель: постоянная HTTPS-ссылка вида `https://fitstudio.onrender.com`, которая работает даже при выключенном компьютере. Код менять не нужно — всё уже подготовлено (`render.yaml`, `server/scripts/prepare-deploy.js`).

## Что понадобится

- Аккаунт **GitHub** (бесплатно) — чтобы Render забрал код.
- Аккаунт **Render** (бесплатно) — https://render.com.
- 15–30 минут.

## Шаг 1. Залить код на GitHub

В папке проекта уже инициализирован git-репозиторий. Создайте на GitHub новый **пустой** репозиторий (например, `fitstudio`) и выполните:

```powershell
cd F:\opencode\studio
git remote add origin https://github.com/<ВАШ_ЛОГИН>/fitstudio.git
git push -u origin main
```

Если GitHub просит авторизацию — войдите через браузер или используйте Personal Access Token.

## Шаг 2. Создать Blueprint в Render

1. Render Dashboard → **New → Blueprint**.
2. Подключите GitHub и выберите репозиторий `fitstudio`.
3. Render прочитает `render.yaml` и покажет план: веб-сервис `fitstudio` + база `fitstudio-db`.
4. Нажмите **Apply**.

Render сам:
- поставит зависимости;
- переключит Prisma на PostgreSQL (только в облачной сборке);
- создаст таблицы (`prisma db push`);
- засеет демо-данные;
- запустит сервер.

Первый деплой занимает 3–7 минут.

## Шаг 3. Открыть

Render покажет адрес:

- админка: `https://fitstudio.onrender.com/`
- портал: `https://fitstudio.onrender.com/client`

Вход в админку: `director@studio.ru` / `1234` (демо).

> ⚠️ Бесплатный веб-сервис Render засыпает через 15 минут простоя. Первое открытие после сна занимает 30–60 секунд — это нормально, страница дождётся.
>
> ⚠️ Бесплатная PostgreSQL у Render может иметь ограниченный срок жизни (обычно 30 дней). Для долгой работы создайте бесплатную базу в **Neon** или **Supabase**, скопируйте `DATABASE_URL` и замените переменную окружения в Render → Environment → Redeploy. Данные при этом нужно перенести заранее.

## Шаг 4. Свой домен (потом)

Когда будете готовы перейти на нормальный домен:

1. Купите домен (например, `fitstudio.by`).
2. Render → ваш сервис → **Settings → Custom Domains** → Add `app.fitstudio.by`.
3. У регистратора создайте CNAME `app` → адрес, который покажет Render.
4. HTTPS-сертификат Render выпустит автоматически.

Ссылка `app.fitstudio.by` останется навсегда, даже если потом переедете на другой сервер (достаточно поменять DNS).

## Обновление приложения

```powershell
git add -A
git commit -m "update"
git push
```

Render пересоберёт и перезапустит сервис автоматически.

## Переменные окружения

| Переменная | Назначение |
|---|---|
| `DATABASE_URL` | строка подключения к PostgreSQL (Render подставит сам) |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | секреты подписи токенов (Render генерирует) |
| `ACCESS_TTL` | срок access-токена (15m) |
| `REFRESH_TTL_DAYS` | срок refresh-токена (30 дней) |
| `DEMO_CODE` | демо-код входа клиентов и сотрудников (1234) |
| `CORS_ORIGINS` | необязательно: список origin через запятую |

## Если что-то пошло не так

- **Build failed**: откройте лог Render, чаще всего это `DATABASE_URL` или отсутствующий `prisma` (мы ставим зависимости с `--include=dev`).
- **Приложение открывается, но пусто**: проверьте `Logs` в Render на ошибки Prisma.
- **Данные пропали после редеплоя**: вы всё ещё на SQLite вместо PostgreSQL — проверьте, что `DATABASE_URL` начинается с `postgresql://`.
- **Не пускает вход**: после первого деплоя сид создаёт пользователей; проверьте, что шаг `node src/seed.js` прошёл в логе.
