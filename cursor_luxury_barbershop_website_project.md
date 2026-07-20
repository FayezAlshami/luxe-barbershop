# Luxury barbershop website project requirements
_Exported on 4/11/2026 at 17:24:03 GMT+3 from Cursor (3.0.16)_

---

**User**

ليش انت عم تعملي دوكر؟؟ انا مابدي دوكر هل قاعدة البيانات البوست غريس نعملت بالشكل الصحيح حالياً؟؟؟؟


شو الأمور الجاهزة؟

---

**Cursor**

جارٍ التحقق من إعدادات المشروع الحالية لأجيب بدقة.



## ليش Docker؟

**Docker ما هو شرط لتشغيل مشروعك.**  
ملف `docker-compose.yml` موجود كـ **خيار جاهز** لتشغيل PostgreSQL داخل حاوية، بدل ما تثبّت Postgres يدويًا على ويندوز. التطبيق نفسه ما «يعمل Docker»؛ هو فقط يتصل بقاعدة بيانات عبر `DATABASE_URL` في `.env`.

إذا **ما بدك Docker**: تجاهل `docker-compose` بالكامل، وثبّت **PostgreSQL على الجهاز** (أو استخدم استضافة سحابية)، أنشئ قاعدة مثل `barber_admin`، وضع في `.env` سطرًا مثل الموجود في `.env.example`:

`postgresql+psycopg://USER:PASSWORD@localhost:5432/barber_admin`  
مع تطابق المستخدم وكلمة المرور والاسم مع ما عندك فعليًا.

---

## هل PostgreSQL «منعمل بالشكل الصحيح» حالياً؟

من ناحية **الكود**: الإعداد منطقي — SQLAlchemy + `psycopg`، والـ URL بصيغة `postgresql+psycopg://...`، والموديلات متوافقة مع Postgres (وبعد التعديل الأخير مع SQLite أيضًا).

من ناحية **«شغّال عندك»**: هذا يعتمد على **شو مكتوب في `.env` عندك الآن**:
- إذا `DATABASE_URL` يشير لـ **SQLite** (`sqlite:///...`) فأنت **ما عم تستخدم Postgres أصلاً**؛ عم تشتغل على ملف محلي.
- إذا `DATABASE_URL` يشير لـ **Postgres** لازم يكون **خادم Postgres شغّال** على نفس الـ host والمنفذ (عادة `localhost:5432`) وبنفس بيانات الدخول — وإلا نفس أخطاء الاتصال السابقة.

يعني: **التهيئة في المشروع صحيحة كنموذج**؛ «الصحة» عند التشغيل = Postgres فعلاً قائم + `DATABASE_URL` مطابق له.

---

## شو الأمور الجاهزة؟ (باختصار)

| الجزء | الجاهز |
|--------|--------|
| **Backend** | FastAPI، CORS، رفع صور المعرض، JWT تسجيل دخول أدمن، جداول عبر `create_all`، seed لمستخدم أدمن من `.env` |
| **قاعدة البيانات** | يدعم **Postgres** أو **SQLite** حسب `DATABASE_URL` في `database.py` |
| **Docker** | اختياري فقط لتشغيل Postgres محليًا |
| **Frontend** | Next.js، صفحات بلغات، `/[locale]/admin` للدخول، لوحة dashboard، ربط API للمعرض |

**ملخص:** ما في إجبار على Docker؛ إذا بدك Postgres بدون Docker، ثبّت Postgres محليًا واضبط `DATABASE_URL` فقط. إذا بدك أبسط بدون تثبيت Postgres، تبقى على SQLite كما كان يُقترح سابقًا في `.env`.

---

**User**

 بدي تشغل المشروع على قاعدة البوست غريس يلي ساويتها و ليس sqlite3 مابدي تشغل المشروع عن طريق دوكر 
بدي ياك تشغل المشروع الفرونت و الباك و تحل مشكلة ظهور
Could not reach server. Is the API running?

عند محاولة القيام بعملية تسجيل الدخول و التأكد من الكود لضمان عدم وجود اخطاء 

---

**Cursor**

تجهيز الاتصال بـ PostgreSQL المحلي، التحقق من إعدادات الواجهة والـ API، ثم تشغيل الخادمين.



تفعيل PostgreSQL في `.env`، التحقق من الاتصال، تحسين رسالة الخطأ في تسجيل الدخول، وتشغيل الخادمين.



PostgreSQL غير مستمع على المنفذ 5432 في هذه البيئة. نُبقي `DATABASE_URL` على Postgres كما طلبت، ونضيف بروكسي Next.js لتفادي أخطاء CORS/الاتصال من المتصفح، ونحسّن رسائل الخطأ.



إليك ما تم تنفيذه وما الذي تحتاجه على جهازك:

## 1. PostgreSQL بدل SQLite
في `Backend/.env` أصبح **`DATABASE_URL`** يشير إلى Postgres المحلي (نفس كلمة المرور المخزّنة لديك مع المستخدم `postgres` وقاعدة `barber_admin`). سطر SQLite أصبح معطّلاً.

**مهم:** على جهازنا اختبار الاتصال بـ `localhost:5432` **فشل** (لا يوجد شيء يستمع على المنفذ). يعني إما خدمة PostgreSQL غير شغّالة أو المنفذ/كلمة المرور مختلفة عن `.env`.  
بعد أن تشغّل Postgres وتتأكد من إنشاء قاعدة **`barber_admin`** وتطابق **المستخدم وكلمة المرور** مع `DATABASE_URL`، شغّل:

`uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`

## 2. الواجهة ورسالة «Could not reach server»
- **`Frontend/.env.local`**:  
  `NEXT_PUBLIC_API_URL=/api-ingest` و `API_INTERNAL_URL=http://127.0.0.1:8000`  
  طلبات المتصفح تذهب إلى نفس أصل الموقع (`/api-ingest/...`) و**Next يعيد توجيهها** إلى FastAPI، فيقل اعتمادك على CORS بين نطاقات مختلفة.
- **`next.config.ts`**: إضافة **`rewrites`** من `/api-ingest/:path*` إلى `API_INTERNAL_URL`.
- **`src/lib/api/base.ts`**: في المتصفح يُستخدم المسار النسبي؛ في **SSR** يُستخدم `API_INTERNAL_URL` للاتصال المباشر بالـ API.
- **`LoginForm`**: رسالة الخطأ أوضح وتذكّر بتشغيل Postgres ثم Uvicorn.

تم تشغيل **`npm run build`** للواجهة بنجاح.

