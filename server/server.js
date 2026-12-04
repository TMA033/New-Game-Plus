import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import 'dotenv/config';
import process from 'node:process';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not configured.');
}

import authRouter from './routes/auth.js';
import gamesRouter from './routes/games.js';
import eventsRouter from './routes/events.js';
import backlogRouter from './routes/backlog.js'
import { pool } from './db.js';


const app = express();


app.use(helmet());

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: {
    message: 'Too many requests. Please try again later.'
  }
});

app.use('/api', apiLimiter);


app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.text()); // Handles IGDB query strings
app.use(cookieParser());


app.use('/api/auth', authRouter)
app.use('/api/games', gamesRouter);
app.use('/api/events', eventsRouter);
app.use('/api/backlog', backlogRouter);




const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});




pool.query('SELECT NOW()')
    .then(result => {
        console.log('Database connected!');
        console.log(result.rows[0]);
    })
    .catch(error => {
        console.error('Database connection failed:', error);
    });