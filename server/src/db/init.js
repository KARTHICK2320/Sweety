import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pool from '../db.js';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL must be set before initializing the database.');

const schemaPath = fileURLToPath(new URL('../../db/schema.sql', import.meta.url));
const schema = await readFile(schemaPath, 'utf8');
await pool.query(schema);
await pool.end();
console.log('Sweety database schema is ready.');