## 3. الباكند
- توسيع **`CORS_ORIGINS`** الافتراضي بإضافة `http://[::1]:3000` (لمن يفتح الموقع عبر IPv6).
- تحديث **`Backend/README.md`** و **`Backend/.env.example`** ليعكسا Postgres المحلي بدون التركيز على Docker.
- **`Frontend/.env.example`** يوضّح إعداد البروكسي.

## ما الذي تعمله أنت الآن
1. تشغيل **PostgreSQL** من Windows (خدمة *PostgreSQL* أو من أدوات التثبيت).  
2. التأكد من وجود قاعدة **`barber_admin`** وتعديل **`DATABASE_URL`** في `.env` إذا كان المستخدم أو كلمة المرور أو المنفذ مختلفين.  
3. من مجلد **Backend**: تفعيل الـ venv ثم  
   `uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`  
4. من مجلد **Frontend**:  
   `npm run dev`  
5. فتح **`http://localhost:3000`** (أو `/ar/admin`) وتسجيل الدخول بقيم **`ADMIN_SEED_PHONE`** و **`ADMIN_SEED_PASSWORD`** من `.env`.

بدون Postgres شغّال، الـ API لن يقلع وستبقى رسالة فشل الاتصال حتى يعمل Uvicorn بنجاح.

---

**User**


PS C:\Users\ROG STRIX> psql -V
psql (PostgreSQL) 18.2
PS C:\Users\ROG STRIX>
انا في عندي البوست غريس بدي ياك تساويلي قاعدة البيانات بوست غريس و تلغيلي الsqlite التي هي حل مؤقت

---

**Cursor**

إنشاء قاعدة البيانات `barber_admin` وإزالة خيار SQLite من الكود والإعدادات.



تنفيذ إنشاء قاعدة البيانات عبر `psql`، ثم إزالة مسار SQLite من الكود والملفات.



`psql` غير متوفر في بيئة الطرفية هنا. إنشاء سكربت Python يستخدم `psycopg` (موجود في المشروع) لإنشاء القاعدة، وتشغيله.



البيئة هنا لا تصل إلى PostgreSQL على جهازك؛ السكربت جاهز لتشغيله محلياً. نكمل إزالة SQLite وتحديث الملفات.



إليك ما تم تنفيذه:

## 1. إنشاء قاعدة PostgreSQL
أضفت السكربت **`Backend/scripts/ensure_database.py`**: يقرأ `DATABASE_URL` من **`Backend/.env`** ويتصل بقاعدة **`postgres`** ثم ينشئ **`barber_admin`** إن لم تكن موجودة.

**على جهازك** (بعد تشغيل خدمة PostgreSQL):

```powershell
cd "C:\Users\ROG STRIX\Desktop\Progamming\My Projects\WEP\Barber\CoreProject\Backend"
.venv\Scripts\activate
python scripts\ensure_database.py
```

أو يدوياً بـ **psql** (كما عندك):

```sql
CREATE DATABASE barber_admin;
```

تأكد أن **المستخدم وكلمة المرور** في `.env` تطابق ما عرّفته عند تثبيت PostgreSQL (المستخدم `postgres` وكلمة المرور الحالية).

## 2. إلغاء SQLite
- **`app/database.py`**: أصبح يستخدم **PostgreSQL فقط** (بدون فرع `sqlite`).
- **`Backend/.env`**: حذف سطر SQLite التعليقي؛ بقي **`DATABASE_URL`** لـ Postgres فقط.
- **`Backend/.env.example`**: بدون خيار SQLite.
- **`app/main.py`**: رسالة الخطأ تشير إلى تشغيل PostgreSQL + تشغيل `ensure_database.py` بدل Docker/SQLite.
- **`database_connection_info.txt`**: محدّث ليعكس Postgres.
- **`README.md`**: قسم قصير عن **`python scripts/ensure_database.py`**.

> في بيئة Cursor لم يكن بإمكاننا الاتصال بـ Postgres على جهازك، لذلك **شغّل السكربت محلياً** بعد التأكد أن الخدمة تعمل (`psql -U postgres -h localhost -d postgres` ينجح).

## 3. ملف `barber_dev.db`
لم يُعثر على `*.db` داخل `Backend`؛ إن وُجد عندك احذفه يدوياً إن أردت.

بعد إنشاء القاعدة، شغّل **`uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`** من مجلد `Backend` لإنشاء الجداول وتشغيل الـ seed.

---

**User**

C:\Users\ROG STRIX\Desktop\Progamming\My Projects\WEP\Barber\CoreProject\Backend
(.venv) λ python scripts\ensure_database.py
Failed to connect or create database: connection timeout expired
Multiple connection attempts failed. All failures were:
- host: 'localhost', port: 5432, hostaddr: '::1': connection timeout expired
- host: 'localhost', port: 5432, hostaddr: '127.0.0.1': connection timeout expired
Check: PostgreSQL service is running, host/port/user/password in .env match your server.

C:\Users\ROG STRIX\Desktop\Progamming\My Projects\WEP\Barber\CoreProject\Backend
(.venv) λ
C:\Users\ROG STRIX\Desktop\Progamming\My Projects\WEP\Barber\CoreProject\Backend

---

**Cursor**

تحسين السكربت وإضافة تشخيص أوضح. انتهاء مهلة الاتصال يعني عادةً أن خدمة PostgreSQL غير شغّالة أو أنها لا تستمع على المنفذ 5432.



تحسين السكربت بإضافة فحص المنفذ ورسائل توجيه لـ Windows، واستخدام `127.0.0.1` بدل `localhost` لتقليل مشاكل IPv6.



## ماذا يعني الخطأ؟

`connection timeout` على `127.0.0.1` و`::1` يعني في الغالب **لا يوجد خادم PostgreSQL يستمع على المنفذ 5432** (الخدمة متوقفة، أو المنفذ مختلف، أو الجدار الناري يمنع الاتصال). المشكلة ليست من السكربت نفسه بل من **تشغيل PostgreSQL على ويندوز**.

## ما الذي عدّلته في المشروع؟

1. **`scripts/ensure_database.py`**  
   - يتصل بـ **`127.0.0.1`** بدل `localhost` لتقليل مشاكل IPv6.  
   - يفحص أولاً إن كان المنفذ **مفتوحاً** قبل `psycopg`، ويطبع **تعليمات ويندوز** (خدمات، `psql`، المنفذ).

2. **`app/database.py`**  
   - يحوّل `localhost` في `DATABASE_URL` إلى **`127.0.0.1`** لنفس السبب عند تشغيل FastAPI.

3. **`README.md`**  
   - سطر قصير عن **connection timeout** وخدمة ويندوز.

