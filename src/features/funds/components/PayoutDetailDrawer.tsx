import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  PauseCircle, 
  XCircle,
  FileText,
  CreditCard,
  Shield,
  Clock,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import clsx from 'clsx';
import { usePayoutDetails, useApprovePayout, useHoldPayout, useRejectPayout } from '../hooks';
import type { PayoutWithDetails, FraudSignal, PayoutInvoice, PaymentAttempt } from '../types';

interface PayoutDetailDrawerProps {
  payoutId: string | null;
  onClose: () => void;
}

// Lock body scroll when drawer is open
function useBodyScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (isLocked) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isLocked]);
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

// ============================================
// SUB-COMPONENTS
// ============================================

function DrawerSkeleton() {
  return (
    <div className="p-6 space-y-6">
      <div className="h-8 w-48 bg-slate-200 rounded animate-pulse" />
      <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
      <div className="space-y-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-16 bg-slate-100 rounded animate-pulse" />
        ))}
      </div>
    </div>
  );
}

function InvoicesList({ invoices }: { invoices: PayoutInvoice[] }) {
  if (invoices.length === 0) {
    return <p className="text-sm text-slate-500 italic">No invoices</p>;
  }

  return (
    <div className="space-y-2">
      {invoices.map((invoice) => (
        <div 
          key={invoice.id}
          className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
        >
          <div>
            <p className="text-sm font-medium text-slate-900">{invoice.invoiceNumber}</p>
            <p className="text-xs text-slate-500">{invoice.description}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-slate-900">
              {formatCurrency(invoice.amount, 'USD')}
            </p>
            <span className={clsx(
              'text-xs px-2 py-0.5 rounded-full',
              invoice.status === 'included' && 'bg-green-100 text-green-700',
              invoice.status === 'excluded' && 'bg-red-100 text-red-700',
              invoice.status === 'pending' && 'bg-blue-100 text-blue-700',
            )}>
              {invoice.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

function PaymentAttemptCard({ attempt }: { attempt: PaymentAttempt | null }) {
  if (!attempt) {
    return <p className="text-sm text-slate-500 italic">No payment attempts yet</p>;
  }

  return (
    <div className={clsx(
      'p-4 rounded-lg border',
      attempt.status === 'success' && 'bg-green-50 border-green-200',
      attempt.status === 'failed' && 'bg-red-50 border-red-200',
      attempt.status === 'timeout' && 'bg-amber-50 border-amber-200',
    )}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium">
          Attempt #{attempt.attemptNumber}
        </span>
        <span className={clsx(
          'text-xs font-medium px-2 py-1 rounded-full',
          attempt.status === 'success' && 'bg-green-200 text-green-800',
          attempt.status === 'failed' && 'bg-red-200 text-red-800',
          attempt.status === 'timeout' && 'bg-amber-200 text-amber-800',
        )}>
          {attempt.status.toUpperCase()}
        </span>
      </div>
      <p className="text-xs text-slate-600">
        {format(new Date(attempt.attemptedAt), 'MMM d, yyyy h:mm a')}
      </p>
      {attempt.errorMessage && (
        <p className="text-xs text-red-600 mt-2">{attempt.errorMessage}</p>
      )}
      {attempt.durationMs && (
        <p className="text-xs text-slate-500 mt-1">Duration: {attempt.durationMs}ms</p>
      )}
    </div>
  );
}

function FraudSignalsList({ signals }: { signals: FraudSignal[] }) {
  if (signals.length === 0) {
    return (
      <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle2 size={16} />
          <span className="text-sm font-medium">No fraud signals detected</span>
        </div>
      </div>
    );
  }

  const severityColors = {
    low: 'bg-blue-50 border-blue-200 text-blue-700',
    medium: 'bg-amber-50 border-amber-200 text-amber-700',
    high: 'bg-orange-50 border-orange-200 text-orange-700',
    critical: 'bg-red-50 border-red-200 text-red-700',
  };

  return (
    <div className="space-y-2">
      {signals.map((signal) => (
        <div 
          key={signal.id}
          className={clsx(
            'p-3 rounded-lg border',
            severityColors[signal.severity]
          )}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} />
              <span className="text-sm font-medium capitalize">
                {signal.signalType.replace(/_/g, ' ')}
              </span>
            </div>
            <span className="text-xs font-medium uppercase px-2 py-0.5 rounded bg-white/50">
              {signal.severity}
            </span>
          </div>
          <p className="text-xs opacity-80">{signal.description}</p>
          {signal.isResolved && (
            <p className="text-xs mt-2 opacity-60">
              ✓ Resolved by {signal.resolvedBy}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function ActionButtons({ 
  payout, 
  onClose 
}: { 
  payout: PayoutWithDetails;
  onClose: () => void;
}) {
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const approveMutation = useApprovePayout();
  const holdMutation = useHoldPayout();
  const rejectMutation = useRejectPayout();

  const isLoading = approveMutation.isPending || holdMutation.isPending || rejectMutation.isPending;
  const isTerminalState = payout.status === 'paid' || payout.status === 'rejected';

  const handleApprove = async () => {
    setFeedback(null);
    try {
      await approveMutation.mutateAsync({ payoutId: payout.id });
      setFeedback({ type: 'success', message: 'Payout approved successfully' });
      setTimeout(() => onClose(), 1500);
    } catch (error) {
      setFeedback({ type: 'error', message: (error as Error).message });
    }
  };

  const handleHold = async () => {
    setFeedback(null);
    try {
      await holdMutation.mutateAsync({ payoutId: payout.id });
      setFeedback({ type: 'success', message: 'Payout placed on hold' });
      setTimeout(() => onClose(), 1500);
    } catch (error) {
      setFeedback({ type: 'error', message: (error as Error).message });
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) {
      setFeedback({ type: 'error', message: 'Reason is required for rejection' });
      return;
    }
    setFeedback(null);
    try {
      await rejectMutation.mutateAsync({ payoutId: payout.id, reason: rejectReason });
      setFeedback({ type: 'success', message: 'Payout rejected' });
      setTimeout(() => onClose(), 1500);
    } catch (error) {
      setFeedback({ type: 'error', message: (error as Error).message });
    }
  };

  if (isTerminalState) {
    return (
      <div className="p-4 bg-slate-100 rounded-lg">
        <p className="text-sm text-slate-600 text-center">
          This payout is <strong>{payout.status}</strong> and cannot be modified.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Feedback */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={clsx(
              'p-3 rounded-lg flex items-center gap-2',
              feedback.type === 'success' && 'bg-green-50 text-green-700 border border-green-200',
              feedback.type === 'error' && 'bg-red-50 text-red-700 border border-red-200',
            )}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 size={16} />
            ) : (
              <AlertCircle size={16} />
            )}
            <span className="text-sm">{feedback.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleApprove}
          disabled={isLoading || payout.status === 'approved'}
          className={clsx(
            'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg',
            'text-sm font-medium transition-all',
            'bg-emerald-600 text-white hover:bg-emerald-700',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          {approveMutation.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <CheckCircle2 size={16} />
          )}
          Approve
        </button>

        <button
          onClick={handleHold}
          disabled={isLoading || payout.status === 'held'}
          className={clsx(
            'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg',
            'text-sm font-medium transition-all',
            'bg-amber-500 text-white hover:bg-amber-600',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          {holdMutation.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <PauseCircle size={16} />
          )}
          Hold
        </button>

        <button
          onClick={() => setShowRejectForm(!showRejectForm)}
          disabled={isLoading}
          className={clsx(
            'flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg',
            'text-sm font-medium transition-all',
            'bg-red-600 text-white hover:bg-red-700',
            'disabled:opacity-50 disabled:cursor-not-allowed'
          )}
        >
          <XCircle size={16} />
          Reject
        </button>
      </div>

      {/* Reject Form */}
      <AnimatePresence>
        {showRejectForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg space-y-3">
              <label className="block">
                <span className="text-sm font-medium text-red-800">
                  Reason for rejection <span className="text-red-600">*</span>
                </span>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter the reason for rejecting this payout..."
                  className="mt-1 w-full px-3 py-2 text-sm border border-red-300 rounded-lg 
                             focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent
                             bg-white text-slate-900 placeholder:text-slate-400"
                  rows={3}
                />
              </label>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setShowRejectForm(false);
                    setRejectReason('');
                  }}
                  className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={rejectMutation.isPending || !rejectReason.trim()}
                  className={clsx(
                    'px-4 py-1.5 text-sm font-medium rounded',
                    'bg-red-600 text-white hover:bg-red-700',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    'flex items-center gap-2'
                  )}
                >
                  {rejectMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                  Confirm Rejection
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================
// MAIN DRAWER COMPONENT
// ============================================

export function PayoutDetailDrawer({ payoutId, onClose }: PayoutDetailDrawerProps) {
  const { data: payout, isLoading, isError, error } = usePayoutDetails(payoutId);
  
  // Lock body scroll when drawer is open
  useBodyScrollLock(!!payoutId);

  return (
    <AnimatePresence>
      {payoutId && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/30 z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-lg bg-white shadow-xl z-50 
                       overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 
                          flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-slate-900">Payout Details</h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            {/* Content */}
            {isLoading ? (
              <DrawerSkeleton />
            ) : isError ? (
              <div className="p-6">
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-700">{(error as Error).message}</p>
                </div>
              </div>
            ) : payout ? (
              <div className="p-6 space-y-6">
                {/* Creator Info */}
                <div className="border-b border-slate-100 pb-6">
                  <h3 className="text-xl font-semibold text-slate-900">
                    {payout.creator.displayName}
                  </h3>
                  <p className="text-sm text-slate-500">@{payout.creator.username}</p>
                  <div className="mt-4 grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Amount</p>
                      <p className="text-lg font-semibold text-slate-900">
                        {formatCurrency(payout.amount, payout.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Status</p>
                      <span className={clsx(
                        'inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium mt-1',
                        payout.status === 'pending' && 'bg-blue-100 text-blue-700',
                        payout.status === 'approved' && 'bg-emerald-100 text-emerald-700',
                        payout.status === 'held' && 'bg-amber-100 text-amber-700',
                        payout.status === 'paid' && 'bg-green-100 text-green-700',
                        payout.status === 'rejected' && 'bg-red-100 text-red-700',
                      )}>
                        {payout.status.charAt(0).toUpperCase() + payout.status.slice(1)}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Scheduled</p>
                      <p className="text-sm text-slate-900">
                        {format(new Date(payout.scheduledFor), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wide">Risk Score</p>
                      <p className={clsx(
                        'text-sm font-medium',
                        payout.riskScore >= 70 && 'text-red-600',
                        payout.riskScore >= 40 && payout.riskScore < 70 && 'text-amber-600',
                        payout.riskScore < 40 && 'text-green-600',
                      )}>
                        {payout.riskScore}/100
                      </p>
                    </div>
                  </div>
                </div>

                {/* Invoices Section */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <FileText size={16} className="text-slate-400" />
                    <h4 className="font-medium text-slate-900">Related Invoices</h4>
                    <span className="text-xs bg-slate-100 px-2 py-0.5 rounded-full text-slate-600">
                      {payout.invoices.length}
                    </span>
                  </div>
                  <InvoicesList invoices={payout.invoices} />
                </div>

                {/* Latest Payment Attempt */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <CreditCard size={16} className="text-slate-400" />
                    <h4 className="font-medium text-slate-900">Latest Payment Attempt</h4>
                  </div>
                  <PaymentAttemptCard attempt={payout.latestPaymentAttempt} />
                </div>

                {/* Fraud Signals */}
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Shield size={16} className="text-slate-400" />
                    <h4 className="font-medium text-slate-900">Fraud Signals</h4>
                    {payout.fraudSignals.filter(s => !s.isResolved).length > 0 && (
                      <span className="text-xs bg-red-100 px-2 py-0.5 rounded-full text-red-600">
                        {payout.fraudSignals.filter(s => !s.isResolved).length} active
                      </span>
                    )}
                  </div>
                  <FraudSignalsList signals={payout.fraudSignals} />
                </div>

                {/* Decision History */}
                {payout.decisions.length > 0 && (
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Clock size={16} className="text-slate-400" />
                      <h4 className="font-medium text-slate-900">Decision History</h4>
                    </div>
                    <div className="space-y-2">
                      {payout.decisions.slice(0, 3).map((decision) => (
                        <div key={decision.id} className="p-3 bg-slate-50 rounded-lg text-sm">
                          <div className="flex justify-between items-center">
                            <span className="font-medium capitalize">{decision.decision}</span>
                            <span className="text-xs text-slate-500">
                              {format(new Date(decision.decidedAt), 'MMM d, h:mm a')}
                            </span>
                          </div>
                          {decision.reason && (
                            <p className="text-xs text-slate-600 mt-1">{decision.reason}</p>
                          )}
                          <p className="text-xs text-slate-400 mt-1">by {decision.decidedBy}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-4 border-t border-slate-200">
                  <ActionButtons payout={payout} onClose={onClose} />
                </div>
              </div>
            ) : null}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

