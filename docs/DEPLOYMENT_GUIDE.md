# Deployment Guide — Campus Academic Portal

## Recommended Free Hosting Combination (GitHub Auto-Deploy)
| Layer | Platform | Plan & Cost | Notes |
|---|---|---|---|
| **MySQL 8.0 Database** | **Aiven** (`aiven.io`) | Free Tier (**\$0/month**, no card) | Real MySQL 8.0 supporting InnoDB, foreign keys, triggers, stored procedures, cursors, and SSL |
| **Flask REST API** | **Render** (`render.com`) | Free Web Service (**\$0/month**) | Uses `gunicorn` (`render.yaml` / `Procfile`); free instances sleep after 15 min idle (~30–50s cold wake). Always-on Starter is \$7/month |
| **React Frontend** | **Vercel** (`vercel.com`) | Hobby Free Plan (**\$0/month**) | Global HTTPS CDN with `vercel.json` SPA routing (`/* -> /index.html`) |

*(Alternative all-in-one Python+MySQL free host: **PythonAnywhere** Beginner plan \$0/month for Flask + MySQL + **Vercel** for React.)*

---

## Step 1: Create Free MySQL 8.0 Database (Aiven)
1. Sign up free at **aiven.io** and create a **MySQL** service on the **Free** plan.
2. Copy the connection details from Aiven Overview: `Host`, `Port`, `User` (`avnadmin`), `Password`, and download the **CA Certificate** (`ca.pem`).
3. Run the automated migration script from your project folder (does **not** touch your local MySQL):
   ```powershell
   python backend/migrate_remote_db.py
   ```
   When prompted, enter your Aiven Host, Port, User, Password, Database Name (`student_attendance_management`), and path to `ca.pem`. It creates all 9 tables, seeds sample data, creates indexes, 7 triggers, 7 stored procedures, and verifies everything.

---

## Step 2: Push Code to GitHub
Your local `.env`, `*.pem`, `node_modules/`, and `dist/` are excluded via `.gitignore`.
1. Create a new empty repository on GitHub (e.g. `campus-academic-portal`).
2. Run:
   ```powershell
   git remote add origin https://github.com/<your-username>/campus-academic-portal.git
   git push -u origin main
   ```

---

## Step 3: Deploy Flask Backend (Render)
1. Sign in at **render.com** with GitHub → **New + → Web Service** (or **Blueprint** using `render.yaml`).
2. Settings (auto-detected from `render.yaml` / `Procfile`):
   - **Root Directory**: `backend`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn --bind 0.0.0.0:$PORT --workers 2 --threads 4 wsgi:app`
   - **Health Check Path**: `/api/health`
3. Add Environment Variables in Render:
   - `FLASK_ENV=production`
   - `SECRET_KEY=<generate long random string>`
   - `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=student_attendance_management`
   - `DB_SSL_CA_PEM=<paste contents of Aiven ca.pem>`
   - `FRONTEND_ORIGINS=https://<your-vercel-domain>.vercel.app`
   - `SESSION_COOKIE_SAMESITE=None`
   - `SESSION_COOKIE_SECURE=true`
4. Deploy and verify `https://<your-render-service>.onrender.com/api/health` returns `{"status":"ok", ...}`.

---

## Step 4: Deploy React Frontend (Vercel)
1. Sign in at **vercel.com** with GitHub → **Add New → Project** → select your repository.
2. Set **Root Directory** to `frontend`.
3. Add Environment Variable in Vercel:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
   - You can copy `frontend/.env.example` locally as `frontend/.env.local` for local overrides.
   *(Tip: To use first-party same-origin cookies even when browsers block third-party cookies, add a rewrite in `frontend/vercel.json` mapping `/api/(.*)` to `https://<your-render-service>.onrender.com/api/$1` and leave `VITE_API_BASE_URL=/api`.)*
4. Click **Deploy** and test `https://<your-app>.vercel.app/`.

---

## Updating the Deployed Website After Code Changes
```powershell
git add .
git commit -m "Describe your update"
git push origin main
```
Both **Render** and **Vercel** automatically rebuild and deploy on every push to `main`.

---

## Downloading a MySQL Database Backup
Run `mysqldump` against your remote MySQL host (never commit backups to Git):
```powershell
mysqldump --host=<REMOTE_HOST> --port=<REMOTE_PORT> --user=<REMOTE_USER> --password --ssl-ca=ca.pem --routines --triggers --single-transaction student_attendance_management > backup_student_attendance.sql
```
(Or export directly via **MySQL Workbench → Server → Data Export** connected to your remote Aiven MySQL connection.)