## ماذا تعمل أنت الآن؟

1. **تشغيل خدمة PostgreSQL**  
   - `Win + R` → اكتب `services.msc` → Enter.  
   - ابحث عن خدمة اسمها مثل **`postgresql-x64-18`** (الرقم يختلف حسب الإصدار).  
   - اضغط يمين → **Start** إن كانت متوقفة.

2. **اختبار سريع من الطرفية** (بعد ما تضيف `psql` للـ PATH إن لزم):

```text
psql -U postgres -h 127.0.0.1 -p 5432 -d postgres -c "SELECT 1"
```

إذا طلب كلمة مرور، استخدم كلمة مرور مستخدم `postgres` التي عرّفتها عند التثبيت.  
إذا **فشل الاتصال** قبل طلب كلمة المرور، الخدمة ما زالت غير شغّالة أو المنفذ ليس 5432.

3. **تطابق كلمة المرور مع `.env`**  
   في `.env` عندك كلمة مرور طويلة لمستخدم `postgres`. إذا كلمة مرور `postgres` الحقيقية عندك **غيرها**، إما:
   - تعدّل `DATABASE_URL` في `.env` لتطابق كلمة المرور الفعلية، أو  
   - تنفّذ في `psql` كمسؤول:  
     `ALTER USER postgres PASSWORD '...';`  
     بنفس القيمة الموجودة في `.env`.

4. **إن كان Postgres على منفذ آخر** (مثلاً 5433)، غيّر المنفذ في `DATABASE_URL` ليطابق إعدادك.

بعد أن ينجح `psql`، أعد تشغيل:

```text
python scripts\ensure_database.py
```

---

**User**

Windows PowerShell
Copyright (C) Microsoft Corporation. All rights reserved.

Install the latest PowerShell for new features and improvements! https://aka.ms/PSWindows

PS C:\Windows\system32> Get-Service | Where-Object { $_.Name -like "*postgres*" -or $_.DisplayName -like "*Postgre*" }
PS C:\Windows\system32> where.exe psql
C:\laragon\bin\postgresql\postgresql\bin\psql.exe
PS C:\Windows\system32> psql -U postgres -h 127.0.0.1 -p 5432 -d postgres -c "SELECT 1"
psql: error: connection to server at "127.0.0.1", port 5432 failed: Connection refused (0x0000274D/10061)
        Is the server running on that host and accepting TCP/IP connections?
PS C:\Windows\system32> Get-ChildItem "C:\laragon\bin\postgresql\postgresql\bin" | Where-Object { $_.Name -in @("postgres.exe","pg_ctl.exe") }


    Directory: C:\laragon\bin\postgresql\postgresql\bin


Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
-a----         2/11/2026   1:07 PM         130560 pg_ctl.exe
-a----         2/11/2026   1:07 PM       10229760 postgres.exe


PS C:\Windows\system32> Get-ChildItem "C:\laragon\bin\postgresql\postgresql" -Directory


    Directory: C:\laragon\bin\postgresql\postgresql


Mode                 LastWriteTime         Length Name
----                 -------------         ------ ----
d-----         2/26/2026   1:39 PM                bin
d-----         2/26/2026   1:39 PM                doc
d-----         2/26/2026   1:39 PM                include
d-----         2/26/2026   1:39 PM                lib
d-----         2/11/2026   1:07 PM                pgAdmin 4
d-----         2/26/2026   1:39 PM                share
d-----         2/11/2026   1:07 PM                StackBuilder


PS C:\Windows\system32> Get-ChildItem "C:\laragon" -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -in @("PG_VERSION","postgresql.conf","postmaster.pid") } | Select-Object FullName

FullName
--------
C:\laragon\data\postgresql\PG_VERSION
C:\laragon\data\postgresql\postgresql.conf
C:\laragon\data\postgresql\base\1\PG_VERSION
C:\laragon\data\postgresql\base\16385\PG_VERSION
C:\laragon\data\postgresql\base\4\PG_VERSION
C:\laragon\data\postgresql\base\5\PG_VERSION


PS C:\Windows\system32>


حل المشكلة من جذورها يلي عم تصير بالبوست غريس بدي ياك تحلها بشكل نهائي

---

**Cursor**

Laragon يضم PostgreSQL لكنه لا يسجّل خدمة Windows تلقائياً — لذلك لا يظهر في `Get-Service` ولا يعمل الخادم حتى تشغّله. إضافة سكربت تشغيل موثّق يعتمد على مسارات Laragon الافتراضية.



## جذر المشكلة

مع **Laragon**، PostgreSQL يكون **جاهزاً على القرص** (`C:\laragon\bin\postgresql\...` و`C:\laragon\data\postgresql`) لكنه **لا يُسجَّل كخدمة Windows**، لذلك:

- `Get-Service *postgres*` يعطي **لا شيء**
- الخادم **لا يعمل** حتى تشغّله يدوياً أو من Laragon
- النتيجة: `Connection refused` على المنفذ **5432**

هذا سلوك طبيعي لـ Laragon، وليس خطأ في مشروعك.

## الحل الدائم في المشروع

1. **`Backend/scripts/start_postgres_laragon.ps1`**  
   يشغّل PostgreSQL بـ `pg_ctl` على مجلد البيانات الافتراضي لـ Laragon (`C:\laragon\data\postgresql`).  
   إذا كان Laragon في مسار آخر:

   ```powershell
   $env:LARAGON_ROOT = "D:\laragon"
   powershell -ExecutionPolicy Bypass -File .\scripts\start_postgres_laragon.ps1
   ```

2. **`Backend/scripts/start_postgres_laragon.bat`**  
   يستدعي نفس السكربت من مجلد `Backend`.

3. تحديث **`README.md`**, **`ensure_database.py`** (رسائل المساعدة), و**`database_connection_info.txt`** لشرح فرق Laragon عن مثبت PostgreSQL العادي.

## ماذا تعمل أنت (كل مرة أو تلقائياً)

**الأبسط:** افتح **Laragon** واضغط **Start All** (أو من أيقونة الـ tray: تشغيل PostgreSQL).

**أو من PowerShell** (من مجلد `Backend`):

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start_postgres_laragon.ps1
```

ثم تحقق:

```text
psql -U postgres -h 127.0.0.1 -p 5432 -d postgres -c "SELECT 1"
```

بعدها:

```text
python scripts\ensure_database.py
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**ملاحظة:** كلمة مرور مستخدم `postgres` في Laragon قد تكون **فارغة** أو **`postgres`** وليست نفس القيمة الطويلة في `.env`. إذا رفض `psql` الدخول، عدّل `DATABASE_URL` في `.env` لتطابق كلمة مرور `postgres` الفعلية، أو نفّذ `ALTER USER postgres PASSWORD '...';` لتطابق `.env`.

