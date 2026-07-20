# Production Deployment — Multi-Instance VPS

هذا المشروع يستخدم **GitHub Actions + SSH + systemd** لنشر نفس الكود إلى ثلاث نسخ Production على نفس السيرفر.

عند تنفيذ:

```bash
git push origin main
```

يتم تشغيل GitHub Actions تلقائياً على فرع `main`، ثم ينشر إلى:

```text
/var/www/barber-dordrecht
/var/www/barber-breukelen
/var/www/barber-maarssen
```

كل نسخة يجب أن تحتوي:

```text
backend/
frontend/
```

## Deployment Targets

| Instance | Deploy path | API service | Frontend service | API port | Frontend port |
|---|---|---|---|---:|---:|
| Dordrecht | `/var/www/barber-dordrecht` | `barber-api` | `barber-frontend` | `8000` | `3001` |
| Breukelen | `/var/www/barber-breukelen` | `barber-breukelen-api` | `barber-breukelen-frontend` | `8001` | `3002` |
| Maarssen | `/var/www/barber-maarssen` | `barber-maarssen-api` | `barber-maarssen-frontend` | `8002` | `3003` |

Dordrecht يحتفظ بأسماء الخدمات القديمة (`barber-api`, `barber-frontend`) وبمنفذ الفرونت الحالي `3001` حتى لا ينكسر النشر الحالي.
ملفات systemd في هذا المستودع تضبط `User=root` لأنها تطابق إعداد السيرفر الحالي وملفات `.env` الموجودة عليه. إذا أردت تشغيلها لاحقاً كمستخدم `www-data` أو `deploy`، عدّل ownership وpermissions لكل `.env`, `.venv`, و`uploads/`.

## What GitHub Actions Does

المسار: `.github/workflows/deploy.yml`

- `detect`: يحدد إن كان التغيير داخل `Backend/**` أو `Frontend/**`.
- إذا كان push عادي على `main`، ينشر فقط الجزء الذي تغير.
- إذا شغلت `workflow_dispatch` يدوياً من GitHub، ينشر الـ Backend والـ Frontend معاً.
- `deploy-backend`: يعمل matrix إلى النسخ الثلاثة.
- `deploy-frontend`: يعمل matrix إلى النسخ الثلاثة.
- `verify-production`: بعد نجاح النشر يدخل SSH ويتحقق من `ls`, `systemctl status`, و`curl` للمسارات والخدمات والبورتات الستة.

## Backend Deploy

إذا تغير `Backend/**`، يتم نشر الباكند إلى:

```text
/var/www/barber-dordrecht/backend
/var/www/barber-breukelen/backend
/var/www/barber-maarssen/backend
```

الـ workflow يستخدم `rsync --delete` لتنظيف ملفات الكود القديمة، لكنه يحمي ملفات الإنتاج التالية من الحذف:

```text
.env
.venv/
uploads/
secrets/
*.db
*.db-wal
*.db-shm
*.sqlite
*.sqlite3
*.sqlite3-wal
*.sqlite3-shm
*.db-journal
```

بعد المزامنة:

```bash
python3 -m venv .venv   # إذا لم تكن موجودة
pip install -r requirements.txt
systemctl restart <api-service>
curl http://127.0.0.1:<api-port>/health
```

`requirements.txt` يتضمن مكتبات الترجمة في الداشبورد: `deep-translator` (مجاني) و`google-cloud-translate` (اختياري للوضع الرسمي). يتم تثبيتها تلقائياً عبر `pip install` أعلاه.

## Frontend Deploy

إذا تغير `Frontend/**`، يتم عمل build للفرونت على GitHub:

```bash
npm ci
npm run build
```

المشروع مضبوط كـ Next.js standalone عبر:

```ts
output: "standalone"
```

ثم يتم نشر ناتج الإنتاج فقط إلى:

```text
/var/www/barber-dordrecht/frontend
/var/www/barber-breukelen/frontend
/var/www/barber-maarssen/frontend
```

