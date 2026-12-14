# 📧 Email Scheduler – Full-Stack Email Job Scheduling Platform

A full-stack email scheduling application built with **React, TypeScript, Node.js, Express.js, PostgreSQL, Redis, and BullMQ**.

The platform allows authenticated users to schedule bulk emails, manage scheduled and sent messages, control sending frequency, and monitor background jobs through a dashboard.

It uses BullMQ delayed jobs for persistent scheduling, Ethereal Email for SMTP testing, Elasticsearch for email search, Google OAuth for authentication, and Slack notifications for rate-limit alerts.

---

## 🚀 Key Features

### Backend
- **Email Scheduling:** Schedule emails for specific dates and times using BullMQ delayed jobs.
- **Persistent Queue:** Redis stores scheduled jobs, allowing them to survive application restarts.
- **Database Storage:** PostgreSQL stores users, senders, email records and delivery statuses.
- **Idempotency:** Prevents duplicate scheduling and minimizes duplicate processing.
- **Worker Concurrency:** Configurable background worker concurrency.
- **Rate Limiting:** Redis-backed hourly sending limits for individual senders.
- **Email Throttling:** Configurable minimum delay between email sends.
- **SMTP Integration:** Send test emails using Ethereal Email and Nodemailer.
- **Email Search:** Elasticsearch integration for searching email records.
- **Queue Monitoring:** Bull Board provides real-time visibility into BullMQ queues.
- **Slack Notifications:** Slack OAuth integration and notifications when sending limits are reached.

### Frontend
- Google OAuth login.
- Responsive email management dashboard.
- Scheduled Emails and Sent Emails sections.
- Compose New Email interface.
- CSV upload and email address extraction.
- Configurable scheduling time and sending limits.
- Email status tracking.
- Loading indicators, empty states and error handling.
- User profile with name, email and avatar.
- Logout functionality.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL |
| Database access | PostgreSQL (`pg`) |
| Queue | BullMQ |
| Queue storage | Redis |
| Email service | Nodemailer, Ethereal Email |
| Search | Elasticsearch |
| Authentication | Google OAuth 2.0, Passport.js, JWT |
| Notifications | Slack OAuth 2.0, Slack Web API |
| Queue monitoring | Bull Board |
| Infrastructure | Docker Compose |

---

## 🏗️ System Architecture

```text
                  USER
                    |
                    v
             REACT DASHBOARD
                    |
                    v
              EXPRESS API
                    |
          +---------+---------+
          |         |         |
          v         v         v
      PostgreSQL  Redis   Elasticsearch
          |         |
          |         v
          |      BullMQ Queue
          |         |
          |         v
          |      EMAIL WORKER
          |         |
          |         v
          |      Ethereal SMTP
          |         |
          v         v
           EMAIL STATUS
                    |
                    v
              DASHBOARD

             SLACK API
          Rate Limit Alerts
```

### Project Structure

```text
email-scheduler/
│
├── backend/
│   ├── migrations/
│   │   └── 001_init.sql
│   │
│   ├── src/
│   │   ├── auth/
│   │   │   └── passport.ts
│   │   │
│   │   ├── config/
│   │   │   ├── db.ts
│   │   │   └── redis.ts
│   │   │
│   │   ├── queues/
│   │   │   └── emailQueue.ts
│   │   │
│   │   ├── services/
│   │   │   ├── slack.ts
│   │   │   └── elastic.ts
│   │   │
│   │   ├── index.ts
│   │   └── worker.ts
│   │
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.ts
│   │   │
│   │   ├── components/
│   │   │   ├── ComposeModal.tsx
│   │   │   ├── EmailTable.tsx
│   │   │   └── Header.tsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Login.tsx
│   │   │   └── Dashboard.tsx
│   │   │
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   ├── package.json
│   └── tailwind.config.js
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

---

## 📋 Prerequisites

Install the following before running the application:

| Software | Requirement |
|---|---|
| Node.js | Version 18 or higher |
| npm | Included with Node.js |
| Docker Desktop | Latest stable version |
| Git | Latest stable version |
| VS Code | Recommended editor |

You will also need:

- A Google Cloud account for Google OAuth credentials.
- A Slack workspace for Slack application integration.
- Internet access for OAuth and Ethereal SMTP.

Verify installations:

```bash
node --version
npm --version
docker --version
git --version
```

---

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/HimanshuS-arch/email-scheduler.git

cd email-scheduler
```