---

**User**

قم بتشغيل المشروع بشكل مؤقت الباك و الفرونت على SQLite3 

---

**Cursor**

إعادة تفعيل SQLite للباكند مؤقتاً وتحديث `.env`، ثم تشغيل الخادمين.



تم التنفيذ.

## الباكند (SQLite مؤقتاً)
- **`app/database.py`**: دعم مسارين — إذا بدأ `DATABASE_URL` بـ `sqlite` يُستخدم محرك SQLite مع `check_same_thread=False`؛ وإلا يبقى PostgreSQL كما كان.
- **`Backend/.env`**:  
  `DATABASE_URL=sqlite:///./barber_dev.db`  
  وسطر Postgres معطّل بتعليق لتعيده لاحقاً.
- **`main.py`**: رسالة خطأ الاتصال تشير إلى Postgres أو SQLite.

يُنشأ الملف **`Backend/barber_dev.db`** تلقائياً عند التشغيل (موجود في `.gitignore`).

## الفرونت
الواجهة **لا تستخدم قاعدة بيانات**؛ تبقى **`Frontend/.env.local`** كما هي (`/api-ingest` → FastAPI). لا حاجة لتغييرها لأجل SQLite.

## التشغيل
شغّلت لك في الخلفية:
- **API:** `http://127.0.0.1:8000` — تم التحقق من `GET /health` (200).
- **Next.js:** عادة `http://localhost:3000` (راجع نافذة `npm run dev`).

**تسجيل الدخول:** القيم من `.env` — `ADMIN_SEED_PHONE` و `ADMIN_SEED_PASSWORD`.

## العودة لـ PostgreSQL لاحقاً
في `Backend/.env` عطّل سطر SQLite وفعّل سطر `postgresql+psycopg://...`، ثم أعد تشغيل Uvicorn.

---

**User**

قم بحل المشكلة 

---

**Cursor**

التحقق من منطق تسجيل الدخول وقيم `.env` — «Login failed» تعني عادةً استجابة 401 من الـ API.



معالجة المشكلتين المحتملتين: (1) مستخدم قديم في SQLite بكلمة مرور مخزّنة لا تطابق `.env` بعد التبديل إلى SQLite. (2) عدم تطابق تنسيق رقم الهاتف (مسافات/أصفار).



إليك ما كان يحدث وما تم تغييره:

## السبب
1. **ملف SQLite قديم (`barber_dev.db`)** قد يحتوي على مستخدم أُنشئ بكلمة مرور قديمة أو بإعدادات سابقة، بينما **`seed_admin` كان يتخطى المستخدم الموجود** ولا يحدّث كلمة المرور — فيبقى الدخول بالقيم الحالية في `.env` فاشلاً.
2. **اختلاف بسيط في رقم الهاتف** (مسافات، شرطات، أو عدد الأصفار) يمنع مطابقة السجل في القاعدة.
3. رسالة **"Login failed"** كانت تظهر أحياناً لأن **تفاصيل خطأ FastAPI ليست دائماً نصاً** (`detail` قد يكون مصفوفة).

## التعديلات
- **`app/services/auth.py`**: دالة `normalize_phone()` لتوحيد الرقم (إزالة مسافات وشرطات وأقواس)، وتخزين/البحث بالقيمة بعد التطبيع.
- **`app/main.py` — `seed_admin`**: مع **SQLite** فقط، إذا وُجد المستخدم لكن كلمة المرور في `.env` **لا تطابق** الـ hash المخزّن، يتم **تحديث الـ hash** من `.env`. كذلك تصحيح حقل `phone` إذا كان مخزّناً بصيغة غير مطبّعة.
- **`app/routers/auth.py`**: `strip()` على كلمة المرور لتفادي فراغات/أسطر من النسخ.
- **`LoginForm.tsx`**: دالة `formatApiErrorDetail` لعرض رسالة الـ API بوضوح (مثلاً *Invalid phone or password*).

بعد **إعادة تشغيل Uvicorn** جرّب الدخول بـ:
- **الهاتف:** `+31000000000` (مثل `ADMIN_SEED_PHONE` في `.env` — تسعة أصفار بعد `+31`)
- **كلمة المرور:** قيمة `ADMIN_SEED_PASSWORD` من `.env` حرفياً

إذا ما زال هناك شك، احذف **`Backend/barber_dev.db`** مرة واحدة ثم شغّل الـ API من جديد لإعادة إنشاء الجداول والمستخدم من الصفر.

---

**User**

$ cd "c:/Users/ROG STRIX/Desktop/Progamming/My Projects/WEP/Barber/CoreProject/Backend" && .venv/Scripts/uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
INFO:     Will watch for changes in these directories: ['C:\\Users\\ROG STRIX\\Desktop\\Progamming\\My Projects\\WEP\\Barber\\CoreProject\\Backend']
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
INFO:     Started reloader process [22656] using WatchFiles
INFO:     Started server process [34268]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
WARNING:  WatchFiles detected changes in 'app\services\auth.py'. Reloading...

PS C:\Users\ROG STRIX> curl 

---

**Cursor**

هذا السلوك طبيعي.

## ماذا يعني السطر `WatchFiles detected changes ... Reloading`
عند تفعيل **`--reload`**، Uvicorn يعيد تشغيل العملية كلما يُحفظ ملف بايثون (مثل `auth.py`). بعد إعادة التحميل انتظر حتى يظهر مرة أخرى **`Application startup complete`** ثم استمر بالاختبار.

## أمثلة `curl` مفيدة (PowerShell أو Git Bash)

**فحص أن الـ API شغّال:**
```powershell
curl http://127.0.0.1:8000/health
```

**تسجيل دخول (استبدل القيم بما في `.env`):**
```powershell
curl -X POST http://127.0.0.1:8000/auth/login -H "Content-Type: application/json" -d "{\"phone\":\"+31000000000\",\"password\":\"ضع_كلمة_مرور_ADMIN_SEED_PASSWORD_هنا\"}"
```

في **PowerShell 7+** قد تحتاج:
```powershell
Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8000/auth/login -ContentType "application/json" -Body '{"phone":"+31000000000","password":"YOUR_PASSWORD"}'
```

**التوثيق التفاعلي:** افتح في المتصفح `http://127.0.0.1:8000/docs` وجرّب `POST /auth/login` من هناك.

