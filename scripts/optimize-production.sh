#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT/Backend"

echo "==> Laravel production optimize"
php artisan config:cache
php artisan route:cache
php artisan view:cache
php artisan event:cache

echo "==> Done. Restart PHP-FPM / queue workers if applicable."
