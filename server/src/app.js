import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import memberRoutes from './routes/members.js';
import emergencyRoutes from './routes/emergency.js';
import eventRoutes from './routes/events.js';
import announcementRoutes from './routes/announcements.js';
import adminRoutes from './routes/admin.js';
import partnerRoutes from './routes/partners.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'WIGO SOCIETY API', timestamp: new Date().toISOString() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/members', memberRoutes);
  app.use('/api/emergency', emergencyRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/announcements', announcementRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/partners', partnerRoutes);

  app.use((_req, res) => {
    res.status(404).json({ message: 'API route not found' });
  });

  return app;
}

