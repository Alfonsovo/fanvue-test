// ============================================
// DATA MODEL & SCHEMA DOCUMENTATION
// ============================================
// This file defines TypeScript interfaces that mirror a production database schema.
// Each interface includes pseudo-DDL comments explaining the table structure,
// indexes, and relationships that would exist in a real PostgreSQL database.
//
// KEY RELATIONSHIPS:
// - Creator (1) -> (*) Payout: A creator can have many payouts
// - Payout (1) -> (*) PayoutInvoice: A payout aggregates multiple invoices
// - Payout (1) -> (0..1) Payment: A payout may have one active payment
// - Payment (1) -> (*) PaymentAttempt: A payment can have multiple attempts
// - Payout (1) -> (*) FraudSignal: Multiple fraud signals can flag a payout
// - Payout (1) -> (*) PayoutDecision: Audit trail of all decisions on a payout
//
// AUDIT STRATEGY:
// - All entities have created_at timestamps
// - Mutable entities have updated_at timestamps
// - PayoutDecision table serves as an immutable audit log
// - In production: use database triggers or application-level event sourcing
// ============================================

/**
 * CREATORS TABLE
 * Stores creator account information and payout preferences.
 * 
 * CREATE TABLE creators (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   username VARCHAR(50) UNIQUE NOT NULL,
 *   email VARCHAR(255) UNIQUE NOT NULL,
 *   display_name VARCHAR(100) NOT NULL,
 *   payout_method payout_method_enum NOT NULL,
 *   payout_details JSONB NOT NULL DEFAULT '{}',
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 *   updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * CREATE UNIQUE INDEX idx_creators_username ON creators(username);
 * CREATE UNIQUE INDEX idx_creators_email ON creators(email);
 * CREATE INDEX idx_creators_payout_method ON creators(payout_method);
 */
export interface Creator {
  id: string;
  username: string;
  email: string;
  displayName: string;
  payoutMethod: PayoutMethod;
  payoutDetails: PayoutDetails;
  createdAt: Date;
  updatedAt: Date;
}

export type PayoutMethod = 'bank_transfer' | 'paypal' | 'wise';

export interface PayoutDetails {
  // Bank transfer details
  bankName?: string;
  accountNumber?: string;
  routingNumber?: string;
  iban?: string;
  swiftCode?: string;
  // PayPal details
  paypalEmail?: string;
  // Wise details
  wiseEmail?: string;
  wiseAccountId?: string;
}

/**
 * PAYOUTS TABLE
 * Represents scheduled payouts to creators. Central entity for the Funds Console.
 * 
 * CREATE TABLE payouts (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   creator_id UUID NOT NULL REFERENCES creators(id) ON DELETE RESTRICT,
 *   amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
 *   currency CHAR(3) NOT NULL,
 *   status payout_status_enum NOT NULL DEFAULT 'pending',
 *   scheduled_for DATE NOT NULL,
 *   risk_score INT NOT NULL DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 *   updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * -- Critical index for the Funds Console filtering and dashboard
 * CREATE INDEX idx_payouts_status_scheduled ON payouts(status, scheduled_for);
 * CREATE INDEX idx_payouts_creator ON payouts(creator_id);
 * CREATE INDEX idx_payouts_scheduled_for ON payouts(scheduled_for);
 * CREATE INDEX idx_payouts_risk_score ON payouts(risk_score) WHERE risk_score > 50;
 */
export interface Payout {
  id: string;
  creatorId: string;
  amount: number;
  currency: string;
  status: PayoutStatus;
  scheduledFor: Date;
  riskScore: number; // 0-100, higher = more risky
  createdAt: Date;
  updatedAt: Date;
}

export type PayoutStatus = 'pending' | 'approved' | 'held' | 'paid' | 'rejected';

/**
 * PAYOUT_INVOICES TABLE
 * Junction table linking invoices to payouts. A payout aggregates earnings from
 * multiple invoices (e.g., subscription payments, tips, PPV content).
 * 
 * CREATE TABLE payout_invoices (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   payout_id UUID NOT NULL REFERENCES payouts(id) ON DELETE CASCADE,
 *   invoice_number VARCHAR(50) NOT NULL,
 *   amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
 *   description VARCHAR(255),
 *   status payout_invoice_status_enum NOT NULL DEFAULT 'pending',
 *   period_start DATE,
 *   period_end DATE,
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * CREATE INDEX idx_payout_invoices_payout ON payout_invoices(payout_id);
 * CREATE INDEX idx_payout_invoices_number ON payout_invoices(invoice_number);
 */
