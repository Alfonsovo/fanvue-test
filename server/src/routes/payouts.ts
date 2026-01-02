import { Router, Request, Response } from 'express';
import { db } from '../data/store.js';
import { PayoutStatus, PayoutDecisionType } from '../types/index.js';

const router = Router();

// ============================================
// API ERROR ENVELOPE
// ============================================
// All errors follow a consistent format for frontend handling
interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

function errorResponse(code: string, message: string, details?: Record<string, unknown>): ApiError {
  return { error: { code, message, details } };
}

// ============================================
// GET /api/payouts
// List all payouts with optional filtering
// ============================================
router.get('/', (req: Request, res: Response) => {
  const { status, filter } = req.query;
  
  console.log('[API] GET /api/payouts', { status, filter });

  try {
    let filterValue: PayoutStatus | 'flagged' | undefined;
    
    if (filter === 'flagged') {
      filterValue = 'flagged';
    } else if (status && ['pending', 'approved', 'held', 'paid', 'rejected'].includes(status as string)) {
      filterValue = status as PayoutStatus;
    }

    const payouts = db.getPayoutListItems(filterValue);
    
    console.log(`[API] Returning ${payouts.length} payouts`);
    res.json({ data: payouts });
  } catch (error) {
    console.error('[API] Error fetching payouts:', error);
    res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch payouts'));
  }
});

// ============================================
// GET /api/payouts/snapshot
// Get funds snapshot for dashboard header
// ============================================
router.get('/snapshot', (_req: Request, res: Response) => {
  console.log('[API] GET /api/payouts/snapshot');

  try {
    const snapshot = db.getFundsSnapshot(new Date());
    res.json({ data: snapshot });
  } catch (error) {
    console.error('[API] Error fetching snapshot:', error);
    res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch funds snapshot'));
  }
});

// ============================================
// GET /api/payouts/:id
// Get payout details with all related data
// ============================================
router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  
  console.log('[API] GET /api/payouts/:id', { id });

  try {
    const payout = db.getPayoutWithDetails(id);
    
    if (!payout) {
      res.status(404).json(errorResponse('NOT_FOUND', `Payout ${id} not found`));
      return;
    }

    res.json({ data: payout });
  } catch (error) {
    console.error('[API] Error fetching payout:', error);
    res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch payout details'));
  }
});

// ============================================
// POST /api/payouts/:id/approve
// Approve a payout
// ============================================
router.post('/:id/approve', (req: Request, res: Response) => {
  const { id } = req.params;
  const { decidedBy = 'operations@fanvue.com', reason } = req.body;
  
  console.log('[API] POST /api/payouts/:id/approve', { id, decidedBy, reason });

  try {
    const payout = db.getPayoutById(id);
    
    if (!payout) {
      res.status(404).json(errorResponse('NOT_FOUND', `Payout ${id} not found`));
      return;
    }

    if (payout.status === 'paid') {
      res.status(400).json(errorResponse('INVALID_STATE', 'Cannot approve an already paid payout'));
      return;
    }

    if (payout.status === 'rejected') {
      res.status(400).json(errorResponse('INVALID_STATE', 'Cannot approve a rejected payout'));
      return;
    }

    const updatedPayout = db.updatePayoutStatus(
      id,
      'approved',
      'approved' as PayoutDecisionType,
      decidedBy,
      reason || 'Manually approved by operations'
    );

    console.log('[API] Payout approved successfully', { id, newStatus: 'approved' });
    
    res.json({ 
      data: updatedPayout,
      message: 'Payout approved successfully'
    });
  } catch (error) {
    console.error('[API] Error approving payout:', error);
    res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to approve payout'));
  }
});

// ============================================
// POST /api/payouts/:id/hold
// Put a payout on hold
// ============================================
router.post('/:id/hold', (req: Request, res: Response) => {
  const { id } = req.params;
  const { decidedBy = 'operations@fanvue.com', reason } = req.body;
  
  console.log('[API] POST /api/payouts/:id/hold', { id, decidedBy, reason });

  try {
    const payout = db.getPayoutById(id);
    
    if (!payout) {
      res.status(404).json(errorResponse('NOT_FOUND', `Payout ${id} not found`));
      return;
    }

    if (payout.status === 'paid') {
      res.status(400).json(errorResponse('INVALID_STATE', 'Cannot hold an already paid payout'));
      return;
    }

    if (payout.status === 'rejected') {
      res.status(400).json(errorResponse('INVALID_STATE', 'Cannot hold a rejected payout'));
      return;
    }

    const updatedPayout = db.updatePayoutStatus(
      id,
      'held',
      'held' as PayoutDecisionType,
      decidedBy,
      reason || 'Placed on hold for review'
    );

    console.log('[API] Payout held successfully', { id, newStatus: 'held' });
    
    res.json({ 
      data: updatedPayout,
      message: 'Payout placed on hold'
    });
  } catch (error) {
    console.error('[API] Error holding payout:', error);
    res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to hold payout'));
  }
});

// ============================================
// POST /api/payouts/:id/reject
// Reject a payout (requires reason)
// ============================================
router.post('/:id/reject', (req: Request, res: Response) => {
  const { id } = req.params;
  const { decidedBy = 'operations@fanvue.com', reason } = req.body;
  
  console.log('[API] POST /api/payouts/:id/reject', { id, decidedBy, reason });

  // Validate reason is provided
  if (!reason || typeof reason !== 'string' || reason.trim().length === 0) {
    res.status(400).json(errorResponse(
      'VALIDATION_ERROR', 
      'Reason is required when rejecting a payout',
      { field: 'reason' }
    ));
    return;
  }

  try {
    const payout = db.getPayoutById(id);
    
    if (!payout) {
      res.status(404).json(errorResponse('NOT_FOUND', `Payout ${id} not found`));
      return;
    }

    if (payout.status === 'paid') {
      res.status(400).json(errorResponse('INVALID_STATE', 'Cannot reject an already paid payout'));
      return;
    }

    if (payout.status === 'rejected') {
      res.status(400).json(errorResponse('INVALID_STATE', 'Payout is already rejected'));
      return;
    }

    const updatedPayout = db.updatePayoutStatus(
      id,
      'rejected',
      'rejected' as PayoutDecisionType,
      decidedBy,
      reason.trim()
    );

    console.log('[API] Payout rejected successfully', { id, newStatus: 'rejected', reason });
    
    res.json({ 
      data: updatedPayout,
      message: 'Payout rejected'
    });
  } catch (error) {
    console.error('[API] Error rejecting payout:', error);
    res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to reject payout'));
  }
});

// ============================================
// GET /api/payouts/:id/decisions
// Get decision history for a payout (audit log)
// ============================================
router.get('/:id/decisions', (req: Request, res: Response) => {
  const { id } = req.params;
  
  console.log('[API] GET /api/payouts/:id/decisions', { id });

  try {
    const payout = db.getPayoutById(id);
    
    if (!payout) {
      res.status(404).json(errorResponse('NOT_FOUND', `Payout ${id} not found`));
      return;
    }

    const decisions = db.getDecisionsByPayout(id);
    
    res.json({ data: decisions });
  } catch (error) {
    console.error('[API] Error fetching decisions:', error);
    res.status(500).json(errorResponse('INTERNAL_ERROR', 'Failed to fetch payout decisions'));
  }
});

export default router;