الذي يتم رفعه هو:

```text
Frontend/.next/standalone/
```

مع نسخ:

```text
.next/static
public
```

لا يتم رفع ملفات التطوير مثل:

```text
.git
.github
Frontend/src
Frontend/node_modules من بيئة التطوير
Frontend/.next cache خارج standalone
```

## GitHub Secrets

المطلوب دائماً:

| Secret | Description |
|---|---|
| `SSH_PRIVATE_KEY` | private key الذي يستخدمه GitHub Actions للدخول إلى السيرفر |
| `SSH_HOST` | IP أو domain السيرفر |
| `SSH_USER` | مستخدم SSH، مثل `root` أو `deploy` |

ترجمة الداشبورد (Services auto-translate):

| Secret | Description |
|---|---|
| `TRANSLATION_PROVIDER` | `free` (افتراضي — بدون دفع) أو `google_cloud` (Google Cloud الرسمي + فوترة) |
| `GOOGLE_CLOUD_PROJECT_ID` | مطلوب مع `google_cloud` — معرّف مشروع GCP |
| `GOOGLE_TRANSLATE_SERVICE_ACCOUNT_JSON` | مطلوب مع `google_cloud` — محتوى ملف JSON كامل لـ service account (ليس مساراً) |

إذا لم تضف `TRANSLATION_PROVIDER`، النشر يضبط `TRANSLATION_PROVIDER=free` على السيرفر. لا حاجة لأسرار Google إذا استخدمت الوضع المجاني.

أسرار قديمة ما زالت مدعومة من أجل Dordrecht:

| Secret | Default/Fallback |
|---|---|
| `BACKEND_SERVICE_NAME` | `barber-api` |
| `FRONTEND_SERVICE_NAME` | `barber-frontend` |
| `API_INTERNAL_URL` | `http://127.0.0.1:8000` |
| `NEXT_PUBLIC_API_URL` | `/api-ingest` |
| `NEXT_PUBLIC_WS_URL` | اختياري |
| `NEXT_PUBLIC_WS_FALLBACK_HOST` | اختياري |
| `NEXT_PUBLIC_BASE_PATH` | اختياري |
| `NEXT_PUBLIC_IMAGE_HOSTS` | اختياري |

لا تحتاج `DEPLOY_PATH` بعد الآن. المسارات الثلاثة ثابتة داخل الـ workflow.

أسرار اختيارية إذا أردت override لكل نسخة:

```text
DORDRECHT_BACKEND_SERVICE_NAME
BREUKELEN_BACKEND_SERVICE_NAME
MAARSSEN_BACKEND_SERVICE_NAME

DORDRECHT_FRONTEND_SERVICE_NAME
BREUKELEN_FRONTEND_SERVICE_NAME
MAARSSEN_FRONTEND_SERVICE_NAME

DORDRECHT_API_INTERNAL_URL
BREUKELEN_API_INTERNAL_URL
MAARSSEN_API_INTERNAL_URL

DORDRECHT_NEXT_PUBLIC_API_URL
BREUKELEN_NEXT_PUBLIC_API_URL
MAARSSEN_NEXT_PUBLIC_API_URL

DORDRECHT_NEXT_PUBLIC_WS_URL
BREUKELEN_NEXT_PUBLIC_WS_URL
MAARSSEN_NEXT_PUBLIC_WS_URL

DORDRECHT_NEXT_PUBLIC_BASE_PATH
BREUKELEN_NEXT_PUBLIC_BASE_PATH
MAARSSEN_NEXT_PUBLIC_BASE_PATH

DORDRECHT_NEXT_PUBLIC_IMAGE_HOSTS
BREUKELEN_NEXT_PUBLIC_IMAGE_HOSTS
MAARSSEN_NEXT_PUBLIC_IMAGE_HOSTS
```

## Required Server Setup Before First Deploy

نفذ هذه الأوامر على السيرفر قبل أول تشغيل للـ workflow.

### 1. Install Packages

