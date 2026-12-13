# Email Scheduler
markdown
# 🚀 Email Scheduler - Full-stack Assignment

A production-grade email scheduling service with a dashboard, built using **BullMQ, Redis, PostgreSQL, Express, and React**. This system supports delayed jobs, configurable rate limiting, worker concurrency, persistence across restarts, and Google OAuth.

## 📋 Table of Contents
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Prerequisites](#-prerequisites)
- [Installation & Setup](#-installation--setup)
- [Running the Application](#-running-the-application)
- [Architecture & Implementation](#-architecture--implementation)
- [API Documentation](#-api-documentation)
- [Environment Variables](#-environment-variables)
- [Project Structure](#-project-structure)

## ✨ Features

**Backend Features:**
- ✅ **Email Scheduling with BullMQ**: Delayed jobs used for scheduling (NO cron jobs).
- ✅ **Rate Limiting**: Configurable per-sender hourly limits using Redis `INCR`.
- ✅ **Worker Concurrency**: Parallel workers processing emails safely.
- ✅ **Delay Between Emails**: Configurable delay to mimic throttling.
- ✅ **Persistence**: Survives server restarts without losing scheduled jobs.
- ✅ **Idempotency**: Emails are never sent twice (checked via DB status).
- ✅ **Slack Integration**: Real-time alerts when rate limits are hit.
- ✅ **Ethereal SMTP**: Fake email sending for safe testing.

**Frontend Features:**
- ✅ **Google OAuth Login**: Secure login using OAuth 2.0.
- ✅ **Dashboard**: Clean UI with Scheduled and Sent tabs.
- ✅ **Email Composition**: Subject, body, CSV upload, and scheduling.
- ✅ **Real-time Status**: Loading states, toasts, and empty states.

## 🛠 Tech Stack
- **Backend**: Node.js, Express, TypeScript
- **Queue/Redis**: BullMQ, ioredis
- **Database**: PostgreSQL (Raw SQL with `pg` driver)
- **Frontend**: React, Vite, TypeScript, Tailwind CSS
- **Authentication**: Passport.js (Google OAuth), JWT
- **Infrastructure**: Docker & Docker Compose

## 📦 Prerequisites
Ensure you have the following installed:
- Node.js (v18+)
- Docker Desktop (For PostgreSQL, Redis, and Elasticsearch)
- Git

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/YOUR_USERNAME/email-scheduler.git
cd email-scheduler
2. Start the Databases
Make sure Docker is running. In the root directory:

bash
docker compose up -d
(This starts PostgreSQL on 5432, Redis on 6379, and Elasticsearch on 9200).

3. Backend Setup
bash
cd backend
npm install
Create a .env file in the backend/ directory (refer to Environment Variables).
Run the migrations to create tables:

bash
docker cp migrations/001_init.sql email-scheduler-postgres-1:/tmp/init.sql
docker exec -it email-scheduler-postgres-1 psql -U admin -d email_scheduler -f /tmp/init.sql
4. Frontend Setup
Open a new terminal:

bash
cd frontend
npm install
Create a .env file in the frontend/ directory:

env
VITE_API_URL=http://localhost:3001
▶️ Running the Application
You need 3 terminals to run the full stack.

Terminal 1 (Backend API):

bash
cd backend
npm run dev
(Runs on http://localhost:3001)

Terminal 2 (Worker):

bash
cd backend
npm run worker
(Processes the email queue)

Terminal 3 (Frontend):

bash
cd frontend
npm run dev
(Runs on http://localhost:5173)

🏗 Architecture & Implementation
How Scheduling Works
NO CRON JOBS USED. We use BullMQ's delayed jobs.

When an email is scheduled, an API request hits the backend.

The email is saved in PostgreSQL with status scheduled.

A delayed job is added to Redis with a calculated delay (scheduledTime - now).

When the delay expires, the Worker picks it up and sends the email.

Persistence Strategy (Restart Recovery)
All scheduled jobs are stored in Redis. BullMQ automatically recovers pending and delayed jobs.

Email data is stored in PostgreSQL.

If the server or Docker containers restart, the worker checks the DB status to ensure idempotency (no duplicate emails) and processes pending jobs.

Rate Limiting & Concurrency
Rate Limit: Implemented via Redis INCR command. Key format: rate:{sender_email}:{YYYY-MM-DD-HH}. If limit exceeded, the job is rescheduled to the next hour using job.moveToDelayed(), and a Slack notification is fired.

Concurrency: BullMQ is configured with WORKER_CONCURRENCY=5 (parallel processing) and MIN_DELAY_BETWEEN_EMAILS_MS=2000 (minimum delay).

📡 API Documentation
Base URL: http://localhost:3001/api

1. Schedule Emails (POST /emails/schedule)
Request Body:

json
{
  "senderEmail": "sender@test.com",
  "recipients": [{"email": "user1@example.com"}, {"email": "user2@example.com"}],
  "subject": "Test Subject",
  "body": "Test Body",
  "startTime": "2026-01-01T10:00:00Z",
  "delaySeconds": 30
}
2. Get Emails (GET /emails?status=scheduled)
Fetches emails filtered by status (scheduled, sent, or failed).

3. Google Auth (GET /auth/google)
Redirects to Google OAuth login.

4. Slack Auth (GET /slack/install)
Redirects to Slack OAuth for workspace integration.

🔐 Environment Variables
Backend (.env)

env
PORT=3001
DATABASE_URL=postgresql://admin:admin123@localhost:5432/email_scheduler
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your_super_secret_key
FRONTEND_URL=http://localhost:5173

# Google OAuth
GOOGLE_CLIENT_ID=your_google_id
GOOGLE_CLIENT_SECRET=your_google_secret

# Slack API
SLACK_CLIENT_ID=your_slack_id
SLACK_CLIENT_SECRET=your_slack_secret
SLACK_REDIRECT_URI=http://localhost:3001/api/slack/callback

# Rate Limiting
WORKER_CONCURRENCY=5
MIN_DELAY_BETWEEN_EMAILS_MS=2000
MAX_EMAILS_PER_HOUR_PER_SENDER=100
📁 Project Structure
text
email-scheduler/
├── backend/
│   ├── migrations/          # Raw SQL schema
│   ├── src/
│   │   ├── auth/            # Passport Google OAuth
│   │   ├── config/          # DB & Redis connections
│   │   ├── queues/          # BullMQ queue setup
│   │   ├── services/        # Slack API integration
│   │   ├── index.ts         # Express API entry point
│   │   └── worker.ts        # BullMQ Worker entry point
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios setup
│   │   ├── components/      # React components (ComposeModal)
│   │   ├── pages/           # Login & Dashboard pages
│   │   └── App.tsx          # React Router setup
│   └── .env
└── docker-compose.yml       # Postgres, Redis, Elasticsearch
💡 Assumptions & Trade-offs
Raw SQL over ORM: Used pg with raw SQL instead of Prisma/TypeORM for maximum performance and explicit control over DB queries.

Ethereal Email: Used for testing to avoid real email API keys. Previews are available at Ethereal.

Slack Integration Demo: For simplicity, the Slack OAuth token saves to the latest logged-in user in the DB.


