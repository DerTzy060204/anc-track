import 'dotenv/config';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { sendError } from './http.js';
import auditLogsRouter from './routes/auditLogs.js';
import authRouter from './routes/auth.js';
import facilitiesRouter from './routes/facilities.js';
import notificationsRouter from './routes/notifications.js';
import patientsRouter from './routes/patients.js';
import settingsRouter from './routes/settings.js';
import labsRouter from './routes/labs.js';
import visitsRouter from './routes/visits.js';
import usersRouter from './routes/users.js';

const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({
  credentials: true,
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Origin is not allowed by CORS.'));
  },
}));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.use('/api/auth/login', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sign-in attempts. Try again later.', code: 'rate_limited' },
}));

app.use('/api/auth/forgot-password', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many password reset requests. Try again later.', code: 'rate_limited' },
}));

app.use('/api/auth/reset-password', rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many password reset attempts. Try again later.', code: 'rate_limited' },
}));

app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/facilities', facilitiesRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/audit-logs', auditLogsRouter);
app.use('/api/labs', labsRouter);
app.use('/api/visits', visitsRouter);

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found.', code: 'not_found' });
});
app.use(sendError);

export default app;