إذا قصدك شيئاً محدداً بعد سطر `curl` الناقص (مثلاً خطأ معيّن)، انسخه كاملاً وسأساعدك عليه.

---

**User**

@c:\Users\ROG STRIX\.cursor\projects\c-Users-ROG-STRIX-Desktop-Progamming-My-Projects-WEP-Barber-CoreProject\terminals\5.txt:15-27 
تممام هو اشتغل بس ليش بالموقع بالفرونت هاد موشغال 
http://localhost:3000/en/admin

---

**Cursor**

التحقق من مسار الواجهة، البروكسي، واتصال تسجيل الدخول.



المشكلة: `src/proxy.ts` يعيد توجيه أي مسار بلا بادئة لغة (مثل `/api-ingest/...`) إلى `/en/...`، فيصبح الطلب `/en/api-ingest/auth/login` ولا يُعاد كتابته إلى FastAPI فيفشل تسجيل الدخول.



## السبب

الواجهة تتصل بالـ API عبر **`/api-ingest/auth/login`** (بروكسي في `next.config`).

ملف **`src/proxy.ts`** كان يعامل أي مسار **بدون** بادئة لغة (`/en`، `/ar`، …) على أنه يحتاج إعادة توجيه، فيحوّل الطلب إلى:

`/en/api-ingest/auth/login`

وهذا المسار **ليس** مسار البروكسي الصحيح، فلا يصل الطلب إلى FastAPI ويظهر فشل تسجيل الدخول رغم أن **`curl` على المنفذ 8000** يعمل.

## التعديل

تم استثناء **`/api-ingest`** من إعادة توجيه اللغة، فيبقى الطلب **`/api-ingest/...`** كما هو فيمرّ على **rewrites** ويُوجَّه إلى `http://127.0.0.1:8000/...`.

## ماذا تعمل أنت

أعد تشغيل **`npm run dev`** للفرونت (أو انتظر إعادة التحميل التلقائي)، ثم جرّب مرة أخرى:

`http://localhost:3000/en/admin`

نفس الرقم وكلمة المرور التي نجحت مع `curl`.

---

**User**

بدي اسلوب احترافي و ابداعي اكتر لرفع الصور 
بدي طريقة اقدر فيها حدد مقاس الصورة و اعرف شكلها قبل ماتنعرض بطريقة شديدة الابداع و بتقنية احترافية
بدي منك ان تجعل لي امكانيات عالية عند رفع الصورة التي اريدها 

---

**Cursor**

مراجعة مكوّن الرفع الحالي وواجهة الـ API لبناء تجربة قصّ ومعاينة احترافية.



إضافة `react-easy-crop` وبناء نافذة «استوديو» للقص، ومعاينات بأشكال مختلفة، ثم ربطها بمسار الرفع الحالي.



إنشاء مكوّن الاستوديو وربطه بالمدير.



تحديث `OurWorkGalleryManager` لدمج الاستوديو وإصلاح شريط التكبير ليكون قابلاً للنقر.



إليك ما تم تنفيذه:

## 1. مكتبة **`react-easy-crop`**
قص احترافي مع تكبير/تصغير وشبكة، مع استيراد **`react-easy-crop.css`**.

## 2. **`GalleryImageStudioModal`** (نافذة «Image studio»)
- **قص تفاعلي** مع شريط **Zoom** (1× → 3×).
- **نِسَب جاهزة:** Free، 1:1، 4:5، 3:2، 16:9، 2:3 (مناسبة لمربعات، بانوراما، عمودي).
- **أقصى حجم للتصدير** (الضلع الأطول): 1200 / 1600 / 1920 / 2560 بكسل.
- **جودة JPEG** (منزلق).
- **Cover / Contain** كما على الموقع العام.
- **معاينة حيّة** بثلاث إطارات: **Square (1:1)**، **Wide (21:9)**، **Portrait (3:4)** — نفس الصورة المقصوصة مع `object-fit` المختار.
- عرض **أبعاد منطقة القص** بالبكسل قبل الرفع.
- زر **Use this image** يولّد **JPEG** بالأبعاد النهائية ويرسله للـ API.

## 3. **`lib/admin/crop-image.ts`**
- رسم القص على **`canvas`** وتصغير حسب `maxLongEdge`.
- اقتراح **alt** من اسم الملف.

## 4. **`OurWorkGalleryManager`**
- زر **Image studio…** يفتح الاستوديو بدل رفع الملف مباشرة.
- بعد التأكيد: يُعبَّأ الملف + الأبعاد + **object-fit**، واقتراح alt إن كان الحقل فارغاً.
- **Adjust crop** لإعادة فتح الاستوديو على نفس الملف.
- **Replace in studio…** لكل صورة قائمة: نفس التجربة ثم **PATCH** بالملف والأبعاد و`object_fit`.

الـ **Backend** لم يُغيَّر؛ ما زال يستقبل `multipart` كما هو.

**الاستخدام:** من لوحة التحكم → **Image studio…** → اضبط القص والمعاينات → **Use this image** → أكمل alt / category / sort → **Upload to gallery**.

---

**User**

عميل اعادة تشغيل للمشروع الفرونت و الباك و مساح الكاش

---

**Cursor**

مسح كاش Next.js وإيقاف أي عمليات على المنافذ 8000 و3000، ثم إعادة تشغيل الباكند والفرونت.



تم تنفيذ التالي:

## مسح الكاش
- حذف مجلد **`Frontend/.next`** (كاش بناء/تطوير Next.js).
- حذف **`Frontend/node_modules/.cache`** إن وُجد.

## إيقاف المنفذين (إن كانا شغّالين)
- إيقاف العمليات على **3000** و**8000** (بدون استخدام اسم المتغير المحجوز `PID` في PowerShell).

## إعادة التشغيل
- **Backend:** `uvicorn` على **`http://0.0.0.0:8000`** — تم التحقق من **`/health`** (يردّ `ok`).
- **Frontend:** `npm run dev` على **`http://0.0.0.0:3000`** (يفتح عادة كـ `http://localhost:3000`).

---

**ملاحظة:** إذا كان عندك سيرفرات قديمة في نوافذ طرفية أخرى يدوياً، أوقفها بـ **Ctrl+C** هناك.  
للمستقبل يمكنك يدوياً مسح الكاش بـ:

```bash
rm -rf Frontend/.next
```

---

**User**

حل المشكلة الصورة يلي عم حاول ارفعها ماعم تظهر بس اضغط Save مابصير اي شي

---

**Cursor**

تتبع مسار PATCH وحفظ الصور وعرضها على الموقع العام.



