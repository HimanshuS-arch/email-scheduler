import { db } from '../config/db';

export async function notifySlackIfNeeded(userId: string, senderEmail: string) {
  const { rows } = await db.query('SELECT slack_token FROM users WHERE id=$1', [userId]);
  const token = rows[0]?.slack_token;
  if (!token) return; 

  await fetch('https://slack.com/api/chat.postMessage', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      channel: '#all-hs',
      text: `🚨 Rate limit hit for ${senderEmail}. Emails rescheduled to next hour.`,
    }),
  });
}