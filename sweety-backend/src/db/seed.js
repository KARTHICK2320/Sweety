import 'dotenv/config';
import bcrypt from 'bcryptjs';
import pool from '../db.js';
import { addDays, getTodayInTimeZone } from '../utils/dateRanges.js';
import { readingSlots } from '../utils/validation.js';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set before seeding the database.');

const client = await pool.connect();
try {
  await client.query('BEGIN');
  const passwordHash = await bcrypt.hash('demo1234', 10);
  const userResult = await client.query(
    `INSERT INTO users (name, email, password_hash)
     VALUES ('Demo user', 'demo@sweety.app', $1)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [passwordHash],
  );
  const userId = userResult.rows[0].id;
  const todayDate = getTodayInTimeZone();

  for (let daysAgo = 44; daysAgo >= 0; daysAgo -= 1) {
    if (daysAgo % 9 === 7) continue;
    const readingDate = addDays(todayDate, -daysAgo);
    const readingCount = 2 + (daysAgo % 3);
    for (let readingIndex = 0; readingIndex < readingCount; readingIndex += 1) {
      const slotIndex = (daysAgo + readingIndex) % readingSlots.length;
      const value = 80 + ((daysAgo * 7 + readingIndex * 13) % 101);
      await client.query(
        `INSERT INTO readings (user_id, reading_date, slot, value)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
        [userId, readingDate, slotIndex, value],
      );
    }
  }

  await client.query('COMMIT');
  console.log('Demo user and sample readings are ready.');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
  await pool.end();
}
