import { describe, it, expect, beforeEach } from 'vitest';
import { db, generateId } from './store.js';
import type { Creator, Payout, FraudSignal } from '../types/index.js';

// ============================================
// UNIT TESTS FOR DECISION RULES
// ============================================
// These tests verify the business logic for:
// 1. Payout status transitions
// 2. Audit trail creation
// 3. Flagged payout detection
// 4. Funds snapshot calculations
// ============================================

describe('DataStore', () => {
  // Reset store before each test
  beforeEach(() => {
    db.creators = [];
    db.payouts = [];
    db.payoutInvoices = [];
    db.payments = [];
    db.paymentAttempts = [];
    db.fraudSignals = [];
    db.payoutDecisions = [];
  });

  // Helper to create test data
  function createTestCreator(overrides: Partial<Creator> = {}): Creator {
    return {
      id: generateId(),
      username: 'test_user',
      email: 'test@example.com',
      displayName: 'Test User',
      payoutMethod: 'bank_transfer',
      payoutDetails: {},
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  function createTestPayout(creatorId: string, overrides: Partial<Payout> = {}): Payout {
    return {
      id: generateId(),
      creatorId,
      amount: 1000,
      currency: 'USD',
      status: 'pending',
      scheduledFor: new Date(),
      riskScore: 10,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides,
    };
  }

  function createTestFraudSignal(payoutId: string, overrides: Partial<FraudSignal> = {}): FraudSignal {
    return {
      id: generateId(),
      payoutId,
      signalType: 'velocity_spike',
      severity: 'high',
      description: 'Test fraud signal',
      metadata: {},
      isResolved: false,
      resolvedAt: null,
      resolvedBy: null,
      detectedAt: new Date(),
      ...overrides,
    };
  }

  // ============================================
  // STATUS TRANSITION RULES
  // ============================================
  describe('Status Transition Rules', () => {
    describe('updatePayoutStatus', () => {
      it('should update payout status from pending to approved', () => {
        const creator = createTestCreator({ id: 'creator-1' });
        const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'pending' });
        db.creators.push(creator);
        db.payouts.push(payout);

        const result = db.updatePayoutStatus('payout-1', 'approved', 'approved', 'ops@test.com');

        expect(result).toBeDefined();
        expect(result?.status).toBe('approved');
      });

      it('should update payout status from pending to held', () => {
        const creator = createTestCreator({ id: 'creator-1' });
        const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'pending' });
        db.creators.push(creator);
        db.payouts.push(payout);

        const result = db.updatePayoutStatus('payout-1', 'held', 'held', 'ops@test.com');

        expect(result).toBeDefined();
        expect(result?.status).toBe('held');
      });

      it('should update payout status from held to approved', () => {
        const creator = createTestCreator({ id: 'creator-1' });
        const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'held' });
        db.creators.push(creator);
        db.payouts.push(payout);

        const result = db.updatePayoutStatus('payout-1', 'approved', 'approved', 'ops@test.com');

        expect(result).toBeDefined();
        expect(result?.status).toBe('approved');
      });

      it('should update payout status from held to rejected', () => {
        const creator = createTestCreator({ id: 'creator-1' });
        const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'held' });
        db.creators.push(creator);
        db.payouts.push(payout);

        const result = db.updatePayoutStatus('payout-1', 'rejected', 'rejected', 'ops@test.com', 'Failed verification');

        expect(result).toBeDefined();
        expect(result?.status).toBe('rejected');
      });

      it('should return undefined for non-existent payout', () => {
        const result = db.updatePayoutStatus('non-existent', 'approved', 'approved', 'ops@test.com');

        expect(result).toBeUndefined();
      });

      it('should update the updatedAt timestamp', () => {
        const creator = createTestCreator({ id: 'creator-1' });
        const originalDate = new Date('2024-01-01');
        const payout = createTestPayout(creator.id, { 
          id: 'payout-1', 
          status: 'pending',
          updatedAt: originalDate,
        });
        db.creators.push(creator);
        db.payouts.push(payout);

        db.updatePayoutStatus('payout-1', 'approved', 'approved', 'ops@test.com');

        expect(payout.updatedAt.getTime()).toBeGreaterThan(originalDate.getTime());
      });
    });
  });

  // ============================================
  // AUDIT TRAIL CREATION
  // ============================================
  describe('Audit Trail', () => {
    it('should create a decision record when status changes', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'pending' });
      db.creators.push(creator);
      db.payouts.push(payout);

      db.updatePayoutStatus('payout-1', 'approved', 'approved', 'ops@test.com', 'Approved after review');

      const decisions = db.getDecisionsByPayout('payout-1');
      expect(decisions).toHaveLength(1);
      expect(decisions[0].previousStatus).toBe('pending');
      expect(decisions[0].newStatus).toBe('approved');
      expect(decisions[0].decision).toBe('approved');
      expect(decisions[0].decidedBy).toBe('ops@test.com');
      expect(decisions[0].reason).toBe('Approved after review');
    });

    it('should create multiple decision records for multiple status changes', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'pending' });
      db.creators.push(creator);
      db.payouts.push(payout);

      db.updatePayoutStatus('payout-1', 'held', 'held', 'risk@test.com', 'Needs review');
      db.updatePayoutStatus('payout-1', 'approved', 'approved', 'ops@test.com', 'Review complete');

      const decisions = db.getDecisionsByPayout('payout-1');
      expect(decisions).toHaveLength(2);
      
      // Check both decisions exist (order may vary due to same-millisecond timing)
      const statuses = decisions.map(d => d.newStatus);
      expect(statuses).toContain('held');
      expect(statuses).toContain('approved');
      
      // Verify the transition chain
      const heldDecision = decisions.find(d => d.newStatus === 'held');
      const approvedDecision = decisions.find(d => d.newStatus === 'approved');
      expect(heldDecision?.previousStatus).toBe('pending');
      expect(approvedDecision?.previousStatus).toBe('held');
    });

    it('should set null reason when not provided', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'pending' });
      db.creators.push(creator);
      db.payouts.push(payout);

      db.updatePayoutStatus('payout-1', 'approved', 'approved', 'ops@test.com');

      const decisions = db.getDecisionsByPayout('payout-1');
      expect(decisions[0].reason).toBeNull();
    });

    it('should record decidedAt timestamp', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1', status: 'pending' });
      db.creators.push(creator);
      db.payouts.push(payout);

      const beforeUpdate = new Date();
      db.updatePayoutStatus('payout-1', 'approved', 'approved', 'ops@test.com');
      const afterUpdate = new Date();

      const decisions = db.getDecisionsByPayout('payout-1');
      expect(decisions[0].decidedAt.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
      expect(decisions[0].decidedAt.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
    });
  });

  // ============================================
  // FLAGGED PAYOUT DETECTION
  // ============================================
  describe('Flagged Payout Detection', () => {
    it('should identify payouts with high severity fraud signals as flagged', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const signal = createTestFraudSignal('payout-1', { severity: 'high' });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(signal);

      const flagged = db.getFlaggedPayouts();
      expect(flagged).toHaveLength(1);
      expect(flagged[0].id).toBe('payout-1');
    });

    it('should identify payouts with critical severity fraud signals as flagged', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const signal = createTestFraudSignal('payout-1', { severity: 'critical' });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(signal);

      const flagged = db.getFlaggedPayouts();
      expect(flagged).toHaveLength(1);
    });

    it('should NOT flag payouts with only low severity signals', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const signal = createTestFraudSignal('payout-1', { severity: 'low' });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(signal);

      const flagged = db.getFlaggedPayouts();
      expect(flagged).toHaveLength(0);
    });

    it('should NOT flag payouts with only medium severity signals', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const signal = createTestFraudSignal('payout-1', { severity: 'medium' });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(signal);

      const flagged = db.getFlaggedPayouts();
      expect(flagged).toHaveLength(0);
    });

    it('should NOT flag payouts with resolved high severity signals', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const signal = createTestFraudSignal('payout-1', { 
        severity: 'high',
        isResolved: true,
        resolvedBy: 'fraud@test.com',
        resolvedAt: new Date(),
      });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(signal);

      const flagged = db.getFlaggedPayouts();
      expect(flagged).toHaveLength(0);
    });

    it('should flag payout if ANY unresolved high/critical signal exists', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const resolvedSignal = createTestFraudSignal('payout-1', { 
        severity: 'critical',
        isResolved: true,
      });
      const unresolvedSignal = createTestFraudSignal('payout-1', { 
        severity: 'high',
        isResolved: false,
      });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(resolvedSignal, unresolvedSignal);

      const flagged = db.getFlaggedPayouts();
      expect(flagged).toHaveLength(1);
    });
  });

  // ============================================
  // FUNDS SNAPSHOT CALCULATIONS
  // ============================================
  describe('Funds Snapshot', () => {
    it('should calculate total scheduled for today correctly', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const today = new Date();
      const payout1 = createTestPayout(creator.id, { id: 'payout-1', amount: 1000, scheduledFor: today });
      const payout2 = createTestPayout(creator.id, { id: 'payout-2', amount: 500, scheduledFor: today });
      
      db.creators.push(creator);
      db.payouts.push(payout1, payout2);

      const snapshot = db.getFundsSnapshot(today);
      expect(snapshot.totalScheduledToday).toBe(1500);
    });

    it('should exclude rejected payouts from total scheduled', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const today = new Date();
      const payout1 = createTestPayout(creator.id, { id: 'payout-1', amount: 1000, scheduledFor: today });
      const payout2 = createTestPayout(creator.id, { id: 'payout-2', amount: 500, scheduledFor: today, status: 'rejected' });
      
      db.creators.push(creator);
      db.payouts.push(payout1, payout2);

      const snapshot = db.getFundsSnapshot(today);
      expect(snapshot.totalScheduledToday).toBe(1000);
    });

    it('should calculate held amount correctly', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const today = new Date();
      const payout1 = createTestPayout(creator.id, { id: 'payout-1', amount: 1000, scheduledFor: today, status: 'held' });
      const payout2 = createTestPayout(creator.id, { id: 'payout-2', amount: 500, scheduledFor: today, status: 'pending' });
      
      db.creators.push(creator);
      db.payouts.push(payout1, payout2);

      const snapshot = db.getFundsSnapshot(today);
      expect(snapshot.heldAmount).toBe(1000);
    });

    it('should calculate flagged amount correctly', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const today = new Date();
      const payout1 = createTestPayout(creator.id, { id: 'payout-1', amount: 2000, scheduledFor: today });
      const payout2 = createTestPayout(creator.id, { id: 'payout-2', amount: 500, scheduledFor: today });
      const signal = createTestFraudSignal('payout-1', { severity: 'critical' });
      
      db.creators.push(creator);
      db.payouts.push(payout1, payout2);
      db.fraudSignals.push(signal);

      const snapshot = db.getFundsSnapshot(today);
      expect(snapshot.flaggedAmount).toBe(2000);
    });

    it('should count payouts by status correctly', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout1 = createTestPayout(creator.id, { status: 'pending' });
      const payout2 = createTestPayout(creator.id, { status: 'pending' });
      const payout3 = createTestPayout(creator.id, { status: 'approved' });
      const payout4 = createTestPayout(creator.id, { status: 'held' });
      const payout5 = createTestPayout(creator.id, { status: 'paid' });
      const payout6 = createTestPayout(creator.id, { status: 'rejected' });
      
      db.creators.push(creator);
      db.payouts.push(payout1, payout2, payout3, payout4, payout5, payout6);

      const snapshot = db.getFundsSnapshot();
      expect(snapshot.payoutCounts.all).toBe(6);
      expect(snapshot.payoutCounts.pending).toBe(2);
      expect(snapshot.payoutCounts.held).toBe(1);
      expect(snapshot.payoutCounts.paid).toBe(1);
      expect(snapshot.payoutCounts.rejected).toBe(1);
    });
  });

  // ============================================
  // FRAUD SIGNAL RESOLUTION
  // ============================================
  describe('Fraud Signal Resolution', () => {
    it('should mark signal as resolved', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const signal = createTestFraudSignal('payout-1', { id: 'signal-1' });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(signal);

      const result = db.resolveFraudSignal('signal-1', 'fraud@test.com');

      expect(result).toBeDefined();
      expect(result?.isResolved).toBe(true);
      expect(result?.resolvedBy).toBe('fraud@test.com');
      expect(result?.resolvedAt).toBeInstanceOf(Date);
    });

    it('should return undefined for non-existent signal', () => {
      const result = db.resolveFraudSignal('non-existent', 'fraud@test.com');
      expect(result).toBeUndefined();
    });

    it('should remove payout from flagged list after resolving all high/critical signals', () => {
      const creator = createTestCreator({ id: 'creator-1' });
      const payout = createTestPayout(creator.id, { id: 'payout-1' });
      const signal = createTestFraudSignal('payout-1', { id: 'signal-1', severity: 'high' });
      
      db.creators.push(creator);
      db.payouts.push(payout);
      db.fraudSignals.push(signal);

      // Before resolution - flagged
      expect(db.getFlaggedPayouts()).toHaveLength(1);

      db.resolveFraudSignal('signal-1', 'fraud@test.com');

      // After resolution - not flagged
      expect(db.getFlaggedPayouts()).toHaveLength(0);
    });
  });
});

