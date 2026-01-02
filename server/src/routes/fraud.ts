import { Router, Request, Response } from 'express';
import { db } from '../data/store.js';

const router = Router();

// ============================================
// GET /api/fraud/signals
// List all fraud signals (optionally filtered by payout)
// ============================================
router.get('/signals', (req: Request, res: Response) => {
  const { payoutId, unresolved } = req.query;
  
  console.log('[API] GET /api/fraud/signals', { payoutId, unresolved });

  try {
    let signals = [...db.fraudSignals];

    if (payoutId) {
      signals = signals.filter(s => s.payoutId === payoutId);
    }

    if (unresolved === 'true') {
      signals = signals.filter(s => !s.isResolved);
    }

    // Sort by severity (critical > high > medium > low) then by date
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    signals.sort((a, b) => {
      const severityDiff = severityOrder[a.severity] - severityOrder[b.severity];
      if (severityDiff !== 0) return severityDiff;
      return b.detectedAt.getTime() - a.detectedAt.getTime();
    });

    res.json({ data: signals });
  } catch (error) {
    console.error('[API] Error fetching fraud signals:', error);
    res.status(500).json({ 
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch fraud signals' }
    });
  }
});

// ============================================
// POST /api/fraud/signals/:id/resolve
// Mark a fraud signal as resolved
// ============================================
router.post('/signals/:id/resolve', (req: Request, res: Response) => {
  const { id } = req.params;
  const { resolvedBy = 'operations@fanvue.com' } = req.body;
  
  console.log('[API] POST /api/fraud/signals/:id/resolve', { id, resolvedBy });

  try {
    const signal = db.fraudSignals.find(s => s.id === id);
    
    if (!signal) {
      res.status(404).json({ 
        error: { code: 'NOT_FOUND', message: `Fraud signal ${id} not found` }
      });
      return;
    }

    if (signal.isResolved) {
      res.status(400).json({ 
        error: { code: 'ALREADY_RESOLVED', message: 'This signal is already resolved' }
      });
      return;
    }

    const resolved = db.resolveFraudSignal(id, resolvedBy);

    console.log('[API] Fraud signal resolved', { id, resolvedBy });
    
    res.json({ 
      data: resolved,
      message: 'Fraud signal resolved successfully'
    });
  } catch (error) {
    console.error('[API] Error resolving fraud signal:', error);
    res.status(500).json({ 
      error: { code: 'INTERNAL_ERROR', message: 'Failed to resolve fraud signal' }
    });
  }
});

export default router;