### 2. Start Infrastructure Services

Start PostgreSQL, Redis and Elasticsearch using Docker Compose.

```bash
docker compose up -d
```

Check running containers:

```bash
docker ps
```

The services should be accessible at:

| Service | Address |
|---|---|
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |
| Elasticsearch | http://localhost:9200 |

### 3. Backend Setup

Open a terminal:

```bash
cd backend
npm install
```

Create a `.env` file inside the backend directory.

#### Backend Environment Variables

```env
# Database
DATABASE_URL=postgresql://admin:admin123@localhost:5432/email_scheduler

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Server
PORT=3001
JWT_SECRET=replace_with_a_secure_random_secret
FRONTEND_URL=http://localhost:5173

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Slack OAuth
SLACK_CLIENT_ID=
SLACK_CLIENT_SECRET=
SLACK_REDIRECT_URI=http://localhost:3001/api/slack/callback

# Email Rate Limiting
MAX_EMAILS_PER_HOUR_PER_SENDER=100

# Worker Configuration
WORKER_CONCURRENCY=5
MIN_DELAY_BETWEEN_EMAILS_MS=2000

# Ethereal SMTP (optional fixed credentials)
ETHEREAL_USER=
ETHEREAL_PASS=
```

Run database migrations:

```bash
npm run migrate
```

Start the backend API:

```bash
npm run dev
```

Start the background worker in a separate terminal:

```bash
cd backend
npm run worker
```

**Important:** The API server and email worker are separate processes. Both must be running for the application to accept and process scheduled emails.

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:3001
```

Start the frontend:

```bash
npm run dev
```

Open the application:

http://localhost:5173

---

## 📧 Ethereal Email Configuration

Ethereal Email is a fake SMTP service used for development and testing.

It allows the application to send test messages without delivering them to real recipients.

### Automatic Account Creation

Nodemailer can generate an Ethereal test account programmatically:

```typescript
const testAccount = await nodemailer.createTestAccount();
```

Use the generated credentials to configure the SMTP transporter.

```typescript
const transporter = nodemailer.createTransport({
  host: "smtp.ethereal.email",
  port: 587,
  secure: false,
  auth: {
    user: testAccount.user,
    pass: testAccount.pass
  }
});
```

After sending an email:

```typescript
const info = await transporter.sendMail({
  from: testAccount.user,
  to: "test@example.com",
  subject: "Scheduled Email",
  text: "This is a test email."
});

console.log(nodemailer.getTestMessageUrl(info));
```

The generated preview URL allows you to inspect the email in your browser.

No actual recipient inbox is used.

Documentation: https://ethereal.email

---

## 🔐 Google OAuth Setup

Google OAuth provides authentication for dashboard users.

1. Visit https://console.cloud.google.com
2. Create a Google Cloud project.
3. Configure the OAuth consent screen.
4. Select External where appropriate.
5. Create OAuth credentials.
6. Choose Web Application.
7. Configure the authorized redirect URI:

```text
http://localhost:3001/api/auth/google/callback
```

8. Copy the Client ID and Client Secret into `backend/.env`.

The application uses Google authentication to identify users and provide access to their email dashboard.

---

## 🔔 Slack OAuth Setup

Slack integration provides notifications when a sender reaches the configured hourly sending limit.

### Configuration

1. Visit https://api.slack.com/apps
2. Create a new Slack application.
3. Select the desired workspace.
4. Navigate to OAuth & Permissions.
5. Add the following Bot Token Scope:

```text
chat:write
```

6. Configure the redirect URL:

```text
http://localhost:3001/api/slack/callback
```

7. Install the app in your workspace.
8. Configure the Client ID and Client Secret in `backend/.env`.

### Notification Workflow

```text
Email Worker
     |
     v
Hourly Limit Reached
     |
     v
Check Slack Connection
     |
     v
Slack API: chat.postMessage
     |
     v
