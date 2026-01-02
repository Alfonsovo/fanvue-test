import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { seedDatabase } from './data/seed.js';
import payoutsRouter from './routes/payouts.js';
import creatorsRouter from './routes/creators.js';
import fraudRouter from './routes/fraud.js';

// ============================================
// SERVER SETUP
// ============================================

const app = express();
const PORT = process.env.PORT || 3001;

// ============================================
// MIDDLEWARE
// ============================================

// CORS - In production, this would be configured with specific origins
app.use(cors());

// Parse JSON bodies
app.use(express.json());

// Request logging middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ============================================
// ROUTES
// ============================================

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// Mount route modules
app.use('/api/payouts', payoutsRouter);
app.use('/api/creators', creatorsRouter);
app.use('/api/fraud', fraudRouter);

// ============================================
// ERROR HANDLING
// ============================================

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint not found',
    },
  });
});

// Global error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[ERROR]', err);
  res.status(500).json({
    error: {
      code: 'INTERNAL_ERROR',
      message: 'An unexpected error occurred',
    },
  });
});

// ============================================
// SERVER STARTUP
// ============================================

// Seed the database before starting
seedDatabase();

app.listen(PORT, () => {
  console.log('');
  console.log('========================================');
  console.log(`🚀 Fanvue Funds Console API`);
  console.log(`   Running on http://localhost:${PORT}`);
  console.log('========================================');
  console.log('');
  console.log('📋 Available endpoints:');
  console.log('   GET  /api/health              - Health check');
  console.log('   GET  /api/payouts             - List payouts');
  console.log('   GET  /api/payouts/snapshot    - Funds snapshot');
  console.log('   GET  /api/payouts/:id         - Payout details');
  console.log('   POST /api/payouts/:id/approve - Approve payout');
  console.log('   POST /api/payouts/:id/hold    - Hold payout');
  console.log('   POST /api/payouts/:id/reject  - Reject payout');
  console.log('   GET  /api/payouts/:id/decisions - Decision history');
  console.log('   GET  /api/creators            - List creators');
  console.log('   GET  /api/creators/:id        - Creator details');
  console.log('   GET  /api/fraud/signals       - List fraud signals');
  console.log('   POST /api/fraud/signals/:id/resolve - Resolve signal');
  console.log('');
});

// ============================================
// SECURITY & AUTHENTICATION NOTES
// ============================================
/**
 * PRODUCTION SECURITY (not implemented for interview):
 * 
 * 1. AUTHENTICATION:
 *    - JWT tokens issued by identity provider (Auth0, Cognito)
 *    - Token validation middleware on all /api routes
 *    - Refresh token rotation for extended sessions
 * 
 * 2. AUTHORIZATION:
 *    - Role-based access control (RBAC)
 *    - Roles: admin, fraud_analyst, operations, viewer
 *    - Permission checks per endpoint (e.g., only admin/fraud_analyst can reject)
 * 
 * 3. AUDIT TRAIL:
 *    - Already implemented in PayoutDecision table
 *    - Would add: IP address, user agent from request headers
 *    - Separate audit log service for compliance (immutable, long retention)
 * 
 * 4. RATE LIMITING:
 *    - express-rate-limit for API rate limiting
 *    - Per-user and per-IP limits
 * 
 * 5. INPUT VALIDATION:
 *    - Zod or Joi schemas for request body validation
 *    - SQL injection prevention (ORM parameterized queries)
 * 
 * 6. HTTPS:
 *    - TLS termination at load balancer
 *    - HSTS headers
 */
