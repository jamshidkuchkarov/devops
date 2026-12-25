# devops

Laravel 13 API (PHP 8.6, Octane + FrankenPHP) va React frontend — Dokploy'ga **Docker Compose** orqali, nginx va PHP alohida konteynerlarda deploy qilinadi.

## Backend va frontend chegarasi

| Qism | Joyi | Vazifasi |
|---|---|---|
| Backend | repo ildizi (Laravel) | faqat JSON API: `/api/v1/...` (`routes/api.php`) va `/up` health check |
| Frontend | `frontend/` (React + TypeScript + Vite) | butun interfeys; backend bilan faqat `/api/v1` orqali gaplashadi (`frontend/src/api/client.ts`) |

Ikkalasi bitta domenda ishlaydi, shuning uchun CORS kerak emas: nginx `/api` ni backend'ga, qolgan hamma yo'lni React'ga beradi.

Frontend Laravel'ga xos hech narsani bilmaydi. Backend'ni keyin boshqa tilga (masalan Go) o'tkazish uchun `docker/nginx/default.conf` da kerakli yo'lni yangi servisga yo'naltirish kifoya — bo'lak-bo'lak, React'ga tegmasdan. Shu sababli:

- API javoblari oddiy JSON bo'lsin, Blade yoki sessiyaga bog'liq sahifa qo'shilmasin.
- Bazada PHP'ga xos format (`serialize`, class nomlari) saqlanmasin.

## Auth

Token asosida (Laravel Sanctum). Token bazada SHA-256 xesh ko'rinishida saqlanadi, 30 kun amal qiladi (`SANCTUM_TOKEN_EXPIRATION`, daqiqada). Frontend uni `localStorage` da saqlab, har so'rovda `Authorization: Bearer <token>` yuboradi.

| Endpoint | Vazifasi |
|---|---|
| `POST /api/v1/auth/register` | hisob yaratadi, `{ data: user, token }` qaytaradi |
| `POST /api/v1/auth/login` | email va parolni tokenga almashtiradi |
| `GET /api/v1/auth/me` | token egasi (token kerak) |
| `POST /api/v1/auth/logout` | shu tokenni bekor qiladi (token kerak) |
| `GET /api/v1/dashboard` | panel bosh sahifasi uchun raqamlar (token kerak) |

`register` va `login` bir IP'dan daqiqasiga 10 ta so'rov bilan cheklangan. Xatolar: `422` — `{ message, errors: { maydon: [..] } }`, `401` — token yo'q yoki yaroqsiz.

## Foydalanuvchilarni boshqarish

Faqat administrator (`users.is_admin`) uchun; qolganlarga `403`. Ro'yxatdan o'tgan hisob oddiy foydalanuvchi bo'ladi, administrator huquqini API orqali faqat boshqa administrator beradi. Birinchi administrator buyruq bilan tayinlanadi (Dokploy'da `php` konteyneri terminalida):

```bash
php artisan app:make-admin ism@example.com          # huquq beradi
php artisan app:make-admin ism@example.com --revoke # qaytarib oladi
```

| Endpoint | Vazifasi |
|---|---|
| `GET /api/v1/users` | ro'yxat, yangilari birinchi; `search` (kamida 3 belgi, ism yoki email), `per_page` (1–100), `cursor` |
| `POST /api/v1/users` | hisob yaratadi: `name`, `email`, `password`, `password_confirmation`, `is_admin` |
| `GET /api/v1/users/{id}` | bitta hisob |
| `PATCH /api/v1/users/{id}` | yuborilgan maydonlarni o'zgartiradi; yangi parol hisobni boshqa qurilmalardan chiqaradi |
| `DELETE /api/v1/users/{id}` | hisobni sessiyalari bilan o'chiradi |