```bash
sudo apt update
sudo apt install -y nginx rsync python3-venv python3-pip nodejs curl
```

### 2. Create Directories

```bash
sudo mkdir -p /var/www/barber-dordrecht/backend/uploads/{gallery,services,reviews,logo} /var/www/barber-dordrecht/frontend
sudo mkdir -p /var/www/barber-breukelen/backend/uploads/{gallery,services,reviews,logo} /var/www/barber-breukelen/frontend
sudo mkdir -p /var/www/barber-maarssen/backend/uploads/{gallery,services,reviews,logo} /var/www/barber-maarssen/frontend
sudo chown -R root:root /var/www/barber-dordrecht /var/www/barber-breukelen /var/www/barber-maarssen
sudo chmod -R u+rwX,g+rwX,o-rwx /var/www/barber-dordrecht/backend/uploads /var/www/barber-breukelen/backend/uploads /var/www/barber-maarssen/backend/uploads
```

### 3. Create Backend Environment Files

أنشئ ملف `.env` لكل نسخة:

```bash
sudo nano /var/www/barber-dordrecht/backend/.env
sudo nano /var/www/barber-breukelen/backend/.env
sudo nano /var/www/barber-maarssen/backend/.env
```

كل ملف يجب أن يضبط القيم الخاصة بالنسخة:

```text
DATABASE_URL=...
SECRET_KEY=...
CORS_ORIGINS=...
PUBLIC_BASE_URL=...
UPLOAD_DIR=uploads/gallery
SERVICES_UPLOAD_DIR=uploads/services
REVIEWS_UPLOAD_DIR=uploads/reviews
LOGO_UPLOAD_DIR=uploads/logo
MAX_BOOKINGS_PER_SLOT=3
TRANSLATION_PROVIDER=free
```

للترجمة الرسمية عبر Google Cloud (مدفوع)، اضبط في GitHub Secrets: `TRANSLATION_PROVIDER=google_cloud`, `GOOGLE_CLOUD_PROJECT_ID`, `GOOGLE_TRANSLATE_SERVICE_ACCOUNT_JSON`. الـ workflow ينشئ الملف على السيرفر في `backend/secrets/` ويحدّث `.env` تلقائياً.

إذا كانت النسخ الثلاثة تستخدم قواعد بيانات منفصلة، اجعل `DATABASE_URL` مختلفاً لكل نسخة.

### 4. Install systemd Service Files

من جهازك المحلي، من جذر المشروع، ارفع أمثلة systemd إلى السيرفر:

```bash
scp deploy/systemd/barber-api.service.example root@YOUR_SERVER_IP:/tmp/barber-api.service
scp deploy/systemd/barber-frontend.service.example root@YOUR_SERVER_IP:/tmp/barber-frontend.service
scp deploy/systemd/barber-breukelen-api.service.example root@YOUR_SERVER_IP:/tmp/barber-breukelen-api.service
scp deploy/systemd/barber-breukelen-frontend.service.example root@YOUR_SERVER_IP:/tmp/barber-breukelen-frontend.service
scp deploy/systemd/barber-maarssen-api.service.example root@YOUR_SERVER_IP:/tmp/barber-maarssen-api.service
scp deploy/systemd/barber-maarssen-frontend.service.example root@YOUR_SERVER_IP:/tmp/barber-maarssen-frontend.service
```

ثم على السيرفر:

```bash
sudo mv /tmp/barber-api.service /etc/systemd/system/barber-api.service
sudo mv /tmp/barber-frontend.service /etc/systemd/system/barber-frontend.service
sudo mv /tmp/barber-breukelen-api.service /etc/systemd/system/barber-breukelen-api.service
sudo mv /tmp/barber-breukelen-frontend.service /etc/systemd/system/barber-breukelen-frontend.service
sudo mv /tmp/barber-maarssen-api.service /etc/systemd/system/barber-maarssen-api.service
sudo mv /tmp/barber-maarssen-frontend.service /etc/systemd/system/barber-maarssen-frontend.service
sudo systemctl daemon-reload
sudo systemctl enable barber-api barber-frontend
sudo systemctl enable barber-breukelen-api barber-breukelen-frontend
sudo systemctl enable barber-maarssen-api barber-maarssen-frontend
```

