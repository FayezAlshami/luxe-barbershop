# LUXE Barber - Premium Barbershop Platform

Full-stack barbershop website with online booking, admin dashboard, gallery management, and real-time appointment notifications.

## Tech Stack

| Layer    | Technology                                              |
| -------- | ------------------------------------------------------- |
| Frontend | Next.js 16, React 19, Tailwind CSS 4, Framer Motion    |
| Backend  | FastAPI, SQLAlchemy, PostgreSQL / SQLite, JWT Auth       |
| i18n     | English, Arabic (RTL), French, Dutch                    |
| Realtime | WebSocket (live appointment notifications)              |

## Project Structure

```
CoreProject/
  Backend/       FastAPI API server
  Frontend/      Next.js frontend application
```

## Production deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** (GitHub Actions, SSH, systemd, Nginx/Caddy).

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **Python** 3.11+
- **PostgreSQL** (optional - SQLite works for local dev)

---

### Backend Setup

```bash
cd Backend
```

1. Create and activate virtual environment:

```bash
python -m venv .venv

# Windows
.venv\Scripts\activate

# macOS / Linux
source .venv/bin/activate
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Configure environment variables:

```bash
cp .env.example .env
```

Edit `.env` as needed. By default it uses **SQLite** (no PostgreSQL required):

| Variable               | Description                              |
| ---------------------- | ---------------------------------------- |
| `DATABASE_URL`         | Database connection string               |
| `SECRET_KEY`           | JWT signing key                          |
| `CORS_ORIGINS`         | Allowed frontend origins                 |
| `PUBLIC_BASE_URL`      | Backend public URL                       |
| `MAX_BOOKINGS_PER_SLOT`| Max bookings per time slot (default: 3)  |

4. Start the server:

```bash
uvicorn app.main:app --reload --port 8000
```

API docs available at: **http://localhost:8000/docs**

---

### Frontend Setup

```bash
cd Frontend
```

1. Install dependencies:

```bash
npm install
```

2. Start the dev server:

```bash
npm run dev
```

3. Open **http://localhost:3000**

#### Frontend Environment Variables

Create `.env.local` (or copy from `.env.example` if available):

| Variable              | Default                    | Description              |
| --------------------- | -------------------------- | ------------------------ |
| `NEXT_PUBLIC_API_URL`  | `/api-ingest`              | Backend API base URL     |
| `API_INTERNAL_URL`     | `http://127.0.0.1:8000`   | Internal backend URL     |
| `NEXT_PUBLIC_WS_URL`   | `ws://127.0.0.1:8000`     | WebSocket URL            |

---

## Running Both Services

Open two terminals:

**Terminal 1 - Backend:**
```bash
cd Backend
source .venv/Scripts/activate   # or .venv/bin/activate on Mac/Linux
uvicorn app.main:app --reload --port 8000
```

**Terminal 2 - Frontend:**
```bash
cd Frontend
npm run dev
```

---

## Admin Dashboard

1. Open **http://localhost:3000/en/admin**
2. Login with the phone and password from your `.env` file
3. Manage appointments, gallery, services, and view statistics

---

## License

Private - All rights reserved.