export interface PayoutInvoice {
  id: string;
  payoutId: string;
  invoiceNumber: string;
  amount: number;
  description: string;
  status: PayoutInvoiceStatus;
  periodStart: Date;
  periodEnd: Date;
  createdAt: Date;
}

export type PayoutInvoiceStatus = 'pending' | 'included' | 'excluded';

/**
 * PAYMENTS TABLE
 * Represents actual payment execution for a payout. A payout may have one
 * active payment at a time (previous failed payments are kept for history).
 * 
 * CREATE TABLE payments (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   payout_id UUID NOT NULL REFERENCES payouts(id) ON DELETE RESTRICT,
 *   external_ref VARCHAR(100),
 *   amount DECIMAL(12,2) NOT NULL CHECK (amount > 0),
 *   currency CHAR(3) NOT NULL,
 *   status payment_status_enum NOT NULL DEFAULT 'pending',
 *   processor VARCHAR(50) NOT NULL,
 *   processor_response JSONB,
 *   created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 *   updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * CREATE INDEX idx_payments_payout ON payments(payout_id);
 * CREATE UNIQUE INDEX idx_payments_external_ref ON payments(external_ref) WHERE external_ref IS NOT NULL;
 * CREATE INDEX idx_payments_status ON payments(status);
 */
export interface Payment {
  id: string;
  payoutId: string;
  externalRef: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  processor: string;
  processorResponse: Record<string, unknown> | null;
  createdAt: Date;
  updatedAt: Date;
}

export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed';

/**
 * PAYMENT_ATTEMPTS TABLE
 * Immutable log of each attempt to process a payment. Used for debugging,
 * retry logic, and compliance reporting.
 * 
 * CREATE TABLE payment_attempts (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
 *   attempt_number INT NOT NULL,
 *   status payment_attempt_status_enum NOT NULL,
 *   error_code VARCHAR(50),
 *   error_message TEXT,
 *   request_payload JSONB,
 *   response_payload JSONB,
 *   duration_ms INT,
 *   attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * CREATE INDEX idx_payment_attempts_payment ON payment_attempts(payment_id);
 * CREATE INDEX idx_payment_attempts_status ON payment_attempts(status);
 * -- Unique constraint ensures attempt numbers are sequential per payment
 * CREATE UNIQUE INDEX idx_payment_attempts_unique ON payment_attempts(payment_id, attempt_number);
 */
export interface PaymentAttempt {
  id: string;
  paymentId: string;
  attemptNumber: number;
  status: PaymentAttemptStatus;
  errorCode: string | null;
  errorMessage: string | null;
  requestPayload: Record<string, unknown> | null;
  responsePayload: Record<string, unknown> | null;
  durationMs: number | null;
  attemptedAt: Date;
}

export type PaymentAttemptStatus = 'success' | 'failed' | 'timeout';

/**
 * FRAUD_SIGNALS TABLE
 * Stores fraud detection signals. Lives OUTSIDE payments because:
 * 
 * 1. CROSS-PAYOUT ANALYSIS: Signals can reference patterns across multiple
 *    payouts (e.g., velocity checks, similar account details)
 * 2. RETENTION POLICIES: Fraud data is kept longer for ML training and
 *    compliance, separate from payment data retention
 * 3. PRE-PAYMENT DETECTION: Signals may be generated before a payment
 *    is even created (during payout scheduling)
 * 4. SERVICE OWNERSHIP: Allows fraud detection to be a separate microservice
 *    with its own data store in a distributed architecture
 * 5. HISTORICAL ANALYSIS: Enables pattern detection across time without
 *    joining through multiple payment tables
 * 
 * CREATE TABLE fraud_signals (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   payout_id UUID NOT NULL REFERENCES payouts(id) ON DELETE CASCADE,
 *   signal_type VARCHAR(50) NOT NULL,
 *   severity fraud_severity_enum NOT NULL,
 *   description TEXT NOT NULL,
 *   metadata JSONB NOT NULL DEFAULT '{}',
 *   is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
 *   resolved_at TIMESTAMPTZ,
 *   resolved_by VARCHAR(100),
 *   detected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * CREATE INDEX idx_fraud_signals_payout ON fraud_signals(payout_id);
 * CREATE INDEX idx_fraud_signals_severity ON fraud_signals(severity);
 * CREATE INDEX idx_fraud_signals_type ON fraud_signals(signal_type);
 * CREATE INDEX idx_fraud_signals_unresolved ON fraud_signals(payout_id) WHERE NOT is_resolved;
 */
