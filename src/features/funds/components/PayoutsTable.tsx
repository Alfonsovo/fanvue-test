import { format } from 'date-fns';
import { AlertTriangle, Building2, CreditCard, Wallet } from 'lucide-react';
import clsx from 'clsx';
import type { PayoutListItem, PayoutStatus, PayoutMethod } from '../types';

interface PayoutsTableProps {
  payouts: PayoutListItem[];
  isLoading: boolean;
  onSelectPayout?: (payoutId: string) => void;
  selectedPayoutId?: string | null;
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

function StatusBadge({ status }: { status: PayoutStatus }) {
  const styles: Record<PayoutStatus, string> = {
    pending: 'bg-blue-50 text-blue-700 border-blue-200',
    approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    held: 'bg-amber-50 text-amber-700 border-amber-200',
    paid: 'bg-green-50 text-green-700 border-green-200',
    rejected: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <span className={clsx(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border',
      styles[status]
    )}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function MethodIcon({ method }: { method: PayoutMethod }) {
  const icons: Record<PayoutMethod, React.ReactNode> = {
    bank_transfer: <Building2 size={16} className="text-slate-500" />,
    paypal: <CreditCard size={16} className="text-blue-500" />,
    wise: <Wallet size={16} className="text-emerald-500" />,
  };

  const labels: Record<PayoutMethod, string> = {
    bank_transfer: 'Bank',
    paypal: 'PayPal',
    wise: 'Wise',
  };

  return (
    <div className="flex items-center gap-2">
      {icons[method]}
      <span className="text-sm text-slate-600">{labels[method]}</span>
    </div>
  );
}

function RiskScore({ score, hasFraudSignals }: { score: number; hasFraudSignals: boolean }) {
  let color = 'text-green-600 bg-green-50';
  if (score >= 70) {
    color = 'text-red-600 bg-red-50';
  } else if (score >= 40) {
    color = 'text-amber-600 bg-amber-50';
  }

  return (
    <div className="flex items-center gap-2">
      <span className={clsx('px-2 py-0.5 rounded text-xs font-medium', color)}>
        {score}
      </span>
      {hasFraudSignals && (
        <AlertTriangle size={14} className="text-red-500" />
      )}
    </div>
  );
}

function TableSkeleton() {
  return (
    <div className="space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="flex gap-4 p-4">
          <div className="h-5 w-32 bg-slate-200 rounded animate-pulse" />
          <div className="h-5 w-24 bg-slate-200 rounded animate-pulse" />
          <div className="h-5 w-20 bg-slate-200 rounded animate-pulse" />
          <div className="h-5 w-24 bg-slate-200 rounded animate-pulse" />
          <div className="h-5 w-16 bg-slate-200 rounded animate-pulse" />
          <div className="h-5 w-12 bg-slate-200 rounded animate-pulse" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-12">
      <div className="text-slate-400 mb-2">
        <Wallet size={48} className="mx-auto" />
      </div>
      <h3 className="text-lg font-medium text-slate-600">No payouts found</h3>
      <p className="text-sm text-slate-400">There are no payouts matching your filter.</p>
    </div>
  );
}

export function PayoutsTable({ payouts, isLoading, onSelectPayout, selectedPayoutId }: PayoutsTableProps) {
  if (isLoading) {
    return <TableSkeleton />;
  }

  if (payouts.length === 0) {
    return <EmptyState />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-slate-200">
            <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Creator
            </th>
            <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Amount
            </th>
            <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Method
            </th>
            <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Scheduled
            </th>
            <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Status
            </th>
            <th className="text-left py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Risk
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {payouts.map((payout) => (
            <tr 
              key={payout.id} 
              onClick={() => onSelectPayout?.(payout.id)}
              className={clsx(
                'transition-colors cursor-pointer',
                selectedPayoutId === payout.id 
                  ? 'bg-blue-50 hover:bg-blue-100' 
                  : 'hover:bg-slate-50'
              )}
            >
              <td className="py-4 px-4">
                <div>
                  <p className="font-medium text-slate-900">{payout.creator.displayName}</p>
                  <p className="text-sm text-slate-500">@{payout.creator.username}</p>
                </div>
              </td>
              <td className="py-4 px-4">
                <p className="font-medium text-slate-900">
                  {formatCurrency(payout.amount, payout.currency)}
                </p>
              </td>
              <td className="py-4 px-4">
                <MethodIcon method={payout.payoutMethod} />
              </td>
              <td className="py-4 px-4">
                <p className="text-sm text-slate-600">
                  {format(new Date(payout.scheduledFor), 'MMM d, yyyy')}
                </p>
              </td>
              <td className="py-4 px-4">
                <StatusBadge status={payout.status} />
              </td>
              <td className="py-4 px-4">
                <RiskScore score={payout.riskScore} hasFraudSignals={payout.hasFraudSignals} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

