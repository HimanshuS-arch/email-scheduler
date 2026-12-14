📧 Email Scheduler
A full-stack email scheduling application built with React, Node.js, PostgreSQL, Redis (BullMQ), and TypeScript.

📖 Overview
This project implements a production-grade email scheduler with a separate API server and BullMQ worker. Emails are scheduled using BullMQ delayed jobs (no cron), persisted in PostgreSQL and Redis, sent via Ethereal fake SMTP, searchable via Elasticsearch, and managed through a React dashboard with Google OAuth login. Rate limiting is enforced across multiple workers using Redis atomic counters, with live Slack notifications when a sender's hourly limit is reached.

🛠️ Technology Stack
Layer	Tech
Backend	TypeScript, Express.js, BullMQ, ioredis
Database	PostgreSQL (pg with raw SQL)
Queue	BullMQ + Redis
SMTP	Nodemailer + Ethereal Email
Search	Elasticsearch
Auth	Passport.js (Google OAuth 2.0) + JWT
Notifications	Slack OAuth 2.0 + chat.postMessage
Frontend	React + Vite + TypeScript + Tailwind CSS
Infra	Docker Compose (Redis, Postgres, Elasticsearch)
✅ Prerequisites
Before running this project, make sure you have the following installed on your machine:

Node.js (v18 or higher) — https://nodejs.org

npm (comes with Node.js)

Docker Desktop (running) — https://www.docker.com/products/docker-desktop

Git — https://git-scm.com

VS Code (recommended editor) — https://code.visualstudio.com

A Google Cloud account (for OAuth credentials)

A Slack workspace + access to create an app (for notifications)

Verify installation:

bash
node --version
npm --version
docker --version
git --version
🚀 Installation & Setup
1. Clone the Repository
bash
git clone https://github.com/HimanshuS-arch/email-scheduler.git
cd email-scheduler
2. Start Databases (Docker)
Ensure Docker Desktop is running. Start the required services (PostgreSQL, Redis, Elasticsearch):

bash
docker compose up -d
Verify all three containers are up:

bash
docker ps
3. Backend Setup
Open a new terminal and run:

bash
cd backend
npm install
Create a .env file in the backend/ directory and add the following variables:

env
# Database
DATABASE_URL=postgresql://admin:admin123@localhost:5432/email_scheduler

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Server
PORT=3001
JWT_SECRET=change_me_to_random_string
FRONTEND_URL=http://localhost:5173

# Google OAuth (Create your own on Google Cloud Console)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Slack API (Create your own on Slack API dashboard)
SLACK_CLIENT_ID=your_slack_client_id
SLACK_CLIENT_SECRET=your_slack_client_secret
SLACK_REDIRECT_URI=http://localhost:3001/api/slack/callback

# Rate Limiting
MAX_EMAILS_PER_HOUR_PER_SENDER=100

# Worker (optional, defaults shown)
WORKER_CONCURRENCY=5
MIN_DELAY_BETWEEN_EMAILS_MS=2000
Run the API server (Terminal 1):

bash
npm run dev
Run the Background Worker (Terminal 2):

bash
cd backend
npm run worker
⚠️ The worker must run separately. Without it, jobs sit in Redis and never send.

4. Frontend Setup
Open a third terminal and run:

bash
cd frontend
npm install
Create a .env file in the frontend/ directory:

env
VITE_API_URL=http://localhost:3001
Start the frontend:

bash
npm run dev
Open http://localhost:5173 in your browser.

📧 Ethereal Email Setup
Ethereal is a fake SMTP service for testing — no signup required. The worker automatically creates a test account on startup:

