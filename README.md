# Murabbi: Smart Tarbiyah Mentorship System

Murabbi is a mentorship platform for university students that combines Islamic character building (tarbiyah), goal tracking, mentor sessions and AI guidance. It has separate portals for students, mentors and administrators.

- **Frontend:** React 19 + Vite (`frontend/`)
- **Backend:** Node.js, Express 5, MongoDB with Mongoose, Socket.IO (`Murabbi-Backend/`)
- **AI:** Google Gemini for the AI Mentor and AI wellbeing chatbots

## Features

| Portal | Features |
| --- | --- |
| Student | Profile management, goals with milestones and reminders, session booking with the assigned mentor, counseling requests, AI Mentor and AI wellbeing chat, achievements, community programs, session library |
| Mentor | Assigned mentees with progress, schedule, session notes and feedback, session history, counseling requests, risk alerts, Tarbiyah reports, profile and availability |
| Admin | User management (create, edit, suspend, delete), mentor allocation (manual and automatic matching), events, volunteer registrations, participation records, counseling overview, analytics with drill-down, CSV, Excel and PDF export, broadcast notifications, system settings |
| System | JWT authentication with email verification, role-based access, sentiment analysis on AI chat, automatic risk alerts for stress, distress and inactivity, real-time in-app notifications, goal reminder emails |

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

Choose the matching role on the sign-in page.

## Configuration notes

- **Email:** without `SMTP_USER` and `SMTP_PASS`, verification and password reset codes are printed in the backend console when `NODE_ENV` is not `production`. Set SMTP details (for example a Gmail app password) to send real email.
- **AI chat:** set `GEMINI_API_KEY`. Without it the chat replies with a clear "not configured" message, but sentiment analysis and risk alerts still work.
- **Admin bootstrap:** set `ADMIN_EMAIL` and `ADMIN_PASSWORD` and sign in with them as Admin to create the first administrator, or use the seeded demo admin.
- **Admin-created mentors:** the mentor receives an account without a known password and activates it with "Forgot password" on the sign-in page.

## Risk detection and privacy

When a signed-in student sends a message to either AI assistant, the server runs a lightweight English and Roman Urdu sentiment check. Stress or crisis language creates a risk alert for the student's mentor (crisis language also alerts administrators). Only the level and a short generic reason are stored, never the chat text. A daily job also flags students with no goal updates or sessions for `INACTIVITY_DAYS` days.

## Tests

The backend has end-to-end API smoke tests. They need MongoDB running and use a separate `murabbi_test` database that is wiped on each run.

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
| `/api/risk-alerts` | Risk alerts for mentors and admins |
| `/api/ai` | AI Mentor and AI wellbeing chat |
| `/api/notifications` | In-app notifications, preferences, push subscriptions, broadcasts |
| `/api/community`, `/api/events`, `/api/volunteers`, `/api/participation` | Community programs, events, volunteer registrations and participation records |
| `/api/recordings` | Session recording consent and metadata |

## Project documentation

The feature list and project plan are in [`Documentation/`](Documentation/).
