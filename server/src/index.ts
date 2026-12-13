import dotenv from 'dotenv';
dotenv.config();
dotenv.config({ path: '../.env' });
import cors from 'cors';
import express from 'express';
import { prisma } from './lib/prisma.js';
import { listingsRouter } from './routes/listings.js';
import { inquiriesRouter } from './routes/inquiries.js';
import { promosRouter } from './routes/promos.js';
import { analyticsRouter } from './routes/analytics.js';
import { UPLOADS_DIR, uploadsRouter } from './routes/uploads.js';
import { locationRouter } from './routes/location.js';
import { seoRouter } from './routes/seo.js';

const app = express();
const port = Number(process.env.PORT || 4000);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: [clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  }),
);
app.use(express.json({ limit: '25mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
  } catch (error) {
    console.error('Healthcheck error:', error);
    res.status(503).json({ status: 'error', database: 'disconnected' });
  }
});

app.use('/api/listings', listingsRouter);
app.use('/api/inquiries', inquiriesRouter);
app.use('/api/promos', promosRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/uploads', uploadsRouter);
app.use('/api/location', locationRouter);
app.use('/', seoRouter);

app.listen(port, () => {
  console.log(`NOMAD Motion API listening on http://localhost:${port}`);
});