- Sahifalash kursor bilan: keyingi sahifa uchun javobdagi `meta.next_cursor` ni `cursor` ga yuboring. Qatorlar sanalmaydi va `OFFSET` ishlatilmaydi, shuning uchun katta jadvalda ham tez.
- Qidiruv PostgreSQL'ning `pg_trgm` indekslari bilan ishlaydi; 3 belgidan qisqa so'z ularni ishlata olmagani uchun rad etiladi.
- Administrator o'z hisobini o'chira olmaydi va o'z huquqini olib tashlay olmaydi.
- Panel bosh sahifasidagi foydalanuvchilar soni 60 soniyaga keshlanadi.

Yuklama sinovi uchun bazani to'ldirish (500 000 foydalanuvchi, 200 000 token; production bazasida ishlatmang):

```bash
php artisan db:seed --class=LoadTestSeeder --force
```

## Ta'lim (Turon v2 ma'lumotlari)

Panelning "Ta'lim" bo'limi Turon v2 bazasidan sinflar, o'quvchilar, haftalik dars jadvali va kunlik davomatni ko'rsatadi. Faqat o'qiydi, Turon v2 ga hech narsa yozmaydi; faqat administrator ko'radi.

| Endpoint | Vazifasi |
|---|---|
| `GET /api/v1/academic/branches` | filiallar va joriy o'quvchilar soni |
| `GET /api/v1/academic/classes?branch_id=` | filialning faol sinflari |
| `GET /api/v1/academic/classes/{id}` | sinf haqida |
| `GET /api/v1/academic/classes/{id}/students` | sinfdagi o'quvchilar (pasport, manzil, telefon berilmaydi) |
| `GET /api/v1/academic/classes/{id}/schedule?week=YYYY-MM-DD` | o'sha haftaning darslari |
| `GET /api/v1/academic/classes/{id}/attendance?date=YYYY-MM-DD` | kunlik davomat va jami |

Ulanish `TURON_DB_*` o'zgaruvchilari bilan (`HOST`, `PORT`, `DATABASE`, `USERNAME`, `PASSWORD`). Ular bo'sh bo'lsa (masalan staging'da) endpoint'lar `503` qaytaradi. Faqat `SELECT` huquqi bor alohida foydalanuvchi bilan ulaning:

```sql
create role turon_reader login password '...';
grant connect on database turon to turon_reader;
grant usage on schema public to turon_reader;
grant select on all tables in schema public to turon_reader;
alter role turon_reader set default_transaction_read_only = on;
```

Bu bazada bolalarning haqiqiy ma'lumotlari bor: uni internetda ochiq muhitga ulashdan oldin kim ko'ra olishini o'ylab ko'ring.

## Panel

Kirgandan keyin panel ochiladi: yon menyu va sahifalar ro'yxati `frontend/src/lib/navigation.ts` da, umumiy ramka `frontend/src/layouts/PanelLayout.tsx` da. Yangi sahifa qo'shish uchun shu ro'yxatga va `frontend/src/App.tsx` dagi route'larga yozing; `adminOnly` belgisi sahifani faqat administratorga ko'rsatadi.

Frontend'da interfeys shadcn/ui komponentlaridan qurilgan (`frontend/src/components/ui`); yangi komponent: `cd frontend && npx shadcn@latest add <nom>`.

## Tuzilishi

