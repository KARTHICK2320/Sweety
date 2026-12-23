import cors from 'cors';
import express from 'express';
import defaultPool from './db.js';
import { createAuthRouter } from './routes/auth.js';
import { createReadingsRouter } from './routes/readings.js';
import { createReportsRouter } from './routes/reports.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

function getCorsOrigins() {
  const configuredOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  return configuredOrigins.includes('*') ? '*' : configuredOrigins;
}

export function createApp({ pool = defaultPool } = {}) {
  const app = express();
  app.use(cors({ origin: getCorsOrigins() }));
  app.use(express.json());
  app.get('/health', (request, response) => response.json({ status: 'ok' }));
  app.use('/auth', createAuthRouter(pool));
  app.use('/readings', createReadingsRouter(pool));
  app.use('/reports', createReportsRouter(pool));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

export default createApp;
