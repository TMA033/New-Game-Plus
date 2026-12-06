import pg from 'pg';
import dotenv from 'dotenv';
import { attachDatabasePool } from '@vercel/functions';


dotenv.config();


const { Pool } = pg;


export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 5000,
  connectionTimeoutMillis: 10000
});

if (process.env.VERCEL === '1') {
  attachDatabasePool(pool);
}