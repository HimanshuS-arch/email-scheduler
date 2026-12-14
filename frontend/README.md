markdown
# Email Scheduler

A full-stack email scheduling application built with React, Node.js, PostgreSQL, Redis (BullMQ), and TypeScript.

---

## 🚀 Installation & Setup

### 1. Clone the Repository
```bash
git clone https://github.com/HimanshuS-arch/email-scheduler.git
cd email-scheduler
2. Start Databases (Docker)
Ensure Docker Desktop is running. Start the required services (PostgreSQL, Redis, Elasticsearch) using:

bash
docker compose up -d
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
Run the API server (Terminal 1):

bash
npm run dev
Run the Background Worker (Terminal 2):

bash
cd backend
npm run worker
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
(Open http://localhost:5173 in your browser)

🏗️ Architecture Overview
How Scheduling Works:
The API receives the payload and stores the email record in PostgreSQL with a scheduled_at timestamp and scheduled status. It then adds a delayed job to the Redis queue using BullMQ.

How Persistence on Restart is Handled:
Because emails are saved in PostgreSQL and jobs are stored in Redis with a matching jobId, stopping or restarting the API, Worker, or Docker containers does not lose data. The Worker will pick up delayed jobs from Redis once it restarts.

How Rate Limiting & Concurrency are Implemented:

Rate Limiting: Uses Redis INCR keyed by sender_email + current hour. If the limit is exceeded, the worker reschedules the job to the next hour using job.moveToDelayed() and triggers a Slack notification.

Concurrency: BullMQ worker is configured with a specific concurrency limit and a minimum delay between emails to prevent spam and system overload.

✨ Features Implemented
Backend:

Scheduler: Delayed jobs using BullMQ.

Persistence: Data survives server/docker restarts.

Rate Limiting: Prevents spam via Redis and triggers Slack alerts.

Concurrency: Controlled processing with BullMQ limiter.

Frontend:

Login: Secure Google OAuth 2.0 integration.

Dashboard: View all emails categorized by status (Scheduled, Sent, Failed).

Compose: Upload CSV, set time, and schedule bulk emails.

Tables: Live data table with status badges.

💡 Assumptions, Shortcuts & Trade-offs
Ethereal Email: Used instead of a real provider (like SendGrid or AWS SES) to keep the assignment testable without paid API keys. The app auto-generates test credentials on worker startup.

Slack Channel: The channel is hardcoded to #all-hs for demonstration purposes.

User Mapping for Slack: In the OAuth callback, the Slack token is currently saved to the first user found in the DB (for demo simplicity) rather than strictly mapping to the logged-in JWT user.

Elasticsearch: Included in Docker compose, but full search indexing is kept minimal to focus on the core scheduling and rate-limiting requirements.