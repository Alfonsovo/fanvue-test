import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { seedDatabase } from './data/seed.js';
import payoutsRouter from './routes/payouts.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req: Request, _res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/payouts', payoutsRouter);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Endpoint not found' } });
});

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[ERROR]', err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
});

// Seed & start
seedDatabase();

app.listen(PORT, () => {
  console.log(`\n🚀 Fanvue API running on http://localhost:${PORT}\n`);
  console.log('Endpoints:');
  console.log('  GET  /api/payouts');
  console.log('  GET  /api/payouts/snapshot');
  console.log('  GET  /api/payouts/:id');
  console.log('  POST /api/payouts/:id/approve');
  console.log('  POST /api/payouts/:id/hold');
  console.log('  POST /api/payouts/:id/reject\n');
});