معالجة مشكلتين محتملتين:
1. PATCH مع `multipart/form-data` قد لا يُمرَّر بشكل صحيح عبر بروكسي Next — نستخدم JSON لتحديث البيانات الوصفية.
2. الصفحة الرئيسية تجلب المعرض مرة واحدة فقط — إعادة الجلب عند العودة و`cache: 'no-store'` لصفحة المعرض.



إليك ما كان يحدث وما تم تغييره:

## 1. زر **Save** «ما بصير شي»
طلب **PATCH** كان يُرسل كـ **`multipart/form-data`** (حتى بدون ملف). مع **بروكسي Next** (`/api-ingest` → FastAPI) هذا النوع من الطلبات غالباً **لا يُمرَّر بشكل صحيح**، فيفشل التحديث بصمت أو يعطي خطأ لا يظهر بوضوح.

**الحل:**
- **`PATCH /admin/gallery/{id}`** أصبح يقبل **JSON فقط** لتحديث (alt, width, height, category, sort, object_fit).
- استبدال الصورة من الاستوديو يمر عبر **`POST /admin/gallery/{id}/replace`** (multipart مع الملف فقط).

الواجهة تستخدم الآن JSON للـ Save، و`POST …/replace` عند **Replace in studio**.

## 2. الصورة **ما تظهر** على الموقع العام
- **`fetchPublicGalleryImages`** كان مع **`revalidate: 60`** فيزيد احتمال بقاء قائمة قديمة.
- قسم **Our Work** في الرئيسية كان يجلب البيانات **مرة واحدة** عند أول تحميل؛ لو رجعت من لوحة التحكم **بدون إعادة تحميل كاملة** لا يُعاد الجلب.

**الحل:**
- جلب المعرض العام بـ **`cache: "no-store"`** (سيرفر ومتصفح).
- صفحة **`/[locale]/gallery`**: **`export const revalidate = 0`** (أصبحت ديناميكية كما في الـ build).
- **GalleryPreview**: إعادة جلب عند **`focus`** للنافذة وعند **`visibilitychange`** إلى مرئي (مثلاً بعد العودة من تبويب الأدمن).

## 3. تجربة أوضح بعد الحفظ
- بعد **Save** ناجح يظهر نص **Saved** لثوانٍ.
- رسائل الخطأ من الـ API تُعرض بشكل أوضح (بما فيها أخطاء التحقق).

---

**ماذا تعمل أنت:** أعد تشغيل **Uvicorn** و**Next**، جرّب **Save** ثم افتح الرئيسية أو **Gallery** (أو ركّز النافذة) لتتحدث الصور.  
تأكد أن **`PUBLIC_BASE_URL`** في `.env` للباكند يطابق عنوان الـ API الذي يفتحه المتصفح (مثلاً `http://127.0.0.1:8000`) حتى تُحمَّل روابط الصور بشكل صحيح.

---

**User**

قمت برفع الصورة التالية و لم تظهر بقسم "GalleryOur Work" لماذا ماهو السبب ؟؟
اريد منك حل هذه المشكلة 

---

**Cursor**

تتبع عرض الصور من الـ API إلى المكوّنات لتحديد سبب الخانة الفارغة.



تطبيق إصلاحين: 1) تعطيل تحسين `next/image` للصور المستضافة على الـ API (مثل Unsplash في الـ lightbox). 2) جعل الخلايا ذات `priority` تظهر دون قصّ كامل بسبب تأثير الـ scroll — إضافة `priority` للخليتين الأوليين في المعاينة.



## السبب

1. **`next/image` والتحسين عن بُعد**  
   روابط الصور من الـ API (مثل `http://127.0.0.1:8000/static/gallery/...`) كانت تُمرَّر لـ `Image` **بدون** `unoptimized`. في هذه الحالة Next يحاول جلب الصورة عبر خادم التحسين، وغالباً يفشل مع عناوين محلية أو يختلف السلوك عن روابط Unsplash، فيظهر إطار فارغ أو صورة لا تُعرض.

2. **تأثير الـ scroll (clip)**  
   الخلية الكبيرة أعلى اليسار أقل تقدّماً في `useScroll`، فتبقى مقصوصة بالكامل (`clip` ≈ 100%) أكثر من بقية الخلايا. لذلك كانت تبدو “فارغة” حتى مع وجود `src` صحيح، بينما الخلايا الأدنى تظهر قبلها.

## ما تم تنفيذه

- في **`CinematicRevealImage`**:  
  - `unoptimized` لأي `src` ليس من Unsplash (نفس فكرة الـ lightbox في `MasonryGrid`).  
  - عند **`priority`**: تعطيل قصّ البداية (`[0, 0]` بدل `[100, 0]`) حتى تظهر الخلايا فوق الطية مباشرة.

- في **`GalleryPreview`**: تفعيل **`priority`** للخليتين الأوليين (بما فيهما مكان صورة الـ API).

- في **`MasonryGrid`**: **`priority`** لأول صورتين في القائمة، وتوحيد شرط الـ lightbox مع `plus.unsplash.com`.

بعد إعادة تحميل الصفحة، يفترض أن تظهر صورتك في **Our Work** وفي **Gallery**. إذا بقيت مشكلة، افتح أدوات المطوّر → **Network** وتأكد أن طلب `.../static/gallery/...` يعيد **200**، وأن **`PUBLIC_BASE_URL`** في `.env` يطابق العنوان الذي يفتحه المتصفح (`localhost` مقابل `127.0.0.1`).

---

**User**

http://localhost:3000/ar/admin/dashboard

بدي الداش بورد تدعم اللغة العربية بطريقة احترافية و اسلوب عرض مميز

---

**Cursor**

استكشاف بنية لوحة التحكم والتوجيه والترجمة الحالية لدعم العربية بشكل احترافي مع RTL وتنسيق مميز.



إضافة قسم `admin` في القواميس، تفعيل خط عربي احترافي، وربط المكوّنات بالترجمة مع تحسين التنسيق في وضع RTL.



إضافة مفتاح `verifying` إلى `admin.shell` في جميع ملفات JSON.



تحديث `OurWorkGalleryManager` و`GalleryImageStudioModal` و`LoginForm` و`AdminLoginPage` والصفحات.



تم تنفيذ الدعم الكامل للعربية في لوحة التحكم مع تحسين العرض. ملخص ما تغيّر:

## الترجمة والمحتوى
- إضافة قسم **`admin`** في `Dictionary` وفي ملفات **`en.json`**, **`ar.json`**, **`fr.json`**, **`nl.json`** (نصوص عربية واضحة لكل الشاشات: تسجيل الدخول، الهيدر، الداشبورد، المعرض، استوديو الصور).
- **`getDictionary`** أصبح مع **`cache()`** من React لتفادي جلب القاموس أكثر من مرة في نفس الطلب.

