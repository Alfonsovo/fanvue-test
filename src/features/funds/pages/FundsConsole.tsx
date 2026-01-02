import { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { useLocalStorage } from '@/utils/useLocalStorage';
import { useFundsSnapshot, usePayouts } from '../hooks';
import { SnapshotHeader } from '../components/SnapshotHeader';
import { FilterPills } from '../components/FilterPills';
import { PayoutsTable } from '../components/PayoutsTable';
import { PayoutDetailDrawer } from '../components/PayoutDetailDrawer';
import type { FilterType } from '../types';

export function FundsConsole() {
  // Persist filter in localStorage
  const [filter, setFilter] = useLocalStorage<FilterType>('funds-filter', 'all');
  
  // Selected payout for drawer
  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  
  // Fetch data
  const snapshotQuery = useFundsSnapshot();
  const payoutsQuery = usePayouts(filter);

  // Error state
  const hasError = snapshotQuery.isError || payoutsQuery.isError;
  const errorMessage = snapshotQuery.error?.message || payoutsQuery.error?.message;

  // Refresh handler
  const handleRefresh = () => {
    snapshotQuery.refetch();
    payoutsQuery.refetch();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Funds Console</h1>
              <p className="text-sm text-slate-500">Manage payouts and review transactions</p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={snapshotQuery.isFetching || payoutsQuery.isFetching}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-slate-600 
                         hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors
                         disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw 
                size={16} 
                className={snapshotQuery.isFetching || payoutsQuery.isFetching ? 'animate-spin' : ''} 
              />
              Refresh
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Error State */}
        {hasError && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-3">
            <AlertCircle className="text-red-500 flex-shrink-0" size={20} />
            <div>
              <p className="font-medium text-red-800">Error loading data</p>
              <p className="text-sm text-red-600">{errorMessage || 'Please try again later.'}</p>
            </div>
            <button
              onClick={handleRefresh}
              className="ml-auto px-3 py-1.5 text-sm font-medium text-red-700 
                         hover:bg-red-100 rounded-lg transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Snapshot Stats */}
        <section className="mb-8">
          <SnapshotHeader 
            snapshot={snapshotQuery.data} 
            isLoading={snapshotQuery.isLoading} 
          />
        </section>

        {/* Filters & Table */}
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-4 border-b border-slate-100">
            <FilterPills
              activeFilter={filter}
              onFilterChange={setFilter}
              counts={snapshotQuery.data?.payoutCounts ? {
                all: snapshotQuery.data.payoutCounts.all,
                pending: snapshotQuery.data.payoutCounts.pending,
                flagged: snapshotQuery.data.payoutCounts.flagged,
                paid: snapshotQuery.data.payoutCounts.paid,
              } : undefined}
            />
          </div>
          
          <PayoutsTable 
            payouts={payoutsQuery.data || []} 
            isLoading={payoutsQuery.isLoading}
            onSelectPayout={setSelectedPayoutId}
            selectedPayoutId={selectedPayoutId}
          />
        </section>
      </main>

      {/* Detail Drawer */}
      <PayoutDetailDrawer 
        payoutId={selectedPayoutId} 
        onClose={() => setSelectedPayoutId(null)} 
      />
    </div>
  );
}

