# Student Registration Form

A clean, straightforward Student Registration Portal built with HTML, CSS, vanilla JavaScript, and a zero-dependency Node.js backend.

## What It Collects

1. **Personal Details** — Name, DOB, gender, blood group, category, nationality, Govt. ID (optional)
2. **Contact & Address** — Student email, mobile & alternate phone, full address, city, state, PIN code
3. **Academic Information** — Institute, course, branch, semester, roll number, admission mode, 10th & 12th/diploma board and marks, passing year
4. **Parent / Guardian Details** — Father's/guardian's name, occupation, mother's name, emergency phone, guardian email
5. **Campus Preferences & Declaration** — Accommodation (Day Scholar / Hostel), transport, clubs/activities, medical notes, bio, declaration checkbox

Also includes:
- Printable **Acknowledgement Slip** with unique Application ID (`STU-2026-XXXX`)
- **Submitted Forms** modal table with search (`GET /api/registrations`)
- Duplicate email & roll number checks
- Health check endpoint at `GET /healthz` for Render

## Run Locally

```bash
npm start
```

Open `http://localhost:3000`.

## Deploy on Render

Push this repo to GitHub, then go to [dashboard.render.com](https://dashboard.render.com) → **New +** → **Blueprint** and select the repo. Render uses `render.yaml` automatically.

> Note: Render's free tier uses ephemeral disk storage, so `data/registrations.json` resets on restart or redeploy. For real long-term storage, connect a database such as Render Postgres and restrict `GET /api/registrations` with authentication.
