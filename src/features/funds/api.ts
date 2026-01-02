import type { 
  FundsSnapshot, 
  PayoutListItem, 
  PayoutWithDetails,
  ApiResponse,
  ApiError,
  FilterType,
  Payout,
} from './types';

const API_BASE = '/api';

/**
 * Fetch funds snapshot for dashboard header
 */
export async function fetchFundsSnapshot(): Promise<FundsSnapshot> {
  const response = await fetch(`${API_BASE}/payouts/snapshot`);
  
  if (!response.ok) {
    throw new Error('Failed to fetch funds snapshot');
  }
  
  const json: ApiResponse<FundsSnapshot> = await response.json();
  return json.data;
}

/**
 * Fetch payouts list with optional filter
 */
export async function fetchPayouts(filter?: FilterType): Promise<PayoutListItem[]> {
  const params = new URLSearchParams();
  
  if (filter && filter !== 'all') {
    if (filter === 'flagged') {
      params.append('filter', 'flagged');
    } else {
      params.append('status', filter);
    }
  }
  
  const url = params.toString() 
    ? `${API_BASE}/payouts?${params.toString()}` 
    : `${API_BASE}/payouts`;
    
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new Error('Failed to fetch payouts');
  }
  
  const json: ApiResponse<PayoutListItem[]> = await response.json();
  return json.data;
}

/**
 * Fetch payout details with all related data
 */
export async function fetchPayoutDetails(payoutId: string): Promise<PayoutWithDetails> {
  const response = await fetch(`${API_BASE}/payouts/${payoutId}`);
  
  if (!response.ok) {
    const errorData: ApiError = await response.json();
    throw new Error(errorData.error?.message || 'Failed to fetch payout details');
  }
  
  const json: ApiResponse<PayoutWithDetails> = await response.json();
  return json.data;
}

/**
 * Approve a payout
 */
export async function approvePayout(payoutId: string, reason?: string): Promise<Payout> {
  const response = await fetch(`${API_BASE}/payouts/${payoutId}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  
  if (!response.ok) {
    const errorData: ApiError = await response.json();
    throw new Error(errorData.error?.message || 'Failed to approve payout');
  }
  
  const json: ApiResponse<Payout> = await response.json();
  return json.data;
}

/**
 * Hold a payout
 */
export async function holdPayout(payoutId: string, reason?: string): Promise<Payout> {
  const response = await fetch(`${API_BASE}/payouts/${payoutId}/hold`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  
  if (!response.ok) {
    const errorData: ApiError = await response.json();
    throw new Error(errorData.error?.message || 'Failed to hold payout');
  }
  
  const json: ApiResponse<Payout> = await response.json();
  return json.data;
}

/**
 * Reject a payout (requires reason)
 */
export async function rejectPayout(payoutId: string, reason: string): Promise<Payout> {
  const response = await fetch(`${API_BASE}/payouts/${payoutId}/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reason }),
  });
  
  if (!response.ok) {
    const errorData: ApiError = await response.json();
    throw new Error(errorData.error?.message || 'Failed to reject payout');
  }
  
  const json: ApiResponse<Payout> = await response.json();
  return json.data;
}

