# LUXE Barber API (Laravel)

Drop-in replacement for the former Python/FastAPI backend. Same routes, auth shape, and static file paths.

## Requirements

- PHP 8.3+
- Composer
- MySQL 8.4 (Laragon)
- Node.js (Frontend only)

## Setup

1. Start **MySQL** from Laragon (Start All).
2. Create database: `CREATE DATABASE barber_admin;`
3. Copy `.env.example` to `.env` and set `APP_KEY` via `php artisan key:generate`.
4. Install dependencies (see note below).
5. Run migrations: `php artisan migrate`
6. Import legacy data (optional): `php artisan app:import-legacy-sqlite`
7. Provision users: `php artisan branch:provision-users`
8. Link storage: `php artisan storage:link`

### Composer vendor note (Windows paths with non-ASCII characters)

If `composer install` fails with permission errors, vendor is installed to `C:/temp/barber-vendor` and linked via junction:

```bat
mklink /J vendor C:\temp\barber-vendor
```

## Run locally

Terminal 1 — HTTP API:

```bash
php artisan serve --port=8000
```

Terminal 2 — WebSocket (admin appointment notifications):

```bash
php artisan ws:serve
```

Frontend `.env.local`:

```
API_INTERNAL_URL=http://127.0.0.1:8000
NEXT_PUBLIC_WS_URL=ws://127.0.0.1:8010
```

## Artisan commands

| Command | Description |
|---------|-------------|
| `app:import-legacy-sqlite` | Import from `_legacy_backup/barber_dev.db` |
| `branch:provision-users` | Create admin + branch staff users |
| `branch:sync-social-links` | Sync canonical social URLs |
| `services:backfill-translations` | Backfill service translations |
| `ws:serve` | Start WebSocket server |

## Default admin login (after provision)

- Username: `admin`
- Password: `Kx9mP2vL8qR4nW7jT5hB3cF6dY1sA0uE`

## Instance branch

Set `INSTANCE_BRANCH_ID` in `.env` to `maarssen`, `dordrecht`, or `breukelen`.
