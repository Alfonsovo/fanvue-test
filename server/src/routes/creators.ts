import { Router, Request, Response } from 'express';
import { db } from '../data/store.js';

const router = Router();

// ============================================
// GET /api/creators
// List all creators
// ============================================
router.get('/', (_req: Request, res: Response) => {
  console.log('[API] GET /api/creators');

  try {
    const creators = db.creators.map(c => ({
      id: c.id,
      username: c.username,
      displayName: c.displayName,
      email: c.email,
      payoutMethod: c.payoutMethod,
      createdAt: c.createdAt,
    }));

    res.json({ data: creators });
  } catch (error) {
    console.error('[API] Error fetching creators:', error);
    res.status(500).json({ 
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch creators' }
    });
  }
});

// ============================================
// GET /api/creators/:id
// Get creator details
// ============================================
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  console.log('[API] GET /api/creators/:id', { id });

  try {
    const creator = db.getCreatorById(id);
    
    if (!creator) {
      res.status(404).json({ 
        error: { code: 'NOT_FOUND', message: `Creator ${id} not found` }
      });
      return;
    }

    // Get creator's payout history
    const payouts = db.getPayoutsByCreator(id).map(p => ({
      id: p.id,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      scheduledFor: p.scheduledFor,
    }));

    res.json({ 
      data: {
        ...creator,
        payouts,
      }
    });
  } catch (error) {
    console.error('[API] Error fetching creator:', error);
    res.status(500).json({ 
      error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch creator details' }
    });
  }
});

export default router;

