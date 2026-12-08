import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import spaceRoutes from './routes/spaceRoutes.js';
import statusRoutes from './routes/statusRoutes.js';
import calendarRoutes from './routes/calendarRoutes.js';
import countdownRoutes from './routes/countdownRoutes.js';
import bookmarkRoutes from './routes/bookmarkRoutes.js';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'gj-server' });
});

app.use('/api/auth', authRoutes);
app.use('/api', spaceRoutes);
app.use('/api/status', statusRoutes);
app.use('/api', calendarRoutes);
app.use('/api/countdowns', countdownRoutes);
app.use('/api/bookmarks', bookmarkRoutes);

app.use((_req, res) => {
  res.status(404).json({ detail: 'Route not found.' });
});

export default app;
