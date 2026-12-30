# Aura Registration Form

A modern, responsive, two-step registration form with a zero-dependency Node.js backend, ready to deploy to [Render](https://render.com).

## Features

- Split-screen editorial design with ambient animated glow and **Light / Dark theme toggle**
- Two-step progressive registration flow with animated stepper and keyboard navigation
- Real-time client-side **and** server-side validation
- Live username availability check (`GET /api/check-username`)
- Animated password strength meter with live requirement indicators
- Salted `crypto.scrypt` password hashing (plain-text passwords are never stored)
- Personalized **Digital Member Pass** with print support and confetti burst on signup
- Slide-over **Registered Members** drawer reading live from `GET /api/registrations`
- Health check endpoint at `GET /healthz` for Render

## Run Locally

Requires Node.js 18+ (no `npm install` needed):

```bash
npm start
```

Open `http://localhost:3000`.

## Deploy to Render

### Option 1: Render Blueprint (Recommended)

1. Create a new GitHub repository and push this folder:
   ```bash
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git branch -M main
   git push -u origin main
   ```
2. Go to [Render Dashboard](https://dashboard.render.com) → **New +** → **Blueprint**.
3. Connect your repository — Render automatically detects `render.yaml` and deploys the service.

### Option 2: Manual Web Service

1. Push this project to GitHub.
2. In Render Dashboard → **New +** → **Web Service** → select your repo.
3. Configure:
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js`
   - **Health Check Path**: `/healthz`
   - **Environment Variable**: `NODE_VERSION = 22`
4. Click **Create Web Service**.

> **Note:** Render's free tier uses an ephemeral filesystem, so `data/registrations.json` resets whenever the service restarts or redeploys. For permanent production storage, connect a Render PostgreSQL database or persistent disk. Also restrict `GET /api/registrations` behind authentication before collecting real user data.