Notification Delivered
```

Notifications should be sent only when the user has successfully connected Slack.

If Slack is disconnected, email scheduling and processing must continue normally.

---

## ⚙️ How Email Scheduling Works

The application uses BullMQ delayed jobs rather than cron jobs.

### Scheduling Workflow

1. The frontend sends an email scheduling request to the Express API.
2. The API validates the request.
3. Email records are saved in PostgreSQL.
4. BullMQ creates delayed jobs in Redis.
5. The worker waits until each job becomes eligible.
6. The worker checks the email status and sending limits.
7. Nodemailer sends the email through Ethereal SMTP.
8. PostgreSQL is updated with the delivery status.
9. Elasticsearch indexes the updated email record.

### Example BullMQ Job

```typescript
await emailQueue.add(
  "send",
  { emailId },
  {
    delay: Math.max(0, scheduledAt - Date.now()),
    jobId: emailId,
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 5000
    },
    removeOnComplete: false
  }
);
```

The unique job ID helps prevent duplicate queue entries.

---

## 🔄 Persistence and Restart Recovery

The application uses two persistent storage systems:

**PostgreSQL**
- Stores email information.
- Maintains email status.
- Stores user and sender information.

**Redis**
- Stores BullMQ jobs.
- Maintains delayed job scheduling information.
- Stores rate-limit counters.

Because the jobs are stored in Redis and email records are stored in PostgreSQL, restarting the API or worker does not require recreating all scheduled emails.

When the worker starts again, BullMQ resumes processing eligible jobs.

The application also needs reconciliation between database records and queue jobs to recover from partial scheduling failures.

### Idempotency

Idempotency is implemented through:

- Unique email IDs.
- Unique BullMQ job IDs.
- Database status checks.
- Atomic state transitions before processing.

These mechanisms reduce duplicate scheduling and duplicate processing.

SMTP delivery cannot guarantee exactly-once delivery across every possible crash scenario, so ambiguous failures must be handled carefully.

---

## 🚦 Rate Limiting and Concurrency

The scheduler supports configurable sending limits and worker concurrency.

### 1. Per-Sender Hourly Rate Limit

Example:

```env
MAX_EMAILS_PER_HOUR_PER_SENDER=100
```

Each sender has an independent hourly sending limit.

Redis-backed counters allow multiple workers to share the same rate-limit state.

Example:

```text
Sender A: 100 emails/hour
Sender B: 100 emails/hour

Sender A reaches 100:
New jobs are delayed.

Sender B:
Can continue sending independently.
```

The rate-limit reservation should use atomic Redis operations to avoid exceeding the configured limit when multiple workers process jobs simultaneously.

### 2. Minimum Delay Between Emails

Example:

```env
MIN_DELAY_BETWEEN_EMAILS_MS=2000
```

This configures a minimum interval of two seconds between sends within the configured sending scope.

### 3. Worker Concurrency

Example:

```env
WORKER_CONCURRENCY=5
```

BullMQ workers process jobs with configurable concurrency.

### 4. Behavior Under Load

The scheduler is designed to handle large batches of scheduled emails.

For example, when 1,000 emails are scheduled for approximately the same time:

- Jobs are placed in Redis.
- Workers process eligible jobs according to concurrency and throttling rules.
- Hourly limits are enforced per sender.
- Excess jobs are delayed instead of permanently discarded.
- Slack notifications are generated for rate-limit events when connected.

The queue gradually processes pending jobs without requiring cron jobs.

---

## 🔍 Elasticsearch Integration

Elasticsearch provides search functionality for email records.

The intended workflow is:

```text
PostgreSQL
    |
    v
Email Record Updated
    |
    v
Elasticsearch Indexing
    |
    v
Search API
    |
    v
Frontend Search Results
```

Example endpoint:

```http
GET /api/emails/search?q=example
```

The search index should contain relevant email fields such as:

- Recipient
- Subject
- Status
- Sender
- Scheduled time
- Sent time

PostgreSQL remains the source of truth; Elasticsearch is used as a searchable index.

---

## 📊 BullMQ Dashboard

Bull Board provides a web interface for monitoring background queues.

It allows developers to inspect:

- Waiting jobs
- Active jobs
- Delayed jobs
- Completed jobs
- Failed jobs

Example dashboard route:

```text
http://localhost:3001/admin/queues
```

The dashboard should be protected by authentication or administrative access controls.

---

## 🔌 API Overview

The following is the intended API structure. Verify the actual route implementations before treating every endpoint as available.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/auth/google` | Start Google login |
| GET | `/api/auth/google/callback` | Handle Google OAuth callback |
| GET | `/api/auth/me` | Get authenticated user |
| POST | `/api/auth/logout` | Logout |
| POST | `/api/emails/schedule` | Schedule emails |
| GET | `/api/emails/scheduled` | Get scheduled emails |
| GET | `/api/emails/sent` | Get sent emails |
| GET | `/api/emails/search?q=` | Search email records |
| GET | `/api/slack/connect` | Start Slack OAuth |
| GET | `/api/slack/callback` | Handle Slack OAuth callback |
| POST | `/api/slack/disconnect` | Disconnect Slack |

