import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { db } from '../config/db';

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL: 'http://localhost:3001/api/auth/google/callback',
    },
    async (_accessToken, _refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0].value!;
        // Check karo ki user pehle se database mein hai ya nahi
        const existing = await db.query('SELECT * FROM users WHERE google_id=$1', [profile.id]);
        if (existing.rows.length) return done(null, existing.rows[0]);

        // Agar naya user hai toh database mein save karo
        const created = await db.query(
          `INSERT INTO users (google_id, email, name, avatar_url)
           VALUES ($1,$2,$3,$4) RETURNING *`,
          [profile.id, email, profile.displayName, profile.photos?.[0].value]
        );
        return done(null, created.rows[0]);
      } catch (e) {
        return done(e as Error);
      }
    }
  )
);

export default passport;