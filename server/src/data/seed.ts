import { db } from './store.js';
import {
  Creator,
  Payout,
  PayoutInvoice,
  Payment,
  PaymentAttempt,
  FraudSignal,
  PayoutDecision,
} from '../types/index.js';

// ============================================
// SEED DATA
// ============================================
// Realistic test data covering various scenarios:
// - Normal payouts (pending, approved, paid)
// - Held payouts awaiting review
// - Flagged payouts with fraud signals
// - Rejected payouts with audit trails
// ============================================

export function seedDatabase(): void {
  console.log('🌱 Seeding database...');

  // Helper to create dates relative to today
  const today = new Date();
  const daysAgo = (n: number) => new Date(today.getTime() - n * 24 * 60 * 60 * 1000);
  const daysFromNow = (n: number) => new Date(today.getTime() + n * 24 * 60 * 60 * 1000);

  // ============================================
  // CREATORS
  // ============================================
  const creators: Creator[] = [
    {
      id: 'creator-001',
      username: 'sophia_creates',
      email: 'sophia@example.com',
      displayName: 'Sophia Martinez',
      payoutMethod: 'bank_transfer',
      payoutDetails: {
        bankName: 'Chase Bank',
        accountNumber: '****4521',
        routingNumber: '****0123',
      },
      createdAt: daysAgo(180),
      updatedAt: daysAgo(30),
    },
    {
      id: 'creator-002',
      username: 'alex_fitness',
      email: 'alex.f@example.com',
      displayName: 'Alex Thompson',
      payoutMethod: 'paypal',
      payoutDetails: {
        paypalEmail: 'alex.payments@example.com',
      },
      createdAt: daysAgo(90),
      updatedAt: daysAgo(15),
    },
    {
      id: 'creator-003',
      username: 'maya_art',
      email: 'maya.artist@example.com',
      displayName: 'Maya Chen',
      payoutMethod: 'wise',
      payoutDetails: {
        wiseEmail: 'maya.chen@example.com',
        wiseAccountId: 'WISE-8834521',
      },
      createdAt: daysAgo(365),
      updatedAt: daysAgo(7),
    },
    {
      id: 'creator-004',
      username: 'jordan_music',
      email: 'jordan.beats@example.com',
      displayName: 'Jordan Williams',
      payoutMethod: 'bank_transfer',
      payoutDetails: {
        bankName: 'Bank of America',
        accountNumber: '****7832',
        routingNumber: '****0456',
      },
      createdAt: daysAgo(45),
      updatedAt: daysAgo(5),
    },
    {
      id: 'creator-005',
      username: 'new_creator_2024',
      email: 'newbie@example.com',
      displayName: 'Chris Parker',
      payoutMethod: 'paypal',
      payoutDetails: {
        paypalEmail: 'chris.new@example.com',
      },
      createdAt: daysAgo(7),
      updatedAt: daysAgo(1),
    },
    {
      id: 'creator-006',
      username: 'emma_lifestyle',
      email: 'emma.life@example.com',
      displayName: 'Emma Rodriguez',
      payoutMethod: 'wise',
      payoutDetails: {
        wiseEmail: 'emma.r@example.com',
        wiseAccountId: 'WISE-9912847',
      },
      createdAt: daysAgo(120),
      updatedAt: daysAgo(3),
    },
  ];

  // ============================================
  // PAYOUTS - Various statuses and scenarios
  // ============================================
  const payouts: Payout[] = [
    // Pending payouts scheduled for today
    {
      id: 'payout-001',
      creatorId: 'creator-001',
      amount: 2450.00,
      currency: 'USD',
      status: 'pending',
      scheduledFor: today,
      riskScore: 12,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(1),
    },
    {
      id: 'payout-002',
      creatorId: 'creator-002',
      amount: 1875.50,
      currency: 'USD',
      status: 'pending',
      scheduledFor: today,
      riskScore: 8,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(1),
    },
    // Held payout - awaiting review
    {
      id: 'payout-003',
      creatorId: 'creator-003',
      amount: 5200.00,
      currency: 'USD',
      status: 'held',
      scheduledFor: today,
      riskScore: 65,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(2),
    },
    // Flagged payout with high risk (has fraud signals)
    {
      id: 'payout-004',
      creatorId: 'creator-005',
      amount: 8750.00,
      currency: 'USD',
      status: 'pending',
      scheduledFor: today,
      riskScore: 85,
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
    },
    // Approved and being processed
    {
      id: 'payout-005',
      creatorId: 'creator-004',
      amount: 3100.00,
      currency: 'USD',
      status: 'approved',
      scheduledFor: today,
      riskScore: 15,
      createdAt: daysAgo(7),
      updatedAt: today,
    },
    // Already paid
    {
      id: 'payout-006',
      creatorId: 'creator-001',
      amount: 1950.00,
      currency: 'USD',
      status: 'paid',
      scheduledFor: daysAgo(7),
      riskScore: 5,
      createdAt: daysAgo(14),
      updatedAt: daysAgo(7),
    },
    // Rejected payout
    {
      id: 'payout-007',
      creatorId: 'creator-006',
      amount: 12500.00,
      currency: 'USD',
      status: 'rejected',
      scheduledFor: daysAgo(3),
      riskScore: 92,
      createdAt: daysAgo(10),
      updatedAt: daysAgo(3),
    },
    // More pending for variety
    {
      id: 'payout-008',
      creatorId: 'creator-006',
      amount: 890.00,
      currency: 'USD',
      status: 'pending',
      scheduledFor: today,
      riskScore: 22,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(1),
    },
    // Future scheduled
    {
      id: 'payout-009',
      creatorId: 'creator-002',
      amount: 2200.00,
      currency: 'USD',
      status: 'pending',
      scheduledFor: daysFromNow(7),
      riskScore: 10,
      createdAt: today,
      updatedAt: today,
    },
    // Another held with medium risk
    {
      id: 'payout-010',
      creatorId: 'creator-004',
      amount: 4500.00,
      currency: 'USD',
      status: 'held',
      scheduledFor: today,
      riskScore: 55,
      createdAt: daysAgo(7),
      updatedAt: daysAgo(1),
    },
  ];

  // ============================================
  // PAYOUT INVOICES - Multiple per payout
  // ============================================
  const payoutInvoices: PayoutInvoice[] = [
    // Invoices for payout-001 (Sophia)
    {
      id: 'inv-001',
      payoutId: 'payout-001',
      invoiceNumber: 'INV-2024-001234',
      amount: 1500.00,
      description: 'Subscription revenue - December 2024',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-002',
      payoutId: 'payout-001',
      invoiceNumber: 'INV-2024-001235',
      amount: 750.00,
      description: 'Tips revenue - December 2024',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-003',
      payoutId: 'payout-001',
      invoiceNumber: 'INV-2024-001236',
      amount: 200.00,
      description: 'PPV content sales',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    // Invoices for payout-002 (Alex)
    {
      id: 'inv-004',
      payoutId: 'payout-002',
      invoiceNumber: 'INV-2024-001240',
      amount: 1200.00,
      description: 'Subscription revenue - December 2024',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-005',
      payoutId: 'payout-002',
      invoiceNumber: 'INV-2024-001241',
      amount: 675.50,
      description: 'Tips and donations',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    // Invoices for payout-003 (Maya - held)
    {
      id: 'inv-006',
      payoutId: 'payout-003',
      invoiceNumber: 'INV-2024-001250',
      amount: 3500.00,
      description: 'Subscription revenue - December 2024',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-007',
      payoutId: 'payout-003',
      invoiceNumber: 'INV-2024-001251',
      amount: 1700.00,
      description: 'Custom content commissions',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    // Invoices for payout-004 (New creator - flagged)
    {
      id: 'inv-008',
      payoutId: 'payout-004',
      invoiceNumber: 'INV-2024-001260',
      amount: 8750.00,
      description: 'First payout - all earnings',
      status: 'included',
      periodStart: daysAgo(7),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(5),
    },
    // Invoices for payout-005 (Jordan - approved)
    {
      id: 'inv-009',
      payoutId: 'payout-005',
      invoiceNumber: 'INV-2024-001270',
      amount: 2100.00,
      description: 'Music subscription revenue',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-010',
      payoutId: 'payout-005',
      invoiceNumber: 'INV-2024-001271',
      amount: 1000.00,
      description: 'Beat sales and licensing',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    // Invoices for payout-006 (Sophia - paid)
    {
      id: 'inv-011',
      payoutId: 'payout-006',
      invoiceNumber: 'INV-2024-001180',
      amount: 1200.00,
      description: 'Subscription revenue - November 2024',
      status: 'included',
      periodStart: daysAgo(60),
      periodEnd: daysAgo(31),
      createdAt: daysAgo(14),
    },
    {
      id: 'inv-012',
      payoutId: 'payout-006',
      invoiceNumber: 'INV-2024-001181',
      amount: 550.00,
      description: 'Tips revenue - November 2024',
      status: 'included',
      periodStart: daysAgo(60),
      periodEnd: daysAgo(31),
      createdAt: daysAgo(14),
    },
    {
      id: 'inv-013',
      payoutId: 'payout-006',
      invoiceNumber: 'INV-2024-001182',
      amount: 200.00,
      description: 'PPV content sales',
      status: 'included',
      periodStart: daysAgo(60),
      periodEnd: daysAgo(31),
      createdAt: daysAgo(14),
    },
    // Invoices for payout-007 (Emma - rejected)
    {
      id: 'inv-014',
      payoutId: 'payout-007',
      invoiceNumber: 'INV-2024-001290',
      amount: 8500.00,
      description: 'Subscription revenue - Q4 2024',
      status: 'excluded',
      periodStart: daysAgo(90),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(10),
    },
    {
      id: 'inv-015',
      payoutId: 'payout-007',
      invoiceNumber: 'INV-2024-001291',
      amount: 3200.00,
      description: 'Tips and donations',
      status: 'excluded',
      periodStart: daysAgo(90),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(10),
    },
    {
      id: 'inv-016',
      payoutId: 'payout-007',
      invoiceNumber: 'INV-2024-001292',
      amount: 800.00,
      description: 'Merchandise revenue',
      status: 'excluded',
      periodStart: daysAgo(90),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(10),
    },
    // Invoices for payout-008 (Emma - pending, smaller amount)
    {
      id: 'inv-017',
      payoutId: 'payout-008',
      invoiceNumber: 'INV-2024-001300',
      amount: 650.00,
      description: 'Subscription revenue - Week 52',
      status: 'included',
      periodStart: daysAgo(7),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-018',
      payoutId: 'payout-008',
      invoiceNumber: 'INV-2024-001301',
      amount: 240.00,
      description: 'Tips revenue',
      status: 'included',
      periodStart: daysAgo(7),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    // Invoices for payout-009 (Alex - future scheduled)
    {
      id: 'inv-019',
      payoutId: 'payout-009',
      invoiceNumber: 'INV-2025-000010',
      amount: 1400.00,
      description: 'Subscription revenue - January 2025',
      status: 'pending',
      periodStart: daysAgo(7),
      periodEnd: daysFromNow(7),
      createdAt: today,
    },
    {
      id: 'inv-020',
      payoutId: 'payout-009',
      invoiceNumber: 'INV-2025-000011',
      amount: 800.00,
      description: 'Fitness program sales',
      status: 'pending',
      periodStart: daysAgo(7),
      periodEnd: daysFromNow(7),
      createdAt: today,
    },
    // Invoices for payout-010 (Jordan - held)
    {
      id: 'inv-021',
      payoutId: 'payout-010',
      invoiceNumber: 'INV-2024-001280',
      amount: 2800.00,
      description: 'Music subscription revenue',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-022',
      payoutId: 'payout-010',
      invoiceNumber: 'INV-2024-001281',
      amount: 1200.00,
      description: 'Beat licensing fees',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
    {
      id: 'inv-023',
      payoutId: 'payout-010',
      invoiceNumber: 'INV-2024-001282',
      amount: 500.00,
      description: 'Live stream donations',
      status: 'included',
      periodStart: daysAgo(30),
      periodEnd: daysAgo(1),
      createdAt: daysAgo(7),
    },
  ];

  // ============================================
  // PAYMENTS - For processed payouts
  // ============================================
  const payments: Payment[] = [
    // Payment for paid payout-006
    {
      id: 'payment-001',
      payoutId: 'payout-006',
      externalRef: 'TXN-CHASE-20241225-001',
      amount: 1950.00,
      currency: 'USD',
      status: 'completed',
      processor: 'chase_ach',
      processorResponse: {
        transactionId: 'CH-98234571',
        settledAt: daysAgo(7).toISOString(),
      },
      createdAt: daysAgo(7),
      updatedAt: daysAgo(7),
    },
    // Payment for approved payout-005 (in progress)
    {
      id: 'payment-002',
      payoutId: 'payout-005',
      externalRef: 'TXN-BOA-20250102-001',
      amount: 3100.00,
      currency: 'USD',
      status: 'processing',
      processor: 'boa_ach',
      processorResponse: null,
      createdAt: today,
      updatedAt: today,
    },
    // Failed payment for rejected payout-007
    {
      id: 'payment-003',
      payoutId: 'payout-007',
      externalRef: null,
      amount: 12500.00,
      currency: 'USD',
      status: 'failed',
      processor: 'wise',
      processorResponse: {
        error: 'ACCOUNT_VERIFICATION_FAILED',
        message: 'Unable to verify account ownership',
      },
      createdAt: daysAgo(4),
      updatedAt: daysAgo(3),
    },
  ];

  // ============================================
  // PAYMENT ATTEMPTS
  // ============================================
  const paymentAttempts: PaymentAttempt[] = [
    // Successful attempt for payment-001
    {
      id: 'attempt-001',
      paymentId: 'payment-001',
      attemptNumber: 1,
      status: 'success',
      errorCode: null,
      errorMessage: null,
      requestPayload: { amount: 1950.00, currency: 'USD' },
      responsePayload: { transactionId: 'CH-98234571', status: 'settled' },
      durationMs: 2340,
      attemptedAt: daysAgo(7),
    },
    // Processing attempt for payment-002
    {
      id: 'attempt-002',
      paymentId: 'payment-002',
      attemptNumber: 1,
      status: 'success',
      errorCode: null,
      errorMessage: null,
      requestPayload: { amount: 3100.00, currency: 'USD' },
      responsePayload: { transactionId: 'BOA-20250102-3100', status: 'processing' },
      durationMs: 1850,
      attemptedAt: today,
    },
    // Failed attempts for payment-003
    {
      id: 'attempt-003',
      paymentId: 'payment-003',
      attemptNumber: 1,
      status: 'failed',
      errorCode: 'ACCOUNT_VERIFICATION_FAILED',
      errorMessage: 'Unable to verify account ownership',
      requestPayload: { amount: 12500.00, currency: 'USD' },
      responsePayload: { error: 'ACCOUNT_VERIFICATION_FAILED' },
      durationMs: 5200,
      attemptedAt: daysAgo(4),
    },
    {
      id: 'attempt-004',
      paymentId: 'payment-003',
      attemptNumber: 2,
      status: 'failed',
      errorCode: 'ACCOUNT_VERIFICATION_FAILED',
      errorMessage: 'Retry failed - same verification issue',
      requestPayload: { amount: 12500.00, currency: 'USD' },
      responsePayload: { error: 'ACCOUNT_VERIFICATION_FAILED' },
      durationMs: 4100,
      attemptedAt: daysAgo(3),
    },
  ];

  // ============================================
  // FRAUD SIGNALS
  // ============================================
  const fraudSignals: FraudSignal[] = [
    // High severity for new creator payout-004
    {
      id: 'fraud-001',
      payoutId: 'payout-004',
      signalType: 'new_account',
      severity: 'high',
      description: 'Account created less than 14 days ago requesting large payout',
      metadata: {
        accountAge: 7,
        payoutAmount: 8750.00,
        threshold: 1000.00,
      },
      isResolved: false,
      resolvedAt: null,
      resolvedBy: null,
      detectedAt: daysAgo(5),
    },
    {
      id: 'fraud-002',
      payoutId: 'payout-004',
      signalType: 'velocity_spike',
      severity: 'critical',
      description: 'Earnings increased 500% compared to account average',
      metadata: {
        previousAverage: 0,
        currentAmount: 8750.00,
        percentageIncrease: 'Infinity',
      },
      isResolved: false,
      resolvedAt: null,
      resolvedBy: null,
      detectedAt: daysAgo(5),
    },
    // Medium severity for held payout-003
    {
      id: 'fraud-003',
      payoutId: 'payout-003',
      signalType: 'payout_pattern',
      severity: 'medium',
      description: 'Payout amount 40% higher than 6-month average',
      metadata: {
        sixMonthAverage: 3700.00,
        currentAmount: 5200.00,
        percentageAbove: 40.5,
      },
      isResolved: false,
      resolvedAt: null,
      resolvedBy: null,
      detectedAt: daysAgo(7),
    },
    // Critical severity for rejected payout-007
    {
      id: 'fraud-004',
      payoutId: 'payout-007',
      signalType: 'identity_mismatch',
      severity: 'critical',
      description: 'Payout bank account name does not match verified creator identity',
      metadata: {
        verifiedName: 'Emma Rodriguez',
        bankAccountName: 'E. Smith LLC',
        matchScore: 12,
      },
      isResolved: true,
      resolvedAt: daysAgo(3),
      resolvedBy: 'fraud_team@fanvue.com',
      detectedAt: daysAgo(5),
    },
    {
      id: 'fraud-005',
      payoutId: 'payout-007',
      signalType: 'velocity_spike',
      severity: 'high',
      description: 'Sudden large payout after months of low activity',
      metadata: {
        previousMonthlyAverage: 450.00,
        currentAmount: 12500.00,
        monthsSinceLastPayout: 3,
      },
      isResolved: true,
      resolvedAt: daysAgo(3),
      resolvedBy: 'fraud_team@fanvue.com',
      detectedAt: daysAgo(5),
    },
    // Low severity for payout-010 (held)
    {
      id: 'fraud-006',
      payoutId: 'payout-010',
      signalType: 'geo_mismatch',
      severity: 'low',
      description: 'Login IP location differs from account registration location',
      metadata: {
        registrationCountry: 'US',
        recentLoginCountry: 'CA',
        distanceKm: 3200,
      },
      isResolved: false,
      resolvedAt: null,
      resolvedBy: null,
      detectedAt: daysAgo(2),
    },
  ];

  // ============================================
  // PAYOUT DECISIONS (AUDIT TRAIL)
  // ============================================
  const payoutDecisions: PayoutDecision[] = [
    // Decisions for held payout-003
    {
      id: 'decision-001',
      payoutId: 'payout-003',
      previousStatus: 'pending',
      newStatus: 'held',
      decision: 'held',
      reason: 'Payout amount significantly above historical average. Manual review required.',
      decidedBy: 'risk_engine@fanvue.com',
      ipAddress: null,
      userAgent: null,
      decidedAt: daysAgo(2),
    },
    // Decisions for approved payout-005
    {
      id: 'decision-002',
      payoutId: 'payout-005',
      previousStatus: 'pending',
      newStatus: 'approved',
      decision: 'approved',
      reason: 'Low risk score, consistent with historical pattern',
      decidedBy: 'auto_approve@fanvue.com',
      ipAddress: null,
      userAgent: null,
      decidedAt: today,
    },
    // Decisions for paid payout-006
    {
      id: 'decision-003',
      payoutId: 'payout-006',
      previousStatus: 'pending',
      newStatus: 'approved',
      decision: 'auto_approved',
      reason: 'Auto-approved: risk score below threshold',
      decidedBy: 'risk_engine@fanvue.com',
      ipAddress: null,
      userAgent: null,
      decidedAt: daysAgo(8),
    },
    {
      id: 'decision-004',
      payoutId: 'payout-006',
      previousStatus: 'approved',
      newStatus: 'paid',
      decision: 'released',
      reason: 'Payment settled successfully',
      decidedBy: 'payment_processor@fanvue.com',
      ipAddress: null,
      userAgent: null,
      decidedAt: daysAgo(7),
    },
    // Decisions for rejected payout-007
    {
      id: 'decision-005',
      payoutId: 'payout-007',
      previousStatus: 'pending',
      newStatus: 'held',
      decision: 'held',
      reason: 'Multiple high-severity fraud signals detected',
      decidedBy: 'risk_engine@fanvue.com',
      ipAddress: null,
      userAgent: null,
      decidedAt: daysAgo(5),
    },
    {
      id: 'decision-006',
      payoutId: 'payout-007',
      previousStatus: 'held',
      newStatus: 'rejected',
      decision: 'rejected',
      reason: 'Identity verification failed. Bank account name does not match verified creator identity. Creator has been notified to update payout details.',
      decidedBy: 'sarah.ops@fanvue.com',
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      decidedAt: daysAgo(3),
    },
    // Decision for held payout-010
    {
      id: 'decision-007',
      payoutId: 'payout-010',
      previousStatus: 'pending',
      newStatus: 'held',
      decision: 'held',
      reason: 'Geographic anomaly detected - manual verification recommended',
      decidedBy: 'risk_engine@fanvue.com',
      ipAddress: null,
      userAgent: null,
      decidedAt: daysAgo(1),
    },
  ];

  // ============================================
  // LOAD DATA INTO STORE
  // ============================================
  db.creators = creators;
  db.payouts = payouts;
  db.payoutInvoices = payoutInvoices;
  db.payments = payments;
  db.paymentAttempts = paymentAttempts;
  db.fraudSignals = fraudSignals;
  db.payoutDecisions = payoutDecisions;

  console.log('✅ Database seeded successfully:');
  console.log(`   - ${creators.length} creators`);
  console.log(`   - ${payouts.length} payouts`);
  console.log(`   - ${payoutInvoices.length} payout invoices`);
  console.log(`   - ${payments.length} payments`);
  console.log(`   - ${paymentAttempts.length} payment attempts`);
  console.log(`   - ${fraudSignals.length} fraud signals`);
  console.log(`   - ${payoutDecisions.length} payout decisions`);
}

