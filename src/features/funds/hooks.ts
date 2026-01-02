import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  fetchFundsSnapshot, 
  fetchPayouts, 
  fetchPayoutDetails,
  approvePayout,
  holdPayout,
  rejectPayout,
} from './api';
import type { FilterType } from './types';

/**
 * Hook to fetch funds snapshot data
 */
export function useFundsSnapshot() {
  return useQuery({
    queryKey: ['funds-snapshot'],
    queryFn: fetchFundsSnapshot,
    staleTime: 30_000, // 30 seconds
  });
}

/**
 * Hook to fetch payouts list with optional filter
 */
export function usePayouts(filter: FilterType = 'all') {
  return useQuery({
    queryKey: ['payouts', filter],
    queryFn: () => fetchPayouts(filter),
    staleTime: 30_000, // 30 seconds
  });
}

/**
 * Hook to fetch payout details
 */
export function usePayoutDetails(payoutId: string | null) {
  return useQuery({
    queryKey: ['payout', payoutId],
    queryFn: () => fetchPayoutDetails(payoutId!),
    enabled: !!payoutId,
    staleTime: 30_000,
  });
}

/**
 * Hook to approve a payout
 */
export function useApprovePayout() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ payoutId, reason }: { payoutId: string; reason?: string }) => 
      approvePayout(payoutId, reason),
    onSuccess: (_data, variables) => {
      // Invalidate related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['payouts'] });
      queryClient.invalidateQueries({ queryKey: ['payout', variables.payoutId] });
      queryClient.invalidateQueries({ queryKey: ['funds-snapshot'] });
    },
  });
}

/**
 * Hook to hold a payout
 */
export function useHoldPayout() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ payoutId, reason }: { payoutId: string; reason?: string }) => 
      holdPayout(payoutId, reason),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['payouts'] });
      queryClient.invalidateQueries({ queryKey: ['payout', variables.payoutId] });
      queryClient.invalidateQueries({ queryKey: ['funds-snapshot'] });
    },
  });
}

/**
 * Hook to reject a payout
 */
export function useRejectPayout() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ payoutId, reason }: { payoutId: string; reason: string }) => 
      rejectPayout(payoutId, reason),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['payouts'] });
      queryClient.invalidateQueries({ queryKey: ['payout', variables.payoutId] });
      queryClient.invalidateQueries({ queryKey: ['funds-snapshot'] });
    },
  });
}

