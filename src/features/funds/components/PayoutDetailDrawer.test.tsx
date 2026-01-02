import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@/test/test-utils';
import userEvent from '@testing-library/user-event';
import { PayoutDetailDrawer } from './PayoutDetailDrawer';

// ============================================
// COMPONENT TESTS FOR PAYOUT DETAIL DRAWER
// ============================================
// These tests verify:
// 1. Drawer rendering with payout data
// 2. Action button behavior (Approve, Hold, Reject)
// 3. Form validation for reject reason
// 4. Disabled state for terminal payouts (paid/rejected)
// 5. Loading and error states
// ============================================

describe('PayoutDetailDrawer', () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  describe('Rendering', () => {
    it('should not render when payoutId is null', () => {
      render(<PayoutDetailDrawer payoutId={null} onClose={mockOnClose} />);
      
      expect(screen.queryByText('Payout Details')).not.toBeInTheDocument();
    });

    it('should render drawer with payout details when payoutId is provided', async () => {
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      // Wait for data to load
      await waitFor(() => {
        expect(screen.getByText('Test Creator')).toBeInTheDocument();
      });
      
      expect(screen.getByText('@test_creator')).toBeInTheDocument();
      expect(screen.getByText('$2,500.00')).toBeInTheDocument();
    });

    it('should display related invoices', async () => {
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByText('INV-001')).toBeInTheDocument();
      });
      
      expect(screen.getByText('INV-002')).toBeInTheDocument();
      expect(screen.getByText('Subscription revenue')).toBeInTheDocument();
      expect(screen.getByText('Tips')).toBeInTheDocument();
    });

    it('should display fraud signals when present', async () => {
      render(<PayoutDetailDrawer payoutId="payout-test-2" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByText('velocity spike')).toBeInTheDocument();
      });
      
      expect(screen.getByText('Unusual earnings spike detected')).toBeInTheDocument();
      expect(screen.getByText('high')).toBeInTheDocument();
    });

    it('should show "No fraud signals detected" when none exist', async () => {
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByText('No fraud signals detected')).toBeInTheDocument();
      });
    });
  });

  describe('Action Buttons', () => {
    it('should show Approve, Hold, and Reject buttons for pending payout', async () => {
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /approve/i })).toBeInTheDocument();
      });
      
      expect(screen.getByRole('button', { name: /hold/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
    });

    it('should show disabled message for paid payout', async () => {
      render(<PayoutDetailDrawer payoutId="payout-test-3" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByText(/cannot be modified/i)).toBeInTheDocument();
      });
      
      // Verify there are no action buttons
      expect(screen.queryByRole('button', { name: /approve/i })).not.toBeInTheDocument();
    });

    it('should show disabled message for rejected payout', async () => {
      render(<PayoutDetailDrawer payoutId="payout-test-4" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByText(/cannot be modified/i)).toBeInTheDocument();
      });
      
      // Verify there are no action buttons
      expect(screen.queryByRole('button', { name: /approve/i })).not.toBeInTheDocument();
    });
  });

  describe('Approve Action', () => {
    it('should approve payout when Approve button is clicked', async () => {
      const user = userEvent.setup();
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /approve/i })).toBeInTheDocument();
      });
      
      await user.click(screen.getByRole('button', { name: /approve/i }));
      
      await waitFor(() => {
        expect(screen.getByText('Payout approved successfully')).toBeInTheDocument();
      });
    });
  });

  describe('Hold Action', () => {
    it('should hold payout when Hold button is clicked', async () => {
      const user = userEvent.setup();
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /hold/i })).toBeInTheDocument();
      });
      
      await user.click(screen.getByRole('button', { name: /hold/i }));
      
      await waitFor(() => {
        expect(screen.getByText('Payout placed on hold')).toBeInTheDocument();
      });
    });
  });

  describe('Reject Action', () => {
    it('should show reject form when Reject button is clicked', async () => {
      const user = userEvent.setup();
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
      });
      
      await user.click(screen.getByRole('button', { name: /reject/i }));
      
      await waitFor(() => {
        expect(screen.getByText('Reason for rejection')).toBeInTheDocument();
        expect(screen.getByPlaceholderText(/enter the reason/i)).toBeInTheDocument();
      });
    });

    it('should disable confirm button when reason is empty', async () => {
      const user = userEvent.setup();
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
      });
      
      // Open reject form
      await user.click(screen.getByRole('button', { name: /reject/i }));
      
      // Confirm button should be disabled when reason is empty
      await waitFor(() => {
        const confirmButton = screen.getByRole('button', { name: /confirm rejection/i });
        expect(confirmButton).toBeDisabled();
      });
    });

    it('should reject payout when reason is provided', async () => {
      const user = userEvent.setup();
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
      });
      
      // Open reject form
      await user.click(screen.getByRole('button', { name: /reject/i }));
      
      // Enter reason
      await waitFor(() => {
        expect(screen.getByPlaceholderText(/enter the reason/i)).toBeInTheDocument();
      });
      
      await user.type(
        screen.getByPlaceholderText(/enter the reason/i),
        'Failed identity verification'
      );
      
      // Confirm rejection
      await user.click(screen.getByRole('button', { name: /confirm rejection/i }));
      
      await waitFor(() => {
        expect(screen.getByText('Payout rejected')).toBeInTheDocument();
      });
    });

    it('should close reject form when Cancel is clicked', async () => {
      const user = userEvent.setup();
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /reject/i })).toBeInTheDocument();
      });
      
      // Open reject form
      await user.click(screen.getByRole('button', { name: /reject/i }));
      
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
      });
      
      // Click cancel
      await user.click(screen.getByRole('button', { name: /cancel/i }));
      
      await waitFor(() => {
        expect(screen.queryByText('Reason for rejection')).not.toBeInTheDocument();
      });
    });
  });

  describe('Close Behavior', () => {
    it('should call onClose when backdrop is clicked', async () => {
      const user = userEvent.setup();
      const { container } = render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      await waitFor(() => {
        expect(screen.getByText('Test Creator')).toBeInTheDocument();
      });
      
      // Click the backdrop (the dark overlay) - first motion.div with onClick={onClose}
      const backdrop = container.querySelector('[class*="bg-black"]');
      if (backdrop) {
        await user.click(backdrop);
        expect(mockOnClose).toHaveBeenCalled();
      }
    });
  });

  describe('Loading State', () => {
    it('should show loading skeleton while fetching data', () => {
      render(<PayoutDetailDrawer payoutId="payout-test-1" onClose={mockOnClose} />);
      
      // Initially should show loading state (skeleton elements)
      const skeletons = document.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBeGreaterThan(0);
    });
  });
});

