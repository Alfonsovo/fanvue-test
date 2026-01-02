import {
  Creator,
  Payout,
  PayoutInvoice,
  Payment,
  PaymentAttempt,
  FraudSignal,
  PayoutDecision,
  PayoutStatus,
  PayoutWithDetails,
  FundsSnapshot,
  PayoutListItem,
  PayoutDecisionType,
} from '../types/index.js';

// ============================================
// IN-MEMORY DATA STORE
// ============================================
// This store simulates a database with in-memory collections.
// In production, this would be replaced with an ORM like Prisma.
//
// EVOLUTION TO PRODUCTION:
// 1. Replace arrays with Prisma models
// 2. Add database connection pooling
// 3. Implement transactions for multi-table operations
// 4. Add migration scripts for schema changes
// 5. Implement soft deletes for audit compliance
// ============================================

class DataStore {
  creators: Creator[] = [];
  payouts: Payout[] = [];
  payoutInvoices: PayoutInvoice[] = [];
  payments: Payment[] = [];
  paymentAttempts: PaymentAttempt[] = [];
  fraudSignals: FraudSignal[] = [];
  payoutDecisions: PayoutDecision[] = [];

  // ============================================
  // CREATOR OPERATIONS
  // ============================================
  
  getCreatorById(id: string): Creator | undefined {
    return this.creators.find(c => c.id === id);
  }

  getCreatorByUsername(username: string): Creator | undefined {
    return this.creators.find(c => c.username === username);
  }

  // ============================================
  // PAYOUT OPERATIONS
  // ============================================
  
  getPayoutById(id: string): Payout | undefined {
    return this.payouts.find(p => p.id === id);
  }

  getPayoutsByStatus(status: PayoutStatus): Payout[] {
    return this.payouts.filter(p => p.status === status);
  }

  getPayoutsByCreator(creatorId: string): Payout[] {
    return this.payouts.filter(p => p.creatorId === creatorId);
  }

  /**
   * Get payouts scheduled for a specific date
   * Simulates: SELECT * FROM payouts WHERE scheduled_for = $1
   */
  getPayoutsScheduledFor(date: Date): Payout[] {
    const dateStr = date.toISOString().split('T')[0];
    return this.payouts.filter(p => 
      p.scheduledFor.toISOString().split('T')[0] === dateStr
    );
  }

  /**
   * Get flagged payouts (those with high-severity fraud signals)
   * Simulates a JOIN with fraud_signals table
   */
  getFlaggedPayouts(): Payout[] {
    const flaggedPayoutIds = new Set(
      this.fraudSignals
        .filter(f => f.severity === 'high' || f.severity === 'critical')
        .filter(f => !f.isResolved)
        .map(f => f.payoutId)
    );
    return this.payouts.filter(p => flaggedPayoutIds.has(p.id));
  }

  /**
   * Update payout status with audit trail
   */
  updatePayoutStatus(
    payoutId: string,
    newStatus: PayoutStatus,
    decision: PayoutDecisionType,
    decidedBy: string,
    reason?: string
  ): Payout | undefined {
    const payout = this.getPayoutById(payoutId);
    if (!payout) return undefined;

    const previousStatus = payout.status;
    
    // Update the payout
    payout.status = newStatus;
    payout.updatedAt = new Date();

    // Create audit record
    const decisionRecord: PayoutDecision = {
      id: generateId(),
      payoutId,
      previousStatus,
      newStatus,
      decision,
      reason: reason || null,
      decidedBy,
      ipAddress: null, // Would come from request in production
      userAgent: null,
      decidedAt: new Date(),
    };
    this.payoutDecisions.push(decisionRecord);

    // Log for console audit (as specified in requirements)
    console.log('[AUDIT] Payout Decision:', {
      payoutId,
      previousStatus,
      newStatus,
      decision,
      decidedBy,
      reason,
      timestamp: decisionRecord.decidedAt.toISOString(),
    });

    return payout;
  }

  // ============================================
  // PAYOUT INVOICE OPERATIONS
  // ============================================
  
  getInvoicesByPayout(payoutId: string): PayoutInvoice[] {
    return this.payoutInvoices.filter(i => i.payoutId === payoutId);
  }

  // ============================================
  // PAYMENT OPERATIONS
  // ============================================
  
  getPaymentsByPayout(payoutId: string): Payment[] {
    return this.payments.filter(p => p.payoutId === payoutId);
  }

  getLatestPaymentForPayout(payoutId: string): Payment | undefined {
    const payments = this.getPaymentsByPayout(payoutId);
    if (payments.length === 0) return undefined;
    return payments.sort((a, b) => 
      b.createdAt.getTime() - a.createdAt.getTime()
    )[0];
  }

  // ============================================
  // PAYMENT ATTEMPT OPERATIONS
  // ============================================
  
  getAttemptsByPayment(paymentId: string): PaymentAttempt[] {
    return this.paymentAttempts.filter(a => a.paymentId === paymentId);
  }

  getLatestAttemptForPayment(paymentId: string): PaymentAttempt | undefined {
    const attempts = this.getAttemptsByPayment(paymentId);
    if (attempts.length === 0) return undefined;
    return attempts.sort((a, b) => b.attemptNumber - a.attemptNumber)[0];
  }

  // ============================================
  // FRAUD SIGNAL OPERATIONS
  // ============================================
  
