import { Worker, Job } from 'bullmq';
import nodemailer, { Transporter } from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

import { redisConnection } from './config/redis';
import { db } from './config/db';
import { notifySlackIfNeeded } from './services/slack';
import { emailQueue } from './queues/emailQueue'; // <-- Naya import add kiya hai

let transporter: Transporter;

(async () => {
  const testAccount = await nodemailer.createTestAccount();
  transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: { user: testAccount.user, pass: testAccount.pass },
  });
  console.log('✅ Ethereal ready:', testAccount.user);

  const worker = new Worker(
    'email-send',
    async (job: Job) => {
      const { emailId } = job.data;

      // 1. Fetch email
      const { rows } = await db.query('SELECT * FROM emails WHERE id=$1', [emailId]);
      const email = rows[0];
      if (!email || email.status === 'sent') return;

      // 2. Rate limit via Redis
      const hourWindow = new Date().toISOString().slice(0, 13);
      const rateKey = `rate:${email.sender_email}:${hourWindow}`;
      const count = await redisConnection.incr(rateKey);
      if (count === 1) await redisConnection.expire(rateKey, 3600);

      const limit = Number(process.env.MAX_EMAILS_PER_HOUR_PER_SENDER || 100);
      
      if (count > limit) {
        console.log(`⚠️ Rate limit hit for ${email.sender_email}. Rescheduling.`);
        
        // Naya job schedule karo agle ghante ke liye (Purane job ko chedne ki zaroorat nahi)
        const now = new Date();
        const msToNextHour = (60 - now.getMinutes()) * 60000 - now.getSeconds() * 1000 - now.getMilliseconds();
        
        await emailQueue.add('send', { emailId: email.id }, { delay: msToNextHour });

        // Slack Notification bhejo
        await notifySlackIfNeeded(email.user_id, email.sender_email);
        
        // Purana job safely complete ho jayega, koi lock error nahi aayega
        return; 
      }

      // 3. Send email
      try {
        const info = await transporter.sendMail({
          from: email.sender_email,
          to: email.recipient_email,
          subject: email.subject,
          text: email.body,
        });
        console.log('📧 Sent to', email.recipient_email, nodemailer.getTestMessageUrl(info));

        await db.query(
          "UPDATE emails SET status='sent', sent_at=NOW() WHERE id=$1",
          [emailId]
        );
      } catch (err: any) {
        await db.query(
          "UPDATE emails SET status='failed', error_message=$1 WHERE id=$2",
          [err.message, emailId]
        );
        throw err;
      }
    },
    {
      connection: redisConnection,
      concurrency: Number(process.env.WORKER_CONCURRENCY || 5),
      // lockDuration aur limiter hata diya hai kyunki humne logic hi change kar diya hai
    }
  );

  worker.on('completed', (job) => console.log('✅ job', job.id));
  worker.on('failed', (job, err) => console.log('❌ job', job?.id, err.message));

  console.log('✅ Worker started');
})();