---

## 🧪 Testing Checklist

Before submission, verify the following:

### Email Scheduling
- [ ] Schedule an email for a future time.
- [ ] Verify it appears in Scheduled Emails.
- [ ] Verify the worker processes it at the correct time.
- [ ] Verify the Ethereal preview URL.

### Persistence
- [ ] Schedule an email.
- [ ] Stop the worker.
- [ ] Restart the worker.
- [ ] Verify the scheduled email is processed.
- [ ] Restart Redis and PostgreSQL containers and verify persistent state.

### Idempotency
- [ ] Submit the same idempotency key twice.
- [ ] Verify duplicate scheduling is rejected or returns the existing record.
- [ ] Verify already-sent emails are not sent again.

### Rate Limiting
- [ ] Configure a small hourly limit.
- [ ] Schedule more emails than the configured limit.
- [ ] Verify excess jobs are delayed.
- [ ] Verify Slack notification delivery.

### Frontend
- [ ] Google login works.
- [ ] User profile is displayed.
- [ ] CSV upload detects email addresses.
- [ ] Scheduled Emails table loads.
- [ ] Sent Emails table loads.
- [ ] Empty and loading states work.
- [ ] Logout works.

### Search and Monitoring
- [ ] Elasticsearch indexing works.
- [ ] Search returns matching records.
- [ ] Bull Board displays queue states.

---

## 🔒 Security Considerations

- Store secrets in environment variables.
- Never commit `.env` files.
- Validate incoming API requests.
- Protect authenticated routes.
- Use secure session or JWT handling.
- Validate OAuth state and redirect URIs.
- Encrypt or securely protect stored OAuth tokens.
- Restrict access to Bull Board.
- Apply appropriate API rate limits.
- Never expose SMTP credentials or OAuth secrets to the frontend.

---

## 💡 Assumptions and Trade-offs

1. **Ethereal Email:** Used for testing instead of a production email provider. Emails are previewed rather than delivered to real inboxes.

2. **Separate Worker Process:** The worker runs independently of the Express API for better process isolation.

3. **Redis Rate Limiting:** Redis-backed counters are used to share rate-limit state between worker instances.

4. **PostgreSQL:** Acts as the primary persistent store, while Elasticsearch supports searching.

5. **SMTP Delivery:** Exactly-once delivery cannot be guaranteed across every crash scenario using ordinary SMTP alone.

6. **Slack Notifications:** Notifications require an active Slack connection and valid OAuth permissions.

7. **Scalability:** Multiple workers can process jobs, subject to shared sender limits and provider throttling.

---

## 🔮 Future Improvements

- Email open and click tracking.
- HTML email templates.
- Attachments support.
- Multiple production SMTP providers.
- Redis clustering.
- Advanced analytics and reporting.
- Multi-tenant organization management.
- Retry monitoring and dead-letter handling.
- Distributed tracing and error monitoring.

---

## 📚 Documentation and References

- BullMQ: https://docs.bullmq.io
- Express.js: https://expressjs.com
- React: https://react.dev
- TypeScript: https://www.typescriptlang.org
- PostgreSQL: https://www.postgresql.org/docs
- Redis: https://redis.io/docs
- Ethereal Email: https://ethereal.email
- Nodemailer: https://nodemailer.com
- Elasticsearch: https://www.elastic.co/guide
- Slack API: https://api.slack.com
- Google OAuth: https://developers.google.com/identity/protocols/oauth2
- Docker: https://docs.docker.com

---

## 👨‍💻 Author

**Himanshu Saroj**

GitHub: https://github.com/HimanshuS-arch

---

## 📄 License

This project was developed as part of a Full-Stack Software Development Intern assignment for ReachInbox / Outbox Labs.

