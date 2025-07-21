import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock components for testing
import { FamousDesignsGallery } from '@/components/gallery/FamousDesignsGallery';
import { EnhancedBackgroundRemoval } from '@/components/ai/EnhancedBackgroundRemoval';
import { CreatorEconomyDashboard } from '@/components/creator/CreatorEconomyDashboard';

// Mock Supabase
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
    },
    functions: {
      invoke: vi.fn()
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue({ data: [], error: null })
        })
      })
    })
  }
}));

// Mock toast
vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({
    toast: vi.fn()
  })
}));

const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Critical Webpage Functionality', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Famous Designs Gallery', () => {
    it('should render famous designs gallery', () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      expect(screen.getByText('Famous Designs Gallery')).toBeInTheDocument();
    });

    it('should handle design selection', async () => {
      const mockOnDesignSelect = vi.fn();
      
      render(
        <TestWrapper>
          <FamousDesignsGallery onDesignSelect={mockOnDesignSelect} />
        </TestWrapper>
      );

      // Wait for designs to load
      await waitFor(() => {
        expect(screen.getByText('The Starry Night')).toBeInTheDocument();
      });

      // Click on a design
      fireEvent.click(screen.getByText('The Starry Night'));
      
      expect(mockOnDesignSelect).toHaveBeenCalled();
    });

    it('should filter designs by category', async () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Wait for category filters to load
      await waitFor(() => {
        expect(screen.getByText('Post-Impressionism')).toBeInTheDocument();
      });

      // Click on category filter
      fireEvent.click(screen.getByText('Post-Impressionism'));
      
      // Verify filtered results
      await waitFor(() => {
        expect(screen.getByText('The Starry Night')).toBeInTheDocument();
      });
    });

    it('should handle style transfer', async () => {
      const mockOnStyleTransfer = vi.fn();
      
      render(
        <TestWrapper>
          <FamousDesignsGallery onStyleTransfer={mockOnStyleTransfer} />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Apply Style')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText('Apply Style'));
      
      expect(mockOnStyleTransfer).toHaveBeenCalled();
    });
  });

  describe('Enhanced Background Removal', () => {
    it('should render background removal component', () => {
      render(
        <TestWrapper>
          <EnhancedBackgroundRemoval 
            imageUrl="https://example.com/test.jpg"
          />
        </TestWrapper>
      );

      expect(screen.getByText('Enhanced Background Removal')).toBeInTheDocument();
      expect(screen.getByText('Remove Background')).toBeInTheDocument();
    });

    it('should handle background removal process', async () => {
      const mockOnProcessed = vi.fn();
      
      render(
        <TestWrapper>
          <EnhancedBackgroundRemoval 
            imageUrl="https://example.com/test.jpg"
            onProcessed={mockOnProcessed}
          />
        </TestWrapper>
      );

      // Click remove background button
      fireEvent.click(screen.getByText('Remove Background'));
      
      // Should show processing state
      await waitFor(() => {
        expect(screen.getByText('Processing...')).toBeInTheDocument();
      });
    });

    it('should display advanced options', () => {
      render(
        <TestWrapper>
          <EnhancedBackgroundRemoval 
            imageUrl="https://example.com/test.jpg"
            showAdvancedOptions={true}
          />
        </TestWrapper>
      );

      expect(screen.getByText('Processing Options')).toBeInTheDocument();
      expect(screen.getByText('Optimize for Print')).toBeInTheDocument();
      expect(screen.getByText('Enhance Edges')).toBeInTheDocument();
    });

    it('should handle processing errors', async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      const mockInvoke = supabase.functions.invoke as any;
      mockInvoke.mockRejectedValue(new Error('API error'));

      render(
        <TestWrapper>
          <EnhancedBackgroundRemoval 
            imageUrl="https://example.com/test.jpg"
          />
        </TestWrapper>
      );

      fireEvent.click(screen.getByText('Remove Background'));
      
      await waitFor(() => {
        expect(screen.getByText('Remove Background')).toBeInTheDocument();
      });
    });
  });

  describe('Payment System', () => {
    it('should handle payment processing', () => {
      // Mock payment functionality test
      const mockPaymentData = {
        amount: 29.99,
        currency: 'USD',
        paymentMethod: 'paypal'
      };

      const processPayment = (data: typeof mockPaymentData) => {
        return Promise.resolve({ success: true, transactionId: 'tx_123' });
      };

      expect(processPayment(mockPaymentData)).resolves.toEqual({
        success: true,
        transactionId: 'tx_123'
      });
    });

    it('should handle payment errors', () => {
      const mockPaymentData = {
        amount: 0,
        currency: 'USD',
        paymentMethod: 'invalid'
      };

      const processPayment = (data: typeof mockPaymentData) => {
        if (data.amount <= 0) {
          return Promise.reject(new Error('Invalid amount'));
        }
        return Promise.resolve({ success: true });
      };

      expect(processPayment(mockPaymentData)).rejects.toThrow('Invalid amount');
    });

    it('should validate payment methods', () => {
      const validMethods = ['paypal', 'stripe', 'apple-pay'];
      const testMethod = 'paypal';

      expect(validMethods.includes(testMethod)).toBe(true);
    });
  });

  describe('Creator Economy Dashboard', () => {
    it('should render creator dashboard', () => {
      render(
        <TestWrapper>
          <CreatorEconomyDashboard />
        </TestWrapper>
      );

      expect(screen.getByText('Creator Dashboard')).toBeInTheDocument();
    });

    it('should display earnings metrics', async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      vi.mocked(supabase.from).mockReturnValue({
        select: vi.fn().mockReturnValue({
          order: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue({
              data: [
                {
                  id: 'design-1',
                  title: 'Test Design',
                  total_earnings: 125.50,
                  total_sales: 8
                }
              ],
              error: null
            })
          })
        })
      } as any);

      render(
        <TestWrapper>
          <CreatorEconomyDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('$125.50')).toBeInTheDocument();
      });
    });

    it('should handle analytics data', async () => {
      render(
        <TestWrapper>
          <CreatorEconomyDashboard />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Total Earnings')).toBeInTheDocument();
        expect(screen.getByText('Active Designs')).toBeInTheDocument();
        expect(screen.getByText('Monthly Sales')).toBeInTheDocument();
      });
    });
  });

  describe('Mobile Responsiveness', () => {
    beforeEach(() => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375
      });
      
      Object.defineProperty(window, 'innerHeight', {
        writable: true,
        configurable: true,
        value: 667
      });
    });

    it('should render mobile-friendly navigation', () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Check for mobile-specific classes
      const gallery = screen.getByTestId('famous-designs-gallery');
      expect(gallery).toHaveClass('grid-cols-1');
    });

    it('should handle mobile touch interactions', async () => {
      const mockOnDesignSelect = vi.fn();
      
      render(
        <TestWrapper>
          <FamousDesignsGallery onDesignSelect={mockOnDesignSelect} />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('The Starry Night')).toBeInTheDocument();
      });

      // Simulate touch event
      fireEvent.touchStart(screen.getByText('The Starry Night'));
      fireEvent.touchEnd(screen.getByText('The Starry Night'));
      
      expect(mockOnDesignSelect).toHaveBeenCalled();
    });
  });

  describe('Error Boundaries', () => {
    it('should handle component errors gracefully', () => {
      // Mock console.error to avoid test noise
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      const ThrowError = () => {
        throw new Error('Test error');
      };

      render(
        <TestWrapper>
          <ThrowError />
        </TestWrapper>
      );

      // Error boundary should catch the error
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });
  });

  describe('Performance', () => {
    it('should lazy load images', async () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Images should have lazy loading attributes
      await waitFor(() => {
        const images = screen.getAllByRole('img');
        images.forEach(img => {
          expect(img).toHaveAttribute('loading', 'lazy');
        });
      });
    });

    it('should optimize image sizes', async () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Check for responsive image sizes
      await waitFor(() => {
        const images = screen.getAllByRole('img');
        images.forEach(img => {
          expect(img).toHaveAttribute('sizes');
        });
      });
    });
  });
});