لا تعمل `start` قبل أول deploy، لأن `.venv` و`frontend/server.js` يتم إنشاؤهما أثناء أول نشر.

إذا كان `SSH_USER` ليس `root`، أضف صلاحيات restart بدون password:

```bash
sudo visudo -f /etc/sudoers.d/github-deploy
```

مثال:

```text
deploy ALL=(ALL) NOPASSWD: /bin/systemctl restart barber-api, /bin/systemctl restart barber-frontend, /bin/systemctl restart barber-breukelen-api, /bin/systemctl restart barber-breukelen-frontend, /bin/systemctl restart barber-maarssen-api, /bin/systemctl restart barber-maarssen-frontend
```

## Reverse Proxy

كل نسخة تحتاج domain أو route يوجه إلى port مختلف.

مثال mapping:

```text
dordrecht domain  -> frontend 127.0.0.1:3001, api 127.0.0.1:8000
breukelen domain  -> frontend 127.0.0.1:3002, api 127.0.0.1:8001
maarssen domain   -> frontend 127.0.0.1:3003, api 127.0.0.1:8002
```

إذا كانت كل نسخة على دومين مختلف، غالباً اترك `NEXT_PUBLIC_BASE_PATH` فارغاً لكل النسخ.
إذا كانت النسخ على نفس الدومين بمسارات فرعية مثل `/dordrecht`, `/breukelen`, `/maarssen`، اضبط `NEXT_PUBLIC_BASE_PATH` لكل نسخة عبر secrets المناسبة.

## Triggering Deployment

بعد تجهيز السيرفر وGitHub secrets:

```bash
git add .github/workflows/deploy.yml DEPLOYMENT.md deploy/
git commit -m "deploy multi-instance production"
git push origin main
```

أو شغل يدوياً بعد push:

```bash
gh workflow run "Deploy production" --ref main
```

راقب:

```bash
gh run list --workflow "Deploy production" --limit 5
gh run watch <RUN_ID>
gh run view <RUN_ID> --log
```

داخل logs تأكد أن job باسم `Verify production deployment` نجح، لأنه ينفذ فحص السيرفر النهائي.

## Verification After Deploy

على السيرفر:

```bash
ls -la /var/www/barber-dordrecht
ls -la /var/www/barber-breukelen
ls -la /var/www/barber-maarssen
```

```bash
ls -la /var/www/barber-dordrecht/backend /var/www/barber-dordrecht/frontend
ls -la /var/www/barber-breukelen/backend /var/www/barber-breukelen/frontend
ls -la /var/www/barber-maarssen/backend /var/www/barber-maarssen/frontend
```

```bash
systemctl status barber-api barber-frontend --no-pager
systemctl status barber-breukelen-api barber-breukelen-frontend --no-pager
systemctl status barber-maarssen-api barber-maarssen-frontend --no-pager
```

```bash
journalctl -u barber-api -n 100 --no-pager
journalctl -u barber-frontend -n 100 --no-pager
journalctl -u barber-breukelen-api -n 100 --no-pager
journalctl -u barber-breukelen-frontend -n 100 --no-pager
journalctl -u barber-maarssen-api -n 100 --no-pager
journalctl -u barber-maarssen-frontend -n 100 --no-pager
```

```bash
curl -fsS http://127.0.0.1:8000/health
curl -fsS http://127.0.0.1:8001/health
curl -fsS http://127.0.0.1:8002/health
curl -I http://127.0.0.1:3001
curl -I http://127.0.0.1:3002
curl -I http://127.0.0.1:3003
```

أو إذا رفعت سكربت الفحص إلى السيرفر:

```bash
bash deploy/scripts/check-multi-instance.sh
```