export interface FraudSignal {
  id: string;
  payoutId: string;
  signalType: FraudSignalType;
  severity: FraudSeverity;
  description: string;
  metadata: Record<string, unknown>;
  isResolved: boolean;
  resolvedAt: Date | null;
  resolvedBy: string | null;
  detectedAt: Date;
}

export type FraudSignalType = 
  | 'velocity_spike'      // Unusual increase in earnings
  | 'new_account'         // Recently created account
  | 'payout_pattern'      // Suspicious payout timing/amounts
  | 'geo_mismatch'        // IP location doesn't match account
  | 'chargeback_history'  // Past chargebacks on linked payments
  | 'identity_mismatch'   // Payout details don't match verified identity
  | 'duplicate_account'   // Potential duplicate/multi-account
  | 'manual_flag';        // Manually flagged by operations

export type FraudSeverity = 'low' | 'medium' | 'high' | 'critical';

/**
 * PAYOUT_DECISIONS TABLE
 * Immutable audit log of all decisions made on payouts. This is the primary
 * audit trail for compliance and dispute resolution.
 * 
 * AUDIT DESIGN PRINCIPLES:
 * - Append-only: Decisions are never updated or deleted
 * - Complete history: Every status change creates a new record
 * - Attribution: Every decision tracks who made it and when
 * - Reasoning: Free-text reason field for compliance documentation
 * 
 * CREATE TABLE payout_decisions (
 *   id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 *   payout_id UUID NOT NULL REFERENCES payouts(id) ON DELETE RESTRICT,
 *   previous_status payout_status_enum,
 *   new_status payout_status_enum NOT NULL,
 *   decision payout_decision_enum NOT NULL,
 *   reason TEXT,
 *   decided_by VARCHAR(100) NOT NULL,
 *   ip_address INET,
 *   user_agent TEXT,
 *   decided_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 * );
 * 
 * CREATE INDEX idx_payout_decisions_payout ON payout_decisions(payout_id);
 * CREATE INDEX idx_payout_decisions_decided_at ON payout_decisions(decided_at);
 * CREATE INDEX idx_payout_decisions_decided_by ON payout_decisions(decided_by);
 * -- For compliance queries: find all decisions in a time range
 * CREATE INDEX idx_payout_decisions_audit ON payout_decisions(decided_at, decision);
 */
export interface PayoutDecision {
  id: string;
  payoutId: string;
  previousStatus: PayoutStatus | null;
  newStatus: PayoutStatus;
  decision: PayoutDecisionType;
  reason: string | null;
  decidedBy: string;
  ipAddress: string | null;
  userAgent: string | null;
  decidedAt: Date;
}

export type PayoutDecisionType = 'approved' | 'held' | 'rejected' | 'released' | 'auto_approved';

// ============================================
// AGGREGATE/VIEW TYPES FOR API RESPONSES
// ============================================

/**
 * Extended payout with related data for the detail panel
 */
export interface PayoutWithDetails extends Payout {
  creator: Creator;
  invoices: PayoutInvoice[];
  latestPayment: Payment | null;
  latestPaymentAttempt: PaymentAttempt | null;
  fraudSignals: FraudSignal[];
  decisions: PayoutDecision[];
}

/**
 * Summary stats for the Funds Snapshot header
 */
export interface FundsSnapshot {
  totalScheduledToday: number;
  heldAmount: number;
  flaggedAmount: number;
  currency: string;
  payoutCounts: {
    all: number;
    pending: number;
    flagged: number;
    held: number;
    paid: number;
    rejected: number;
  };
}

/**
 * Payout list item for the table view
 */
export interface PayoutListItem {
  id: string;
  creator: {
    id: string;
    username: string;
    displayName: string;
  };
  amount: number;
  currency: string;
  payoutMethod: PayoutMethod;
  scheduledFor: Date;
  status: PayoutStatus;
  riskScore: number;
  hasFraudSignals: boolean;
  fraudSignalCount: number;
}

