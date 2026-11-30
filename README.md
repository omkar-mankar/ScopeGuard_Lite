# ScopeGuard Lite

**Stop Losing Money to Scope Creep.**

ScopeGuard Lite is a micro-SaaS web application and installable Progressive Web App (PWA) for freelance web developers, agencies, UI/UX designers, and consultants. It compares new customer requests against your original agreed project scope and generates editable, client-ready change-order proposals with secure approval links.

---

## Core Features

- **Project & Scope Repository:** Store client details, currency (`USD`, `GBP`, `AUD`, `CAD`, `EUR`, `INR`), timelines, and the original agreed scope in MongoDB.
- **AI Scope Comparison (with Transparent Demo Mode):**
  - Compares new client requests against your original project scope.
  - Identifies **Included Items**, **Possibly Additional Items**, and **Unclear Items**.
  - Quotes verbatim **Original Scope Evidence** (never invents contract clauses).
  - Summarizes impact and generates clarification questions.
  - When `AI_API_KEY` is not configured, transparently runs deterministic **Demonstration Mode** and labels outputs clearly as demo output.
- **Change-Order Editor & Print/PDF Export:** Edit deliverables, timeline, assumptions, exclusions, and set your own price. Preview, copy proposal text, or print/save as PDF using built-in print CSS.
- **Customer Approval Links:** Generate cryptographically random, hashed, expiring links (`/approval/:token`) where clients can **Approve**, **Decline**, or **Request Changes** without an account. Original private agreements and internal notes are never exposed.
- **Security & Privacy:** `bcrypt` password hashing, HTTP-only session cookies, double-submit CSRF protection, strict CORS origins, rate limiting on auth/AI endpoints, user data JSON export, and permanent account deletion.
- **Installable PWA:** Works in Chrome (Android) and Safari (iPhone — Share → Add to Home Screen) with offline fallback screen and static shell caching (never caching `/api/*` responses).

---

## Project Structure

```text
ScopeGuard_Lite/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── config.py
│   ├── render.yaml
│   ├── requirements.txt
│   ├── run.py
│   ├── app/
│   │   ├── __init__.py
│   │   ├── extensions.py
│   │   ├── middleware/
│   │   │   ├── auth.py
│   │   │   └── rate_limit.py
│   │   ├── models/
│   │   │   └── schemas.py
│   │   ├── routes/
│   │   │   ├── analyses.py
│   │   │   ├── approvals.py
│   │   │   ├── auth.py
│   │   │   ├── billing.py
│   │   │   ├── health.py
│   │   │   ├── projects.py
│   │   │   └── usage.py
│   │   ├── services/
│   │   │   ├── activity_service.py
│   │   │   ├── ai_service.py
│   │   │   └── usage_service.py
│   │   └── utils/
│   │       └── security.py
│   └── tests/
│       ├── conftest.py
│       ├── test_analyses.py
│       ├── test_approvals.py
│       ├── test_auth.py
│       ├── test_projects.py
│       └── test_usage_health.py
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── tsconfig.node.json
    ├── vercel.json
    ├── vite.config.ts
    ├── public/
    │   ├── apple-touch-icon.png
    │   ├── favicon.svg
    │   ├── icon-192.png
    │   ├── icon-512.png
    │   ├── icon-maskable-512.png
    │   └── offline.html
    └── src/
        ├── App.tsx
        ├── main.tsx
        ├── components/
        ├── context/
        ├── layouts/
        ├── pages/
        ├── services/
        ├── styles/
        ├── types/
        └── utils/
```

---

## Local Development Setup

### 1. Backend (Flask + MongoDB)

```bash
cd backend
python -m venv .venv

# Windows PowerShell:
.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` and set:
- `MONGODB_URI` (from MongoDB Atlas or local MongoDB)
- `SECRET_KEY` and `JWT_SECRET_KEY` (long random strings)
- Optional: `AI_API_KEY` (leave empty to run transparent Demo Mode)

Start the Flask server:

```bash
python run.py
```