typescript
const testAccount = await nodemailer.createTestAccount();
Each sent email logs a preview URL (e.g. https://ethereal.email/message/...) that you can open in the browser to see the email. No real inbox is used.

If you prefer a fixed account:

Go to https://ethereal.email/create

Copy the generated user and pass

Add to .env:

env
ETHEREAL_USER=...
ETHEREAL_PASS=...
Update the transporter in worker.ts to use these values.

🔑 Google OAuth Setup
Go to https://console.cloud.google.com

Create a new project

APIs & Services → OAuth consent screen → External → fill in app name & email

Credentials → Create Credentials → OAuth client ID → Web application

Add Authorized redirect URI: http://localhost:3001/api/auth/google/callback

Copy Client ID and Client Secret into backend/.env

🔔 Slack OAuth Setup
Go to https://api.slack.com/apps → Create New App → From scratch

Choose a workspace

OAuth & Permissions:

Add Redirect URL: http://localhost:3001/api/slack/callback

Add Bot Token Scope: chat:write

Copy Client ID and Client Secret into backend/.env

🏗️ Architecture Overview
How Scheduling Works
The API receives the payload and stores the email record in PostgreSQL with a scheduled_at timestamp and scheduled status. It then adds a delayed job to the Redis queue using BullMQ.

text
Frontend → POST /api/emails/schedule
         → Save row in PostgreSQL (status='scheduled')
         → Queue delayed job in BullMQ:
              emailQueue.add('send', { emailId }, {
                delay: scheduledAt - now,
                jobId: emailId,     // idempotency
              })
         → (at scheduled time) Worker picks up job
         → Checks Redis rate limit
         → Sends via Ethereal SMTP
         → Updates DB (status='sent')
How Persistence on Restart is Handled
Because emails are saved in PostgreSQL and jobs are stored in Redis with a matching jobId, stopping or restarting the API, Worker, or Docker containers does not lose data. The Worker will pick up delayed jobs from Redis once it restarts.

Idempotency is also enforced at the worker level:

typescript
const email = await getEmailById(emailId);
if (email.status === 'sent') return; // skip — already sent
Combined with jobId = emailId (BullMQ rejects duplicate job IDs), this prevents duplicate sends.

How Rate Limiting & Concurrency are Implemented
Rate Limiting: Uses Redis INCR keyed by sender_email + current hour. If the limit is exceeded, the worker reschedules the job to the next hour using job.moveToDelayed() and triggers a Slack notification.

typescript
const hourWindow = new Date().toISOString().slice(0, 13);
const rateKey = `rate:${email.sender_email}:${hourWindow}`;
const count = await redisConnection.incr(rateKey);
if (count === 1) await redisConnection.expire(rateKey, 3600);

const limit = Number(process.env.MAX_EMAILS_PER_HOUR_PER_SENDER || 100);
if (count > limit) {
  const now = new Date();
  const msToNextHour =
    (60 - now.getMinutes()) * 60000 - now.getSeconds() * 1000;
  await job.moveToDelayed(Date.now() + msToNextHour, job.token);
  await notifySlackIfNeeded(email.user_id, email.sender_email);
  return;
}
Concurrency: BullMQ worker is configured with a specific concurrency limit and a minimum delay between emails to prevent spam and system overload.

typescript
const worker = new Worker('email-send', processor, {
  concurrency: Number(process.env.WORKER_CONCURRENCY || 5),
  limiter: {
    max: 1,
    duration: Number(process.env.MIN_DELAY_BETWEEN_EMAILS_MS || 2000),
  },
});
Why this is safe across multiple workers: INCR is atomic in Redis; all worker instances share the same counter. The key includes sender_email, so each sender has an independent limit. When the limit is hit, jobs are not dropped — moveToDelayed() reschedules them to the start of the next hour window while preserving order.

Behavior Under Load (1000+ Emails)
All 1000 jobs are enqueued with appropriate delays.

The worker's limiter ensures only 1 job runs per 2 seconds (~30 emails/minute).

The hourly rate limit caps each sender at MAX_EMAILS_PER_HOUR_PER_SENDER emails per hour.

Jobs exceeding the hourly limit are rescheduled to the next hour window via moveToDelayed.

The queue naturally drains over hours; nothing is dropped.

Each reschedule triggers a Slack notification (if the user has connected Slack).

✨ Features Implemented
Backend
✅ Scheduler: Delayed jobs using BullMQ (no cron).

✅ Persistence: Data survives server/docker restarts.

✅ Rate Limiting: Prevents spam via Redis and triggers Slack alerts.

✅ Concurrency: Controlled processing with BullMQ limiter.

✅ Idempotency: jobId = emailId + DB status check.

✅ Elasticsearch Search: GET /api/emails/search?q=....

✅ Live BullMQ Dashboard: @bull-board/express at /admin/queues.

✅ Google OAuth: Passport.js + JWT.

✅ Slack OAuth + Live Notification: chat.postMessage on rate-limit hit.

Frontend
✅ Login: Secure Google OAuth 2.0 integration.

✅ Dashboard: View all emails categorized by status (Scheduled, Sent, Failed).

✅ Compose: Upload CSV, set time, and schedule bulk emails.

✅ Tables: Live data table with status badges.

✅ Loading & Empty States for all tables.

✅ Header: User name, email, avatar, logout.

✅ Error Handling: Toasts on API failures.

Setup & Infra
✅ Docker Compose for Redis, PostgreSQL, Elasticsearch.

✅ Separate API & Worker processes for fault isolation.

✅ Environment-based configuration for rate limits, concurrency, delays.

✅ SQL migration script for schema initialization.

📂 Project Structure
text
email-scheduler/
│
├── backend/
│   ├── migrations/
│   │   └── 001_init.sql
│   ├── src/
│   │   ├── auth/
│   │   │   └── passport.ts
│   │   ├── config/
│   │   │   ├── db.ts
│   │   │   └── redis.ts
│   │   ├── queues/
│   │   │   └── emailQueue.ts
│   │   ├── services/
│   │   │   ├── slack.ts
│   │   │   └── elastic.ts
│   │   ├── index.ts        # Express API
│   │   └── worker.ts       # BullMQ worker
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── api/client.ts
│   │   ├── components/
│   │   │   ├── ComposeModal.tsx
│   │   │   ├── EmailTable.tsx
│   │   │   └── Header.tsx
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   └── Dashboard.tsx
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── tailwind.config.js
│
├── assets/
│   ├── login.png
│   ├── dashboard-scheduled.png
│   ├── dashboard-sent.png
│   ├── compose-modal.png
│   ├── slack-notification.png
│   └── bull-board.png
│
├── docker-compose.yml
├── .gitignore
└── README.md
📸 Screenshots
🔐 Login Page
https://assets/login.png

📅 Scheduled Emails
https://assets/dashboard-scheduled.png

✅ Sent Emails
https://assets/dashboard-sent.png

📝 Compose New Email
https://assets/compose-modal.png

🔔 Slack Rate Limit Notification
https://assets/slack-notification.png

📊 BullMQ Dashboard
https://assets/bull-board.png

💡 Assumptions, Shortcuts & Trade-offs
Ethereal Email: Used instead of a real provider (like SendGrid or AWS SES) to keep the assignment testable without paid API keys. The app auto-generates test credentials on worker startup.

Slack Channel: The channel is hardcoded to #all-hs for demonstration purposes.

User Mapping for Slack: In the OAuth callback, the Slack token is currently saved to the first user found in the DB (for demo simplicity) rather than strictly mapping to the logged-in JWT user.

Elasticsearch: Included in Docker compose, but full search indexing is kept minimal to focus on the core scheduling and rate-limiting requirements.

Raw SQL (pg) instead of ORM — chosen for transparency and to keep the schema visible in one migration file.

Separate API and Worker processes — avoids a monolithic single-process design and matches real production patterns.

Redis INCR for rate limiting — DB-based counters would work but are slower and risk row-locking under heavy concurrency.

job.moveToDelayed for rescheduling — preserves order; an alternative would be a second "retry" queue, but that adds complexity.

🚀 Future Improvements
Add email open/click tracking

Support HTML email templates

Add Redis clustering for higher throughput

Multi-tenant billing integration

Deploy as a managed SaaS

Support email attachments

Add Sentry/observability integration

📚 References
BullMQ Documentation — https://docs.bullmq.io

Express.js Documentation — https://expressjs.com

PostgreSQL Documentation — https://www.postgresql.org/docs

Ethereal Email — https://ethereal.email

Elasticsearch Documentation — https://www.elastic.co/guide

Slack OAuth v2 — https://api.slack.com/authentication/oauth-v2

Passport.js — https://www.passportjs.org

React — https://react.dev

Tailwind CSS — https://tailwindcss.com