| Servis | Image | Vazifasi |
|---|---|---|
| `web` | `Dockerfile` → `web` target (nginx) | build qilingan React'ni beradi, `/api` va `/up` ni `devops-php:8000` ga proxy qiladi |
| `php` | `Dockerfile` → `php` target (FrankenPHP, PHP 8.6) | Laravel API, **Octane** ustida; ishga tushishda `migrate --force --isolated` va `optimize` |
| `queue` | `php` bilan bir xil image | `queue:work` — navbatdagi job'larni bajaradi |
| `scheduler` | `php` bilan bir xil image | `schedule:work` — rejalashtirilgan buyruqlar (cron o'rniga) |
| `db` | `postgres:17-alpine` | ma'lumotlar `db_data` volume'da |
| `redis` | `redis:8-alpine` | cache, session va queue; `redis_data` volume'da |

PHP kodi, `vendor/` va React build'i image ichida yig'iladi. Bind mount yo'q, host port yo'q — tashqariga faqat Dokploy (Traefik) orqali chiqadi.

Uchta named volume redeploy'dan keyin ham saqlanadi:

- `db_data` — Postgres ma'lumotlari.
- `redis_data` — navbatdagi job'lar va sessiyalar.
- `storage_app` — yuklangan fayllar (`storage/app`). `public` diskdagi fayllar `/storage/...` manzilida nginx orqali beriladi.

Ishga tushish tartibi: `db` va `redis` sog'lom bo'lgach `php` migratsiyani bajaradi; `php` sog'lom bo'lgachgina `web`, `queue` va `scheduler` ko'tariladi.

## Octane

API php-fpm'da emas, Laravel Octane (FrankenPHP) da ishlaydi: ilova bir marta yuklanib xotirada turadi, baza ulanishi ochiq qoladi. Lokal o'lchovda bitta so'rovning server vaqti php-fpm'ga nisbatan 4–6 baravar qisqardi.

- Worker soni: `OCTANE_WORKERS` (standart `auto` — har CPU yadrosiga 2 ta). Har bir worker bitta Postgres ulanishini ushlab turadi.
- Har worker 1000 ta so'rovdan keyin qayta ishga tushadi (`--max-requests`), bu sekin xotira sizishini cheklaydi.
- Kod yozishda: ilova so'rovlar orasida o'chmaydi. Statik xususiyat yoki singleton ichida foydalanuvchiga tegishli ma'lumot saqlamang — u keyingi so'rovga o'tib ketadi.
- Kod o'zgarishi faqat konteyner qayta yaratilganda kuchga kiradi (deploy shuni qiladi).
- Konteyner ichida `artisan` buyruqlarini `www-data` nomidan bajaring: `docker compose exec -u www-data php php artisan ...`.

## Dokploy'ga deploy

1. **Create Service → Compose**, provider: GitHub, shu repo, branch `main`, Compose Path: `./docker-compose.yml`.
2. **Environment** bo'limiga:

   ```
   APP_KEY=base64:...        # php artisan key:generate --show
   APP_URL=https://sizning-domen.uz
   DB_PASSWORD=kuchli-parol
   ```

   `APP_KEY` yoki `DB_PASSWORD` bo'lmasa compose ataylab xato beradi.
3. **Domains → Add Domain**: Service Name `web`, Container Port **`80`**, HTTPS yoqilgan.
4. **Deploy**.

Tekshirish: `https://sizning-domen.uz/up` → `200`, `https://sizning-domen.uz/api/v1/status` → JSON.

## 502 yoki 404 chiqsa

- Deploydan keyin bir necha soniya 404 — `web` hali healthcheck'dan o'tmagan, Traefik uni kutyapti. O'zi o'tib ketadi.
- Domen porti `80` emas → Traefik `web` ga yeta olmaydi.
- Deploy xato bilan tugadi yoki `php` qayta-qayta yiqilyapti → Dokploy'da `php` servis logini ko'ring (odatda `APP_KEY` yoki DB paroli).
- `DB_PASSWORD` birinchi deploydan keyin o'zgartirilgan → Postgres eski parolni volume'da saqlaydi, `php` ulanolmaydi.

## Lokal ishlab chiqish

Ikki terminalda:

```bash
composer run dev                  # Laravel API: http://localhost:8000
npm --prefix frontend run dev     # React: http://localhost:5173
```

Vite `/api` so'rovlarini `http://localhost:8000` ga uzatadi (boshqa manzil uchun `VITE_BACKEND_URL`). Birinchi marta: `composer run setup`.

## Docker'da lokal sinash

```bash
cp .env.docker.example .env.docker   # APP_KEY va DB_PASSWORD ni to'ldiring (fayl gitignore'da)
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.local.yml up -d --build
# http://localhost:8088
```

## CI

GitHub Actions (`.github/workflows/ci.yml`) har push va pull request'da backend (Pint, testlar), frontend (type check, build) va Docker image build'ini tekshiradi.