The API listens on `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 2. Frontend (React + Vite + PWA)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The app runs on `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5000` in development.

---

## Running Automated Tests

### Backend Tests (`pytest`)

```bash
cd backend
pytest -v
```

### Frontend Type-Check & Production Build

```bash
cd frontend
npm run build
```

---

## Beginner-Friendly Production Deployment Guide

### Step 1: Create a GitHub Repository and Push

```bash
git init
git add .
git commit -m "Initial ScopeGuard Lite MVP"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/scopeguard-lite.git
git push -u origin main
```

### Step 2: Set Up MongoDB Atlas (Free M0 Tier)

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a **Free M0** cluster.
2. Under **Database Access**, create a database user with a strong password and `Read and write to any database` permission.
3. Under **Network Access**, click **Add IP Address** and allow access from anywhere (`0.0.0.0/0`) so Render's dynamic IPs can connect.
4. Click **Connect → Drivers**, copy the `mongodb+srv://...` connection string, replace `<password>` with your user password, and add `/scopeguard_lite` before `?retryWrites=true`.

### Step 3: Deploy the Flask Backend on Render

1. Create a new **Web Service** on [Render](https://render.com) connected to your GitHub repo (or use `backend/render.yaml` as a Blueprint).
2. Settings:
   - **Root Directory:** `backend`
   - **Runtime:** Python 3
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `gunicorn run:app --bind 0.0.0.0:$PORT --workers 2 --timeout 60`
3. Add Production Environment Variables in Render:
   - `FLASK_ENV=production`
   - `SECRET_KEY=<random-32+-char-string>`
   - `JWT_SECRET_KEY=<different-random-32+-char-string>`
   - `MONGODB_URI=<your-mongodb-atlas-uri>`
   - `MONGODB_DB_NAME=scopeguard_lite`
   - `COOKIE_SECURE=true`
   - `COOKIE_SAMESITE=None` *(required when Vercel frontend and Render backend use different domains)*
   - `CORS_ORIGINS=https://your-app.vercel.app` *(exact origin, no trailing slash)*
   - `FRONTEND_BASE_URL=https://your-app.vercel.app`
   - `AI_API_KEY=<optional-openai-compatible-key>`
   - `AI_BASE_URL=https://api.openai.com/v1`
   - `AI_MODEL=gpt-4o-mini`

### Step 4: Deploy the React Frontend on Vercel

1. Import the GitHub repository into [Vercel](https://vercel.com).
2. Settings:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add Environment Variables in Vercel:
   - `VITE_API_BASE_URL=https://your-api.onrender.com` *(exact Render URL, no trailing slash)*
   - `VITE_SUPPORT_EMAIL=support@yourdomain.com`
4. Deploy. `frontend/vercel.json` handles SPA client-side routing rewrites automatically.

### Step 5: Connect & Verify Production

1. Open `https://your-api.onrender.com/api/health` and confirm `"database": "connected"`.
2. Update `CORS_ORIGINS` and `FRONTEND_BASE_URL` on Render if Vercel assigned a custom or preview domain, then redeploy Render.
3. Visit `https://your-app.vercel.app`, register an account, create a project, run an analysis, edit the change order, and test a `/approval/...` link in an incognito window.

---

## Installing as a Mobile App (PWA)

### Android (Chrome)
1. Open your deployed HTTPS URL in **Google Chrome**.
2. Tap the **Install App** prompt or open the Chrome menu (`⋮`) → **Install app** / **Add to Home screen**.
3. Launch ScopeGuard Lite from your home screen in standalone mode.

### iPhone / iPad (Safari)
1. Open your deployed HTTPS URL in **Safari**.
2. Tap the **Share** button (square with upward arrow).
3. Scroll down and tap **Add to Home Screen**, then tap **Add**.
4. Launch ScopeGuard from your home screen for a clean, safe-area-aware standalone experience.

### Future Capacitor Packaging
The frontend builds into static assets in `frontend/dist` and communicates with the backend via configurable `VITE_API_BASE_URL`, keeping it ready to wrap with Capacitor if App Store / Google Play distribution is needed later.

---

## Remaining Limitations & Notes

- **Free-tier cold starts:** Render's free web service spins down after inactivity (~30–50 seconds on the first request).
- **Email delivery:** Forgot-password token generation works out of the box; transactional email sending (e.g., Resend/Postmark) is not wired by default—in production, configure an email provider before disabling `ALLOW_DEV_RESET_TOKEN`.
- **Payments:** Payment webhook verification (`POST /api/billing/webhook`) and checkout links are ready via `PILOT_CHECKOUT_URL` / `PADDLE_*` environment variables; manual invoicing is recommended for the initial $49 Founding Pilot.
- **Advisory & Approval Scope:** AI outputs are advisory planning aids (not legal advice), and customer approval links provide a documented workflow (not a legally certified electronic signature service).
