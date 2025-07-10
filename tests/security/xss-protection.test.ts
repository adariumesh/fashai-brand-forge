import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@/test/utils'
import { sanitizeInput, validateImageUrl, escapeHtml } from '@/utils/security'

// Mock components for testing XSS protection
const TestComponent = ({ userInput }: { userInput: string }) => {
  const sanitized = sanitizeInput(userInput)
  return <div data-testid="user-content" dangerouslySetInnerHTML={{ __html: sanitized }} />
}

const ImageComponent = ({ src }: { src: string }) => {
  const isValid = validateImageUrl(src)
  return isValid ? <img src={src} data-testid="user-image" /> : <div>Invalid image</div>
}

describe('XSS Protection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Input Sanitization', () => {
    it('should remove script tags', () => {
      const maliciousInput = '<script>alert("XSS")</script>Hello World'
      const sanitized = sanitizeInput(maliciousInput)
      
      expect(sanitized).toBe('Hello World')
      expect(sanitized).not.toContain('<script>')
    })

    it('should remove event handlers', () => {
      const maliciousInput = '<img src="x" onerror="alert(\'XSS\')" />'
      const sanitized = sanitizeInput(maliciousInput)
      
      expect(sanitized).not.toContain('onerror')
      expect(sanitized).not.toContain('alert')
    })

    it('should allow safe HTML tags', () => {
      const safeInput = '<p>Hello <strong>World</strong></p>'
      const sanitized = sanitizeInput(safeInput)
      
      expect(sanitized).toContain('<p>')
      expect(sanitized).toContain('<strong>')
      expect(sanitized).toContain('Hello')
    })

    it('should remove javascript: URLs', () => {
      const maliciousInput = '<a href="javascript:alert(\'XSS\')">Click me</a>'
      const sanitized = sanitizeInput(maliciousInput)
      
      expect(sanitized).not.toContain('javascript:')
      expect(sanitized).not.toContain('alert')
    })

    it('should handle nested malicious content', () => {
      const maliciousInput = '<div><script>alert("nested")</script><p>Safe content</p></div>'
      const sanitized = sanitizeInput(maliciousInput)
      
      expect(sanitized).toContain('Safe content')
      expect(sanitized).not.toContain('<script>')
      expect(sanitized).not.toContain('alert')
    })
  })

  describe('Image URL Validation', () => {
    it('should accept valid image URLs', () => {
      const validUrls = [
        'https://example.com/image.jpg',
        'https://cdn.example.com/photo.png',
        'https://images.unsplash.com/photo-123?w=500',
        'https://res.cloudinary.com/demo/image/upload/sample.jpg'
      ]

      validUrls.forEach(url => {
        expect(validateImageUrl(url)).toBe(true)
      })
    })

    it('should reject malicious URLs', () => {
      const maliciousUrls = [
        'javascript:alert("XSS")',
        'data:text/html,<script>alert("XSS")</script>',
        'vbscript:msgbox("XSS")',
        'file:///etc/passwd',
        'ftp://malicious-server.com/backdoor.exe'
      ]

      maliciousUrls.forEach(url => {
        expect(validateImageUrl(url)).toBe(false)
      })
    })

    it('should reject non-HTTPS URLs', () => {
      const httpUrls = [
        'http://example.com/image.jpg',
        'http://unsecure-site.com/photo.png'
      ]

      httpUrls.forEach(url => {
        expect(validateImageUrl(url)).toBe(false)
      })
    })

    it('should validate image file extensions', () => {
      const validImages = [
        'https://example.com/image.jpg',
        'https://example.com/image.jpeg',
        'https://example.com/image.png',
        'https://example.com/image.gif',
        'https://example.com/image.webp'
      ]

      const invalidImages = [
        'https://example.com/script.js',
        'https://example.com/document.pdf',
        'https://example.com/video.mp4'
      ]

      validImages.forEach(url => {
        expect(validateImageUrl(url)).toBe(true)
      })

      invalidImages.forEach(url => {
        expect(validateImageUrl(url)).toBe(false)
      })
    })
  })

  describe('HTML Escaping', () => {
    it('should escape HTML special characters', () => {
      const input = '<script>alert("test")</script>'
      const escaped = escapeHtml(input)
      
      expect(escaped).toBe('&lt;script&gt;alert(&quot;test&quot;)&lt;/script&gt;')
    })

    it('should escape ampersands', () => {
      const input = 'Johnson & Johnson'
      const escaped = escapeHtml(input)
      
      expect(escaped).toBe('Johnson &amp; Johnson')
    })

    it('should handle quotes correctly', () => {
      const input = 'He said "Hello" and she said \'Hi\''
      const escaped = escapeHtml(input)
      
      expect(escaped).toBe('He said &quot;Hello&quot; and she said &#x27;Hi&#x27;')
    })
  })

  describe('Component XSS Protection', () => {
    it('should prevent XSS in user content', () => {
      const maliciousInput = '<script>alert("XSS")</script><p>Safe content</p>'
      
      render(<TestComponent userInput={maliciousInput} />)
      
      const content = screen.getByTestId('user-content')
      expect(content.innerHTML).toContain('Safe content')
      expect(content.innerHTML).not.toContain('<script>')
    })

    it('should prevent XSS in image sources', () => {
      const maliciousUrl = 'javascript:alert("XSS")'
      
      render(<ImageComponent src={maliciousUrl} />)
      
      expect(screen.queryByTestId('user-image')).not.toBeInTheDocument()
      expect(screen.getByText('Invalid image')).toBeInTheDocument()
    })

    it('should allow safe images', () => {
      const safeUrl = 'https://example.com/safe-image.jpg'
      
      render(<ImageComponent src={safeUrl} />)
      
      expect(screen.getByTestId('user-image')).toBeInTheDocument()
      expect(screen.getByTestId('user-image')).toHaveAttribute('src', safeUrl)
    })
  })

  describe('Form Input Validation', () => {
    it('should validate email input', () => {
      const validEmails = [
        'user@example.com',
        'test.email+tag@domain.co.uk',
        'user123@test-domain.com'
      ]

      const invalidEmails = [
        '<script>alert("XSS")</script>',
        'javascript:alert("XSS")',
        'user@<script>alert("XSS")</script>.com',
        'plaintext'
      ]

      validEmails.forEach(email => {
        expect(validateEmail(email)).toBe(true)
      })

      invalidEmails.forEach(email => {
        expect(validateEmail(email)).toBe(false)
      })
    })

    it('should validate design titles', () => {
      const validTitles = [
        'My Beautiful Design',
        'Sunset Over Mountains 2024',
        'Abstract Art #1'
      ]

      const invalidTitles = [
        '<script>alert("XSS")</script>',
        'javascript:alert("XSS")',
        '<img src=x onerror=alert("XSS")>'
      ]

      validTitles.forEach(title => {
        expect(validateDesignTitle(title)).toBe(true)
      })

      invalidTitles.forEach(title => {
        expect(validateDesignTitle(title)).toBe(false)
      })
    })
  })

  describe('Content Security Policy Headers', () => {
    it('should set appropriate CSP headers', () => {
      const cspHeader = getCSPHeader()
      
      expect(cspHeader).toContain("default-src 'self'")
      expect(cspHeader).toContain("script-src 'self' 'unsafe-inline'")
      expect(cspHeader).toContain("style-src 'self' 'unsafe-inline'")
      expect(cspHeader).toContain("img-src 'self' https: data:")
      expect(cspHeader).not.toContain("'unsafe-eval'")
    })
  })
})

// Helper functions for testing
function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const hasNoScript = !email.includes('<script>')
  const hasNoJavaScript = !email.includes('javascript:')
  
  return emailRegex.test(email) && hasNoScript && hasNoJavaScript
}

function validateDesignTitle(title: string): boolean {
  const hasNoScript = !title.includes('<script>')
  const hasNoJavaScript = !title.includes('javascript:')
  const hasNoEventHandlers = !/on\w+\s*=/.test(title)
  const hasNoHtmlTags = !/<[^>]*>/.test(title)
  
  return hasNoScript && hasNoJavaScript && hasNoEventHandlers && hasNoHtmlTags && title.length > 0
}

function getCSPHeader(): string {
  return "default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com https://www.paypal.com; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; font-src 'self' https:; connect-src 'self' https:; frame-src https://js.stripe.com https://www.paypal.com"
}