import { http, HttpResponse } from 'msw';

// Mock payout data
export const mockPayoutWithDetails = {
  id: 'payout-test-1',
  creatorId: 'creator-1',
  amount: 2500,
  currency: 'USD',
  status: 'pending' as const,
  scheduledFor: '2024-01-15T00:00:00.000Z',
  riskScore: 25,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-10T00:00:00.000Z',
  creator: {
    id: 'creator-1',
    username: 'test_creator',
    email: 'test@example.com',
    displayName: 'Test Creator',
    payoutMethod: 'bank_transfer' as const,
    payoutDetails: { bankName: 'Test Bank' },
    createdAt: '2023-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
  invoices: [
    {
      id: 'inv-1',
      payoutId: 'payout-test-1',
      invoiceNumber: 'INV-001',
      amount: 2000,
      description: 'Subscription revenue',
      status: 'included' as const,
      periodStart: '2024-01-01T00:00:00.000Z',
      periodEnd: '2024-01-15T00:00:00.000Z',
      createdAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'inv-2',
      payoutId: 'payout-test-1',
      invoiceNumber: 'INV-002',
      amount: 500,
      description: 'Tips',
      status: 'included' as const,
      periodStart: '2024-01-01T00:00:00.000Z',
      periodEnd: '2024-01-15T00:00:00.000Z',
      createdAt: '2024-01-01T00:00:00.000Z',
    },
  ],
  latestPayment: null,
  latestPaymentAttempt: null,
  fraudSignals: [],
  decisions: [],
};

export const mockPayoutWithFraudSignals = {
  ...mockPayoutWithDetails,
  id: 'payout-test-2',
  riskScore: 85,
  fraudSignals: [
    {
      id: 'fraud-1',
      payoutId: 'payout-test-2',
      signalType: 'velocity_spike',
      severity: 'high' as const,
      description: 'Unusual earnings spike detected',
      metadata: {},
      isResolved: false,
      resolvedAt: null,
      resolvedBy: null,
      detectedAt: '2024-01-10T00:00:00.000Z',
    },
  ],
};

export const mockPaidPayout = {
  ...mockPayoutWithDetails,
  id: 'payout-test-3',
  status: 'paid' as const,
};

export const mockRejectedPayout = {
  ...mockPayoutWithDetails,
  id: 'payout-test-4',
  status: 'rejected' as const,
};

// API handlers
export const handlers = [
  // Get payout details
  http.get('/api/payouts/:id', ({ params }) => {
    const { id } = params;
    
    if (id === 'payout-test-1') {
      return HttpResponse.json({ data: mockPayoutWithDetails });
    }
    if (id === 'payout-test-2') {
      return HttpResponse.json({ data: mockPayoutWithFraudSignals });
    }
    if (id === 'payout-test-3') {
      return HttpResponse.json({ data: mockPaidPayout });
    }
    if (id === 'payout-test-4') {
      return HttpResponse.json({ data: mockRejectedPayout });
    }
    if (id === 'not-found') {
      return HttpResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Payout not found' } },
        { status: 404 }
      );
    }
    
    return HttpResponse.json({ data: mockPayoutWithDetails });
  }),

  // Approve payout
  http.post('/api/payouts/:id/approve', async ({ params }) => {
    const { id } = params;
    
    if (id === 'payout-test-3') {
      return HttpResponse.json(
        { error: { code: 'INVALID_STATE', message: 'Cannot approve an already paid payout' } },
        { status: 400 }
      );
    }
    
    return HttpResponse.json({
      data: { ...mockPayoutWithDetails, id, status: 'approved' },
      message: 'Payout approved successfully',
    });
  }),

  // Hold payout
  http.post('/api/payouts/:id/hold', async ({ params }) => {
    const { id } = params;
    
    return HttpResponse.json({
      data: { ...mockPayoutWithDetails, id, status: 'held' },
      message: 'Payout placed on hold',
    });
  }),

  // Reject payout
  http.post('/api/payouts/:id/reject', async ({ request, params }) => {
    const { id } = params;
    const body = await request.json() as { reason?: string };
    
    if (!body.reason || body.reason.trim() === '') {
      return HttpResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Reason is required when rejecting a payout' } },
        { status: 400 }
      );
    }
    
    return HttpResponse.json({
      data: { ...mockPayoutWithDetails, id, status: 'rejected' },
      message: 'Payout rejected',
    });
  }),
];

