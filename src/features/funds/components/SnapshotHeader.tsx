import { DollarSign, PauseCircle, AlertTriangle } from 'lucide-react';
import type { FundsSnapshot } from '../types';

interface SnapshotHeaderProps {
  snapshot: FundsSnapshot | undefined;
  isLoading: boolean;
}

function formatCurrency(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

function StatCard({ 
  label, 
  value, 
  icon: Icon, 
  isLoading,
  variant = 'default',
}: { 
  label: string; 
  value: string; 
  icon: React.ElementType;
  isLoading: boolean;
  variant?: 'default' | 'warning' | 'danger';
}) {
  const variantStyles = {
    default: 'bg-slate-50 border-slate-200 text-slate-700',
    warning: 'bg-amber-50 border-amber-200 text-amber-700',
    danger: 'bg-red-50 border-red-200 text-red-700',
  };

  const iconStyles = {
    default: 'text-slate-500',
    warning: 'text-amber-500',
    danger: 'text-red-500',
  };

  return (
    <div className={`flex items-center gap-4 px-5 py-4 rounded-lg border ${variantStyles[variant]}`}>
      <div className={`p-2.5 rounded-full bg-white shadow-sm ${iconStyles[variant]}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide opacity-70">{label}</p>
        {isLoading ? (
          <div className="h-7 w-24 bg-slate-200 rounded animate-pulse mt-1" />
        ) : (
          <p className="text-xl font-semibold">{value}</p>
        )}
      </div>
    </div>
  );
}

export function SnapshotHeader({ snapshot, isLoading }: SnapshotHeaderProps) {
  const currency = snapshot?.currency || 'USD';

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <StatCard
        label="Scheduled Today"
        value={formatCurrency(snapshot?.totalScheduledToday || 0, currency)}
        icon={DollarSign}
        isLoading={isLoading}
        variant="default"
      />
      <StatCard
        label="Held Amount"
        value={formatCurrency(snapshot?.heldAmount || 0, currency)}
        icon={PauseCircle}
        isLoading={isLoading}
        variant="warning"
      />
      <StatCard
        label="Flagged Amount"
        value={formatCurrency(snapshot?.flaggedAmount || 0, currency)}
        icon={AlertTriangle}
        isLoading={isLoading}
        variant="danger"
      />
    </div>
  );
}