## الخط والاتجاه
- خط **`Noto Sans Arabic`** من Google Fonts مع المتغيّر **`--font-arabic`** في `layout.tsx` الجذر.
- في **`[locale]/layout.tsx`**: عند اللغة العربية يُطبَّق الصنف **`font-arabic`** مع **`dir="rtl"`** (موجود مسبقاً).

## واجهة الداشبورد والإدارة
- **`AdminShell`**: ترويسة بدرجات ذهبية خفيفة، أزرار أوضح، وفي **RTL** تُعكس صفوف الفليكس (`flex-row-reverse`) وتُخفَّف الأحرف الكبيرة غير المناسبة للعربية.
- **`RequireAdmin`**: رسالة **«جاري التحقق من الجلسة…»** من القاموس.
- **`dashboard/page.tsx`**: عنوان بحد ذهبي جانبي (`border-s`)، بطاقة قسم بخلفية متدرجة، ونصوص من **`dict.admin.dashboard`**.
- **`OurWorkGalleryManager`** و**`GalleryImageStudioModal`**: كل النصوص من القاموس، مع **`rtl`** لمحاذاة النصوص، عكس الصفوف حيث يلزم، و**`dir="ltr"`** لأسماء الملفات والأبعاد الرقمية.

## تسجيل الدخول
- **`/ar/admin`** و**`/`** (الإنجليزية الافتراضية): يمرّران **`login`** من **`getDictionary`** إلى **`AdminLoginPage`** و**`LoginForm`**.

بعد التحديث، افتح  
`http://localhost:3000/ar/admin/dashboard`  
سترى واجهة عربية كاملة، اتجاه يمين لليسار، وخط عربي مخصص.

---

**User**

اريد تحقيق السيناريو التالي لنظام حجز الموعد الذي يوجد في الموقع 
اريد السماح لكل توقيت من الاوقات المتاحة للحجز ان يتم حجزها فقط 3 مرات يعني لكل وقت اريد فقط 3 اشخاص يستطيعون حجزه في اليوم (يرجى مراعات التاريخ الذي يختارون الموعد فيه) اريد منك اضافة زر لاختيار اقرب موعد متاح
اريد منك عدم اظهار كم شخص متبقي و متاح لكل توقيت و جعل التصميم نفسه مع تحقيق المنطق الذي طلبته منك
حصرا لكل توقيت 3 اشخاص بحد اقصى فقط و عند امتلاء التوقيت بالمواعيد من قبل الزبائن اريد جعل التوقيت باللون الذهبي الذي يدل على انه لم يعد متاح حجز هذا الموعد
اريد ظهور المواعيد التي يتم حجزها بالداش بورد بقسم المواعيد

اريد ايضا إضافة امكانية تحديد صور للخدمات التي سوف يتم عرضها 
و اريد ايضا امكانية تحديد سعر للخدمات التي سيتم عرضها
و اريد منك جعل الداش بورد احترافية و بسيطة و تحسين ال UI/UX بافضل طريقة ممكنة 
و اريد منك عند حجز الموعد من قبل المستخدم تظهر له بطاقة منبثقة تشير الى نجاح حجز الموعد و يوجد بها كود عشوائي و سري و بهذه البطاقة تظهر رسالة (بحسب لغة المستخدم) هذه الرسالة تخبر المستخدم بانه يجب عليه التقاط لقطة شاشة و حفظ الكود السري لانه سوف يقوم بالدخول عليه مثلا (قم باختراع رسالة اقوى منها ان كان لديك اقتراح افضل )

اريد منك القيام بتحقيق السيناريو الذي طلبته منك على اكمل وجه ممكن و الاهتمام بكل التفاصيل التي تريح المستخدم 
اريد منك عمل حساب خاص بالموظفين هذا الحساب لايمكن ابداً تعديل الاسعار او الصور او القيام بالامور الحساسة يمكنهم فقط ادارة المواعيد بعكس حساب الادمن الذي يمكنه فعل اي شيئ
(سوف تحتاج بالفعل من تعديل الجداول ليس لدي مشكلة بخسارة البيانات قم بعمل الجداول المطلوبة بطريقة احترافية لجعل الموقع كما طلبته منك و عند وجود اي سؤال اسالني و انت تصنع الخطة)
لا اريد منك الغاء امكانية الحجز عبر الواتساب و لكن اريد تحويل امكانية الحجز بالموقع لدي الى اقتراحين (إما عن طريق واتساب او عن طريق الموقع نفسه من دون اخذ اي معلومة من المستخدم اريد ان يستطيع المستخدم حجز موعده بسهولة كبيرة و بدون اي تعقيدات و وصول اشعار للحلاق و الموظفين الذين مسجلين دخول بالداش بورد بقيام المستخدم من عملية حجز موعد)

---

**Cursor**

استكشاف الكود الحالي لمسار الحجز والخلفية ولوحة التحكم لوضع خطة دقيقة.



وضع خطة شاملة. نقطة واحدة تحتاج توضيحاً لأنها تغيّر التصميم: هل حجوزات واتساب تُخصم من نفس حدّ 3 لكل موعد؟



**توضيح حول حد الحجز وواتساب**

> **اليوم الحجز عبر واتساب لا يُسجَّل في قاعدة البيانات، لذلك لا يمكن احتسابه ضمن «3 أشخاص لكل موعد» تلقائياً. أي سلوك تفضّل؟**
> - حد الـ3 يطبّق على الحجز عبر الموقع فقط؛ واتساب يبقى كما هو (قناة منفصلة). لاحقاً يمكن إضافة «تسجيل حجز واتساب» يدوياً من الداشبورد ليستهلك من العدد. ✔
> - أريد بركة واحدة: أي حجز واتساب يجب أن يسجّله الموظف/الأدمن من الداشبورد فوراً ليُخصم من العدد (الواتساب للعميل، والتسجيل للنظام).

---

**User**

Implement the plan as specified, it is attached for your reference. Do NOT edit the plan file itself.

To-do's from the plan have already been created. Do not create them again. Mark them as in_progress as you work, starting with the first one. Don't stop until you have completed all the to-dos.

---

**Cursor**

تنفيذ الخطة بالكامل. نبدأ بنماذج قاعدة البيانات والبذور.



تنفيذ النماذج والخدمات والمسارات. إنشاء الملفات الأساسية.