  getFraudSignalsByPayout(payoutId: string): FraudSignal[] {
    return this.fraudSignals.filter(f => f.payoutId === payoutId);
  }

  getUnresolvedFraudSignals(payoutId: string): FraudSignal[] {
    return this.fraudSignals.filter(f => 
      f.payoutId === payoutId && !f.isResolved
    );
  }

  resolveFraudSignal(signalId: string, resolvedBy: string): FraudSignal | undefined {
    const signal = this.fraudSignals.find(f => f.id === signalId);
    if (!signal) return undefined;
    
    signal.isResolved = true;
    signal.resolvedAt = new Date();
    signal.resolvedBy = resolvedBy;
    
    return signal;
  }

  // ============================================
  // PAYOUT DECISION OPERATIONS (AUDIT LOG)
  // ============================================
  
  getDecisionsByPayout(payoutId: string): PayoutDecision[] {
    return this.payoutDecisions
      .filter(d => d.payoutId === payoutId)
      .sort((a, b) => b.decidedAt.getTime() - a.decidedAt.getTime());
  }

  // ============================================
  // AGGREGATE QUERIES
  // ============================================

  /**
   * Get full payout details with all related data
   * Simulates multiple JOINs in a single query
   */
  getPayoutWithDetails(payoutId: string): PayoutWithDetails | undefined {
    const payout = this.getPayoutById(payoutId);
    if (!payout) return undefined;

    const creator = this.getCreatorById(payout.creatorId);
    if (!creator) return undefined;

    const invoices = this.getInvoicesByPayout(payoutId);
    const latestPayment = this.getLatestPaymentForPayout(payoutId);
    const latestPaymentAttempt = latestPayment 
      ? this.getLatestAttemptForPayment(latestPayment.id) 
      : null;
    const fraudSignals = this.getFraudSignalsByPayout(payoutId);
    const decisions = this.getDecisionsByPayout(payoutId);

    return {
      ...payout,
      creator,
      invoices,
      latestPayment: latestPayment || null,
      latestPaymentAttempt: latestPaymentAttempt || null,
      fraudSignals,
      decisions,
    };
  }

  /**
   * Get funds snapshot for dashboard header
   */
  getFundsSnapshot(date: Date = new Date()): FundsSnapshot {
    const dateStr = date.toISOString().split('T')[0];
    const todayPayouts = this.payouts.filter(p => 
      p.scheduledFor.toISOString().split('T')[0] === dateStr
    );

    // Get flagged payout IDs (high/critical unresolved fraud signals)
    const flaggedPayoutIds = new Set(
      this.fraudSignals
        .filter(f => (f.severity === 'high' || f.severity === 'critical') && !f.isResolved)
        .map(f => f.payoutId)
    );

    const totalScheduledToday = todayPayouts
      .filter(p => p.status !== 'rejected')
      .reduce((sum, p) => sum + p.amount, 0);

    const heldAmount = todayPayouts
      .filter(p => p.status === 'held')
      .reduce((sum, p) => sum + p.amount, 0);

    const flaggedAmount = todayPayouts
      .filter(p => flaggedPayoutIds.has(p.id) && p.status !== 'rejected')
      .reduce((sum, p) => sum + p.amount, 0);

    // Count flagged as those with unresolved high/critical signals
    const flaggedCount = this.payouts.filter(p => flaggedPayoutIds.has(p.id)).length;

    return {
      totalScheduledToday,
      heldAmount,
      flaggedAmount,
      currency: 'USD', // Assuming USD for simplicity
      payoutCounts: {
        all: this.payouts.length,
        pending: this.payouts.filter(p => p.status === 'pending').length,
        flagged: flaggedCount,
        held: this.payouts.filter(p => p.status === 'held').length,
        paid: this.payouts.filter(p => p.status === 'paid').length,
        rejected: this.payouts.filter(p => p.status === 'rejected').length,
      },
    };
  }

  /**
   * Get payout list items for table view
   */
  getPayoutListItems(filter?: PayoutStatus | 'flagged'): PayoutListItem[] {
    let payouts = [...this.payouts];

    // Get flagged payout IDs
    const flaggedPayoutIds = new Set(
      this.fraudSignals
        .filter(f => (f.severity === 'high' || f.severity === 'critical') && !f.isResolved)
        .map(f => f.payoutId)
    );

    // Apply filter
    if (filter === 'flagged') {
      payouts = payouts.filter(p => flaggedPayoutIds.has(p.id));
    } else if (filter) {
      payouts = payouts.filter(p => p.status === filter);
    }

    return payouts.map(payout => {
      const creator = this.getCreatorById(payout.creatorId)!;
      const signalCount = this.fraudSignals.filter(f => 
        f.payoutId === payout.id && !f.isResolved
      ).length;

      return {
        id: payout.id,
        creator: {
          id: creator.id,
          username: creator.username,
          displayName: creator.displayName,
        },
        amount: payout.amount,
        currency: payout.currency,
        payoutMethod: creator.payoutMethod,
        scheduledFor: payout.scheduledFor,
        status: payout.status,
        riskScore: payout.riskScore,
        hasFraudSignals: flaggedPayoutIds.has(payout.id),
        fraudSignalCount: signalCount,
      };
    });
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================
// SINGLETON EXPORT
// ============================================

export const db = new DataStore();

