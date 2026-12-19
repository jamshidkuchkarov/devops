# devops

Toza Laravel 13 loyihasi — Dokploy'ga **Docker Compose** orqali, nginx va php-fpm alohida konteynerlarda deploy qilish namunasi.

## Tuzilishi

| Servis | Image | Vazifasi |
|---|---|---|
| `web` | `Dockerfile` → `web` target (nginx) | statik fayllarni beradi, PHP so'rovlarni `devops-php:9000` ga uzatadi |
| `php` | `Dockerfile` → `php` target (php-fpm 8.4) | Laravel; ishga tushishda `migrate --force` va `optimize` |
| `db` | `postgres:17-alpine` | ma'lumotlar `db_data` volume'da |

Kod, `vendor/` va `public/build` image ichida build bo'ladi. Bind mount yo'q, host port yo'q — tashqariga faqat Dokploy (Traefik) orqali chiqadi.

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

Tekshirish: `https://sizning-domen.uz/up` → `200`.

## 502 chiqsa

- Domen porti `80` emas → Traefik `web` ga yeta olmaydi.
- `php` konteyneri qayta-qayta yiqilyapti → Dokploy'da `php` servis logini ko'ring (odatda `APP_KEY` yoki DB paroli).
- `DB_PASSWORD` birinchi deploydan keyin o'zgartirilgan → Postgres eski parolni volume'da saqlaydi, `php` ulanolmaydi.

## Lokal sinash

`.env.docker` fayliga `APP_KEY` va `DB_PASSWORD` yozing (fayl gitignore'da), keyin:

```bash
docker compose --env-file .env.docker -f docker-compose.yml -f docker-compose.local.yml up -d --build
# http://localhost:8088
```
