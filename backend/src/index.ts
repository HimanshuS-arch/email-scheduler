import express from 'express';
import passport from './auth/passport';
import jwt from 'jsonwebtoken';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

import { emailQueue } from './queues/emailQueue';
import { db } from './config/db';

const app = express();
app.use(cors());
app.use(express.json());

// Schedule endpoint
app.post('/api/emails/schedule', async (req, res) => {
  try {
    const { senderEmail, recipients, subject, body, startTime, delaySeconds } = req.body;

    // 1. Token se User ID nikaalo
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token provided' });
    const { userId } = jwt.verify(token, process.env.JWT_SECRET!) as any;

    const results = [];
    let time = new Date(startTime).getTime();

    for (const r of recipients) {
      const scheduledAt = new Date(time);

      // 2. Database mein save karte waqt user_id bhi daalo
      const inserted = await db.query(
        `INSERT INTO emails (user_id, sender_email, recipient_email, subject, body, scheduled_at, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'scheduled') RETURNING *`,
        [userId, senderEmail, r.email, subject, body, scheduledAt]
      );
      const email = inserted.rows[0];

      // 3. add delayed job
      const delay = Math.max(0, scheduledAt.getTime() - Date.now());
      await emailQueue.add(
        'send',
        { emailId: email.id },
        { delay, jobId: email.id, attempts: 3, backoff: { type: 'exponential', delay: 5000 } }
      );

      results.push(email.id);
      time += delaySeconds * 1000;
    }

    res.json({ scheduled: results.length, ids: results });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to schedule' });
  }
});

// List scheduled / sent
app.get('/api/emails', async (req, res) => {
  const status = req.query.status as string | undefined;
  const q = status
    ? await db.query('SELECT * FROM emails WHERE status=$1 ORDER BY scheduled_at DESC', [status])
    : await db.query('SELECT * FROM emails ORDER BY scheduled_at DESC');
  res.json(q.rows);
});

// Passport ko initialize karo
app.use(passport.initialize());

// 1. Jab user login button dabaye, toh use Google par bhejo
app.get('/api/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

// 2. Jab Google se wapas aaye (Callback)
app.get('/api/auth/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: `${process.env.FRONTEND_URL}/login` }),
  (req: any, res) => {
    const token = jwt.sign({ userId: req.user.id }, process.env.JWT_SECRET!, { expiresIn: '7d' });
    res.redirect(`${process.env.FRONTEND_URL}/dashboard?token=${token}`);
  }
);

// 3. Current User ki details nikalne ke liye
app.get('/api/auth/me', async (req, res) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'no token' });
  try {
    const { userId } = jwt.verify(token, process.env.JWT_SECRET!) as any;
    const { rows } = await db.query('SELECT id,email,name,avatar_url,slack_token FROM users WHERE id=$1', [userId]);
    res.json(rows[0]);
  } catch {
    res.status(401).json({ error: 'invalid token' });
  }
});

// Slack Install route
app.get('/api/slack/install', (req, res) => {
  const url = `https://slack.com/oauth/v2/authorize?client_id=${process.env.SLACK_CLIENT_ID}&scope=chat:write&redirect_uri=${encodeURIComponent(process.env.SLACK_REDIRECT_URI!)}`;
  res.redirect(url);
});

// Slack Callback route
app.get('/api/slack/callback', async (req, res) => {
  const code = req.query.code as string;
  const tokenResp = await fetch('https://slack.com/api/oauth.v2.access', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.SLACK_CLIENT_ID!,
      client_secret: process.env.SLACK_CLIENT_SECRET!,
      code,
      redirect_uri: process.env.SLACK_REDIRECT_URI!,
    }),
  });
  const data = await tokenResp.json();
  
  await db.query('UPDATE users SET slack_token=$1', [data.access_token]);
  res.redirect(`${process.env.FRONTEND_URL}/dashboard`);
});

app.listen(process.env.PORT, () => {
  console.log(`✅ API at http://localhost:${process.env.PORT}`);
});