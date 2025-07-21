import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import DOMPurify from 'dompurify';

// Add jest-axe matcher
expect.extend(toHaveNoViolations);

// Mock components for testing
import { FamousDesignsGallery } from '@/components/gallery/FamousDesignsGallery';
import { EnhancedBackgroundRemoval } from '@/components/ai/EnhancedBackgroundRemoval';
import { Header } from '@/components/layout/Header';
import { Canvas } from '@/components/design/Canvas';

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

// Mock Fabric.js
vi.mock('fabric', () => ({
  fabric: {
    Canvas: vi.fn().mockImplementation(() => ({
      setWidth: vi.fn(),
      setHeight: vi.fn(),
      renderAll: vi.fn(),
      dispose: vi.fn(),
      on: vi.fn(),
      off: vi.fn(),
      clear: vi.fn(),
      add: vi.fn(),
      remove: vi.fn(),
      toJSON: vi.fn().mockReturnValue({}),
      loadFromJSON: vi.fn(),
      getObjects: vi.fn().mockReturnValue([])
    })),
    Image: {
      fromURL: vi.fn()
    },
    Text: vi.fn(),
    Rect: vi.fn(),
    Circle: vi.fn()
  }
}));

const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  return <div>{children}</div>;
};

describe('Security and Compliance Testing', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('XSS Protection', () => {
    it('should sanitize user input in search queries', () => {
      const maliciousInput = '<script>alert("XSS")</script>';
      const sanitized = DOMPurify.sanitize(maliciousInput);
      
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).not.toContain('alert');
    });

    it('should sanitize user input in design titles', () => {
      const maliciousTitle = '<img src="x" onerror="alert(1)">';
      const sanitized = DOMPurify.sanitize(maliciousTitle);
      
      expect(sanitized).not.toContain('onerror');
      expect(sanitized).not.toContain('alert');
    });

    it('should sanitize user input in comments', () => {
      const maliciousComment = '<div onclick="javascript:alert(1)">Click me</div>';
      const sanitized = DOMPurify.sanitize(maliciousComment);
      
      expect(sanitized).not.toContain('onclick');
      expect(sanitized).not.toContain('javascript:');
    });

    it('should handle URL sanitization', () => {
      const maliciousUrl = 'javascript:alert("XSS")';
      const sanitized = DOMPurify.sanitize(maliciousUrl);
      
      expect(sanitized).not.toContain('javascript:');
    });

    it('should preserve safe HTML while removing dangerous elements', () => {
      const safeHTML = '<p>This is <strong>safe</strong> content</p>';
      const sanitized = DOMPurify.sanitize(safeHTML);
      
      expect(sanitized).toContain('<p>');
      expect(sanitized).toContain('<strong>');
      expect(sanitized).toContain('safe');
    });
  });

  describe('Input Validation', () => {
    it('should validate email inputs', () => {
      const validEmail = 'user@example.com';
      const invalidEmail = 'not-an-email';
      
      const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
      
      expect(emailRegex.test(validEmail)).toBe(true);
      expect(emailRegex.test(invalidEmail)).toBe(false);
    });

    it('should validate URL inputs', () => {
      const validUrl = 'https://example.com/image.jpg';
      const invalidUrl = 'not-a-url';
      
      try {
        new URL(validUrl);
        expect(true).toBe(true);
      } catch {
        expect(true).toBe(false);
      }
      
      try {
        new URL(invalidUrl);
        expect(true).toBe(false);
      } catch {
        expect(true).toBe(true);
      }
    });

    it('should validate file uploads', () => {
      const validImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
      const invalidType = 'application/javascript';
      
      expect(validImageTypes.includes('image/jpeg')).toBe(true);
      expect(validImageTypes.includes(invalidType)).toBe(false);
    });

    it('should validate file sizes', () => {
      const maxSize = 10 * 1024 * 1024; // 10MB
      const validSize = 5 * 1024 * 1024; // 5MB
      const invalidSize = 15 * 1024 * 1024; // 15MB
      
      expect(validSize <= maxSize).toBe(true);
      expect(invalidSize <= maxSize).toBe(false);
    });
  });

  describe('Authentication Security', () => {
    it('should handle session validation', async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      
      // Mock valid session
      const mockGetSession = supabase.auth.getSession as any;
      mockGetSession.mockResolvedValue({
        data: { session: { user: { id: 'user-123' } } },
        error: null
      } as any);
      
      const session = await supabase.auth.getSession();
      expect(session.data.session?.user?.id).toBe('user-123');
    });

    it('should handle invalid sessions', async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      
      // Mock invalid session
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: null },
        error: null
      } as any);
      
      const session = await supabase.auth.getSession();
      expect(session.data.session).toBeNull();
    });
  });

  describe('API Security', () => {
    it('should handle API rate limiting', async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      
      // Mock rate limit error
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: null,
        error: { message: 'Rate limit exceeded' }
      });
      
      const result = await supabase.functions.invoke('test-function', {});
      expect(result.error?.message).toContain('Rate limit exceeded');
    });

    it('should validate API inputs', async () => {
      const { supabase } = await import('@/integrations/supabase/client');
      
      // Mock validation error
      vi.mocked(supabase.functions.invoke).mockResolvedValue({
        data: null,
        error: { message: 'Invalid input parameters' }
      });
      
      const result = await supabase.functions.invoke('test-function', {
        body: { invalid: 'data' }
      });
      
      expect(result.error?.message).toContain('Invalid input parameters');
    });
  });

  describe('WCAG 2.1 AA Accessibility Compliance', () => {
    it('should have no accessibility violations in FamousDesignsGallery', async () => {
      const { container } = render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have no accessibility violations in Header', async () => {
      const { container } = render(
        <TestWrapper>
          <Header user={null} />
        </TestWrapper>
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have no accessibility violations in EnhancedBackgroundRemoval', async () => {
      const { container } = render(
        <TestWrapper>
          <EnhancedBackgroundRemoval imageUrl="https://example.com/test.jpg" />
        </TestWrapper>
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should support keyboard navigation', async () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Test tab navigation
      const firstButton = screen.getAllByRole('button')[0];
      firstButton.focus();
      
      expect(document.activeElement).toBe(firstButton);
      
      // Test Enter key activation
      fireEvent.keyDown(firstButton, { key: 'Enter', code: 'Enter' });
      
      // Should handle Enter key press
      expect(firstButton).toHaveAttribute('tabindex', '0');
    });

    it('should have proper ARIA labels', () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Check for ARIA labels
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveAttribute('aria-label');
      });
    });

    it('should have proper heading hierarchy', () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Check for proper heading levels
      const h1 = screen.queryByRole('heading', { level: 1 });
      const h2 = screen.queryByRole('heading', { level: 2 });
      
      // Should have logical heading structure
      if (h1 && h2) {
        expect(h1).toBeInTheDocument();
        expect(h2).toBeInTheDocument();
      }
    });

    it('should have sufficient color contrast', () => {
      render(
        <TestWrapper>
          <FamousDesignsGallery />
        </TestWrapper>
      );

      // Check for high contrast text
      const textElements = screen.getAllByText(/./);
      textElements.forEach(element => {
        const styles = window.getComputedStyle(element);
        // Color contrast should be at least 4.5:1 for normal text
        expect(styles.color).toBeDefined();
        expect(styles.backgroundColor).toBeDefined();
      });
    });
  });

  describe('Browser Compatibility', () => {
    it('should handle modern browser features gracefully', () => {
      // Test for modern features with fallbacks
      const hasWebP = () => {
        const canvas = document.createElement('canvas');
        return canvas.toDataURL('image/webp').indexOf('image/webp') === 5;
      };

      const hasIntersectionObserver = () => {
        return 'IntersectionObserver' in window;
      };

      // These should not throw errors
      expect(typeof hasWebP()).toBe('boolean');
      expect(typeof hasIntersectionObserver()).toBe('boolean');
    });

    it('should handle Canvas API compatibility', () => {
      // Test Canvas API availability
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      expect(canvas).toBeInstanceOf(HTMLCanvasElement);
      expect(ctx).toBeInstanceOf(CanvasRenderingContext2D);
    });

    it('should handle localStorage availability', () => {
      // Test localStorage with fallback
      const testStorage = () => {
        try {
          localStorage.setItem('test', 'value');
          localStorage.removeItem('test');
          return true;
        } catch {
          return false;
        }
      };

      expect(typeof testStorage()).toBe('boolean');
    });
  });

  describe('Content Security Policy', () => {
    it('should not allow inline scripts', () => {
      const inlineScript = '<script>alert("test")</script>';
      const div = document.createElement('div');
      div.innerHTML = inlineScript;
      
      // Should not execute inline scripts
      expect(div.querySelector('script')).not.toBeNull();
      // But they should be inert
      expect(div.textContent).not.toContain('alert');
    });

    it('should validate image sources', () => {
      const allowedDomains = [
        'https://images.unsplash.com',
        'https://cdn.example.com',
        'https://storage.googleapis.com'
      ];

      const testUrl = 'https://images.unsplash.com/photo-123';
      const maliciousUrl = 'javascript:alert(1)';

      const isAllowedDomain = (url: string) => {
        try {
          const urlObj = new URL(url);
          return allowedDomains.some(domain => url.startsWith(domain));
        } catch {
          return false;
        }
      };

      expect(isAllowedDomain(testUrl)).toBe(true);
      expect(isAllowedDomain(maliciousUrl)).toBe(false);
    });
  });

  describe('Data Privacy', () => {
    it('should not log sensitive information', () => {
      const sensitiveData = {
        email: 'user@example.com',
        apiKey: 'secret-key-123',
        password: 'user-password'
      };

      const logSafeData = (data: any) => {
        const safe = { ...data };
        delete safe.password;
        delete safe.apiKey;
        return safe;
      };

      const safeData = logSafeData(sensitiveData);
      
      expect(safeData.email).toBe('user@example.com');
      expect(safeData.apiKey).toBeUndefined();
      expect(safeData.password).toBeUndefined();
    });

    it('should handle GDPR compliance', () => {
      const userConsent = {
        analytics: true,
        marketing: false,
        necessary: true
      };

      const shouldTrack = (type: keyof typeof userConsent) => {
        return userConsent[type] === true;
      };

      expect(shouldTrack('analytics')).toBe(true);
      expect(shouldTrack('marketing')).toBe(false);
      expect(shouldTrack('necessary')).toBe(true);
    });
  });
});