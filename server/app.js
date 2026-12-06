import express from 'express';
import cookieParser from 'cookie-parser';
import 'dotenv/config';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRouter from './routes/auth.js';
import gamesRouter from './routes/games.js';
import eventsRouter from './routes/events.js';
import backlogRouter from './routes/backlog.js';

if (!process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET is not configured.');
}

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

app.use(express.json());
app.use(express.text());
app.use(cookieParser());

app.use('/api/auth', authRouter);
app.use('/api/games', gamesRouter);
app.use('/api/events', eventsRouter);
app.use('/api/backlog', backlogRouter);

export default app;