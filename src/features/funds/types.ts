// ============================================
// FUNDS CONSOLE TYPES
// Matches the server API response types
// ============================================

export type PayoutStatus = 'pending' | 'approved' | 'held' | 'paid' | 'rejected';
export type PayoutMethod = 'bank_transfer' | 'paypal' | 'wise';
export type FilterType = 'all' | 'pending' | 'flagged' | 'paid';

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
  scheduledFor: string;
  status: PayoutStatus;
  riskScore: number;
  hasFraudSignals: boolean;
  fraudSignalCount: number;
}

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

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

/**
 * Payout entity (returned from mutation responses)
 */
export interface Payout {
  id: string;
  creatorId: string;
  amount: number;
  currency: string;
  status: PayoutStatus;
  scheduledFor: string;
  riskScore: number;
  createdAt: string;
  updatedAt: string;
}

// ============================================
// PAYOUT DETAIL TYPES
// ============================================

export interface PayoutInvoice {
  id: string;
  payoutId: string;
  invoiceNumber: string;
  amount: number;
  description: string;
  status: 'pending' | 'included' | 'excluded';
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  payoutId: string;
  externalRef: string | null;
  amount: number;
  currency: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  processor: string;
  processorResponse: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentAttempt {
  id: string;
  paymentId: string;
  attemptNumber: number;
  status: 'success' | 'failed' | 'timeout';
  errorCode: string | null;
  errorMessage: string | null;
  durationMs: number | null;
  attemptedAt: string;
}

export interface FraudSignal {
  id: string;
  payoutId: string;
  signalType: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  metadata: Record<string, unknown>;
  isResolved: boolean;
  resolvedAt: string | null;
  resolvedBy: string | null;
  detectedAt: string;
}

export interface PayoutDecision {
  id: string;
  payoutId: string;
  previousStatus: PayoutStatus | null;
  newStatus: PayoutStatus;
  decision: string;
  reason: string | null;
  decidedBy: string;
  decidedAt: string;
}

export interface Creator {
  id: string;
  username: string;
  email: string;
  displayName: string;
  payoutMethod: PayoutMethod;
  payoutDetails: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface PayoutWithDetails {
  id: string;
  creatorId: string;
  amount: number;
  currency: string;
  status: PayoutStatus;
  scheduledFor: string;
  riskScore: number;
  createdAt: string;
  updatedAt: string;
  creator: Creator;
  invoices: PayoutInvoice[];
  latestPayment: Payment | null;
  latestPaymentAttempt: PaymentAttempt | null;
  fraudSignals: FraudSignal[];
  decisions: PayoutDecision[];
}

