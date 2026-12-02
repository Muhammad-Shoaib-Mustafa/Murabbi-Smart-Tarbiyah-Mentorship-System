# Murabbi: Smart Tarbiyah Mentorship System

Murabbi is a mentorship platform for university students that combines Islamic character building (tarbiyah), goal tracking, mentor sessions and AI guidance. It has separate portals for students, mentors and administrators.

- **Frontend:** React 19 + Vite (`frontend/`)
- **Backend:** Node.js, Express 5, MongoDB with Mongoose, Socket.IO (`Murabbi-Backend/`)
- **AI:** Google Gemini or OpenAI for the AI Mentor and AI Psychiatrist chatbots, with a built-in fallback reply when neither is available

## Features

| Portal | Features |
| --- | --- |
| Student | Profile management, goals with milestones and reminders, 90-day growth score, session booking, rescheduling and cancelling (up to 3 a week per mentor), mentor feedback on sessions, counseling requests, AI Mentor and AI Psychiatrist chat (disclaimer, crisis helplines, encrypted history, voice input and read aloud), Report a concern, achievements, community programs, session library |
| Mentor | Assigned mentees with search and filters, goal review with approve or request changes, schedule, session notes, feedback and progress ratings, session history, counseling requests, risk alerts with acknowledge, follow-up notes and escalation, student sentiment summary, Tarbiyah reports, profile and availability |
| Admin | User management (create, edit, suspend, delete, change role), mentor allocation (manual and automatic matching), institutional analytics (KPIs, weekly trends, mentor performance ranking, department analytics, anonymized view), risk alerts across the institution, events, volunteer registrations, participation records, counseling overview, reports with CSV, Excel and PDF export, broadcast notifications, system settings saved in the database (maintenance mode, weekly session limit, risk thresholds, chat retention, crisis helplines) |
| Coordinator | Community overview, events, volunteer registrations and participation records |
| System | JWT authentication with email verification, role-based access, sentiment analysis on AI chat, automatic Medium and High risk alerts for stress, distress, inactivity, missed sessions and not signing in, real-time in-app notifications, session booking, confirmation, cancellation and reminder emails, goal reminder emails |

## Requirements

- Node.js 20 or newer
- MongoDB 6 or newer running locally (or a MongoDB Atlas connection string)

## Getting started

### 1. Backend

```bash
cd Murabbi-Backend
npm install
cp .env.example .env      # then edit JWT_SECRET (and optionally SMTP / GEMINI keys)
npm run db:setup          # creates collections and indexes
npm run db:seed           # optional: demo accounts and sample data
npm run dev               # http://localhost:5000
```

Check `http://localhost:5000/api/health` to confirm the server and database are connected.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # only needed if the API is not on localhost:5000
npm run dev               # http://localhost:5173
```

### Demo accounts

After `npm run db:seed`, every demo account uses the password `Murabbi@123` (change it with `SEED_PASSWORD`).

| Role | Email |
| --- | --- |
| Admin | admin.demo@murabbi.com |
| Mentor | mentor.demo@murabbi.com, mentor2.demo@murabbi.com |
| Student | student.demo@murabbi.com, student2.demo@murabbi.com, student3.demo@murabbi.com |
| Coordinator | coordinator.demo@murabbi.com |

Choose the matching role on the sign-in page. Coordinators use the "Coordinator sign in" link under the portal choices.

## Configuration notes

- **Email:** without `SMTP_USER` and `SMTP_PASS`, verification and password reset codes are printed in the backend console when `NODE_ENV` is not `production`. Set SMTP details (for example a Gmail app password) to send real email.
- **AI chat:** set `GEMINI_API_KEY` or `OPENAI_API_KEY` (Gemini is tried first). Without either, the chat answers with built-in supportive guidance and marks it as a fallback reply. Sentiment analysis and risk alerts always work.
- **Chat history:** signed-in students' chats are encrypted with AES-256-GCM (key from `CHAT_ENCRYPTION_KEY`, or `JWT_SECRET` when that is not set) and deleted automatically after the retention period in System Settings (180 days by default) unless the student chooses to keep them.
- **Maintenance mode:** when an administrator turns it on in System Settings, only administrators can sign in.
- **Admin bootstrap:** set `ADMIN_EMAIL` and `ADMIN_PASSWORD` and sign in with them as Admin to create the first administrator, or use the seeded demo admin.
- **Admin-created mentors:** the mentor receives an account without a known password and activates it with "Forgot password" on the sign-in page.

## Risk detection and privacy

When a signed-in student sends a message to either AI assistant, the server runs a lightweight English and Roman Urdu sentiment check. Stress language creates a Medium risk alert for the student's mentor; crisis language creates a High alert that also reaches administrators. Alerts store only the level and a short generic reason, never the chat text, and mentors see only mood counts per student. A daily job also flags students with no goal updates or sessions, students who have not signed in, and students with two or more missed or cancelled sessions in 30 days (thresholds in System Settings). Students can also report a concern themselves; mentors can acknowledge an alert with a follow-up note or escalate it to administrators.

## Tests

The backend has end-to-end API and security tests (31 tests in `tests/`). They need MongoDB running and use separate `murabbi_test*` databases that are wiped on each run.

```bash
cd Murabbi-Backend
npm test
```

## API overview

| Base path | Purpose |
| --- | --- |
| `/api/auth` | Sign up, verify email, login, password reset, current user profile (`GET/PATCH/DELETE /me`), change password, mentor directory |
| `/api/admin` | Dashboard stats, user management (`/users`), students, mentors, mentor assignment |
| `/api/mentor` | Mentor dashboard and assigned mentees |
| `/api/sessions` | Book, confirm, reschedule, complete and cancel sessions, notes and feedback |
| `/api/goals` | Student goals, milestones, reminders and mentor reviews |
| `/api/counseling` | Counseling requests and responses |
| `/api/risk-alerts` | Risk alerts, acknowledge, escalate, student concerns and sentiment summary |
| `/api/analytics` | Institutional analytics (admin) and the student's 90-day growth score |
| `/api/settings` | System settings (admin) and public helplines |
| `/api/ai` | AI Mentor and AI Psychiatrist chat, encrypted chat history |
| `/api/notifications` | In-app notifications, preferences, push subscriptions, broadcasts |
| `/api/community`, `/api/events`, `/api/volunteers`, `/api/participation` | Community programs, events, volunteer registrations and participation records |
| `/api/recordings` | Session recording consent and metadata |

## Production

See [DEPLOYMENT.md](DEPLOYMENT.md) for the production setup: configuration checks, Docker Compose, HTTPS, MongoDB backups, logging and the security measures in place. Never run `npm run db:seed` on a production database, and remove demo data with `npm run db:remove-demo`.

## Project documentation

The feature list and project plan are in [`Documentation/`](Documentation/).