Using `SlotOccupancy` with row locking. Creating seed data and booking/catalog services.



Creating schemas and routers, updating dependencies and main.



Implementing the dashboard: updating `AdminShell`, adding pages and panels, extending the appointments API helper, and fixing the login redirect.



Fixing AdminDashboardHome card titles and simplifying card config.



Fixing the filter reset button label and adding an i18n key.



Here is what was finished in this pass so the LUXE plan is fully covered.

### Dashboard (role-based)
- **`AdminShell`** — Uses `getAdminRole()` for branding (`brand` vs `brandStaff`), nav sets **admin**: Dashboard → Our Work → Appointments → Services; **staff**: Dashboard → Appointments only. Polls **`GET /admin/appointments/new-count`** (~22s + on window focus) and shows a **numeric badge** on Appointments when `count > 0`. Baseline comes from `sessionStorage` key `luxe_appt_baseline` (set on login and reset when opening the appointments page + `luxe-appt-baseline-reset` event).
- **`RequireAdminOnly`** — Staff hitting **gallery** or **services** is redirected to **`/…/admin/dashboard/appointments`**.
- **`LoginForm`** — Sets the baseline timestamp on login; **staff** lands on **appointments**, **admin** on **dashboard home**.
- **Routes**
  - `…/admin/dashboard` — **`AdminDashboardHome`** (cards; staff only sees Appointments).
  - `…/admin/dashboard/gallery` — gallery manager (admin only).
  - `…/admin/dashboard/appointments` — **`AppointmentsPanel`** (table, date filter, cancel, polling refresh).
  - `…/admin/dashboard/services` — **`ServicesAdminPanel`** (admin only: price, duration, active, save, image upload).

### API helpers
- **`admin-appointments.ts`** — `fetchNewAppointmentsCount`, list/cancel (unchanged API).
- **`admin-services.ts`** — list / PATCH / image upload.

### i18n / types
- New strings: **`appointments.loadFailed`**, **`appointments.allDates`**, **`servicesAdmin.loadFailed`** in **en / ar / fr / nl** and in **`Dictionary`**.

### Docs
- **`Backend/.env.example`** — `STAFF_SEED_*`, `SERVICES_UPLOAD_DIR`, `MAX_BOOKINGS_PER_SLOT`.
- **`Backend/README.md`** — roles, booking + public + admin endpoints, seed behavior.

### Check
- **`npm run build`** in **Frontend** completed successfully.

All plan todos are marked **completed**. If you want next tweaks (e.g. staff default route only “Appointments” with no Dashboard card, or softer badge rules), say what you prefer.

---

**User**

@c:\Users\ROG STRIX\.cursor\projects\c-Users-ROG-STRIX-Desktop-Progamming-My-Projects-WEP-Barber-CoreProject\terminals\9.txt:7-21 Not Found




حل مشكلة اقرب موعد متاح 
شو حل هي المشكلة ليش هيك عم يظهرلي حل المشكلة 

---

**Cursor**

جارٍ فحص الكود لتحديد سبب خطأ تحميل المواعيد ورسالة «أقرب موعد» الفارغة.



تحديد السبب الجذري: الواجهة تستخدم قائمة خدمات ثابتة عندما يعيد الـ API قائمة فارغة، بينما `/public/booking/nearest` يتحقق من وجود الخدمة في قاعدة البيانات.



---

**User**

Implement the plan as specified, it is attached for your reference. Do NOT edit the plan file itself.

To-do's from the plan have already been created. Do not create them again. Mark them as in_progress as you work, starting with the first one. Don't stop until you have completed all the to-dos.

---

**Cursor**

تنفيذ الخطة: التحقق من الـ API ثم تطبيق التعديلات على الواجهة والخادم.



تنفيذ التعديلات: تحسين البذرة، تغيير استجابة `nearest`، وتحديث الواجهة.



تم تنفيذ الخطة. ملخص التغييرات:

### Backend
- **`seed_services`** ([`Backend/app/main.py`](Backend/app/main.py)): يضيف أي خدمة من البذرة **إن لم يكن `id` موجوداً** (يملأ جدولاً فارغاً أو ناقصاً عند كل تشغيل).
- **`nearest`**: في [`Backend/app/schemas/booking.py`](Backend/app/schemas/booking.py) أصبحت الاستجابة `{ found, booking_date?, time_slot? }`. في [`Backend/app/routers/public_site.py`](Backend/app/routers/public_site.py): **404** فقط لخدمة غير موجودة/غير مفعّلة؛ **200 + `found: false`** عند عدم وجود موعد.
- **`booking.py`**: دوال `service_is_bookable` و `nearest_available_slot` مع الإبقاء على `nearest_available` كما هو للاستدعاءات الأخرى.
- **`Backend/README.md`**: توثيق شكل الاستجابة الجديد.

### Frontend — أقرب موعد والحجز
- [`booking-public.ts`](Frontend/src/lib/api/booking-public.ts): `fetchNearestSlot` يفهم الشكل الجديد، مع **توافق للخادم القديم** (404 يحتوي `slot`/`available` يُعامل كـ `no_slot`).
- [`BookingSection.tsx`](Frontend/src/components/home/BookingSection.tsx):
  - تواريخ **`YYYY-MM-DD` محلية** عبر `formatLocalIsoDate` (بدون انزياح UTC).
  - إذا **`/public/services` يعيد `[]`**: تحذير، وتعطيل **أقرب موعد** و**تأكيد عبر الموقع** (واتساب يبقى).
  - إذا **فشل جلب الخدمات** (`null`): تحذير `catalogLoadWarning`.
  - تنبيهات منفصلة: لا موعد / خدمة غير موجودة في الكتالوج / فشل الشبكة.

### Frontend — لوحة المواعيد
- [`admin-appointments.ts`](Frontend/src/lib/api/admin-appointments.ts): نتيجة `{ ok, rows } | { ok: false, status, detail }`.
- [`AppointmentsPanel.tsx`](Frontend/src/components/admin/AppointmentsPanel.tsx): عند الفشل يعرض **رمز الحالة** و**نص `detail`** (مثل 401).

### ترجمة
- مفاتيح جديدة في **en / ar / fr / nl** وفي [`types/index.ts`](Frontend/src/types/index.ts).

**مهم:** أعد تشغيل Uvicorn بعد السحب حتى تُحمَّل مسارات `/public/*` والسلوك الجديد. بعد إعادة التشغيل، جرّب تسجيل الدخول من جديد لو ظهر 401 في المواعيد.

`npm run build` للواجهة نجح.

---

**User**

وين حشاب الادمن و وين حشاب الموظف

