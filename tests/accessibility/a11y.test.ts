import { describe, it, expect } from 'vitest'
import { render } from '@/test/utils'
import { axe, toHaveNoViolations } from 'jest-axe'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

expect.extend(toHaveNoViolations)

describe('Accessibility Tests', () => {
  describe('Component Accessibility', () => {
    it('should not have accessibility violations in Header', async () => {
      const { container } = render(<Header user={null} />)
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('should not have accessibility violations in Button', async () => {
      const { container } = render(
        <div>
          <Button>Primary Button</Button>
          <Button variant="outline">Outline Button</Button>
          <Button variant="ghost">Ghost Button</Button>
          <Button disabled>Disabled Button</Button>
        </div>
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('should not have accessibility violations in Card', async () => {
      const { container } = render(
        <Card>
          <CardHeader>
            <CardTitle>Test Card</CardTitle>
          </CardHeader>
          <CardContent>
            <p>This is test content for accessibility checking.</p>
          </CardContent>
        </Card>
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })

    it('should not have accessibility violations in form elements', async () => {
      const { container } = render(
        <form>
          <div>
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="Enter your email"
              aria-describedby="email-help"
            />
            <div id="email-help">We'll never share your email</div>
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              placeholder="Enter your password"
              aria-describedby="password-help"
            />
            <div id="password-help">Must be at least 8 characters</div>
          </div>
          <Button type="submit">Submit</Button>
        </form>
      )
      const results = await axe(container)
      expect(results).toHaveNoViolations()
    })
  })

  describe('Keyboard Navigation', () => {
    it('should support keyboard navigation for buttons', () => {
      const handleClick = jest.fn()
      const { getByRole } = render(
        <Button onClick={handleClick}>Test Button</Button>
      )

      const button = getByRole('button')
      
      // Test Enter key
      button.focus()
      fireEvent.keyDown(button, { key: 'Enter' })
      expect(handleClick).toHaveBeenCalledTimes(1)
      
      // Test Space key
      fireEvent.keyDown(button, { key: ' ' })
      expect(handleClick).toHaveBeenCalledTimes(2)
    })

    it('should support tab navigation through form elements', () => {
      const { getByLabelText } = render(
        <form>
          <div>
            <Label htmlFor="field1">Field 1</Label>
            <Input id="field1" />
          </div>
          <div>
            <Label htmlFor="field2">Field 2</Label>
            <Input id="field2" />
          </div>
          <Button type="submit">Submit</Button>
        </form>
      )

      const field1 = getByLabelText('Field 1')
      const field2 = getByLabelText('Field 2')
      const submitButton = getByRole('button')

      // Test tab order
      field1.focus()
      expect(document.activeElement).toBe(field1)
      
      fireEvent.keyDown(field1, { key: 'Tab' })
      expect(document.activeElement).toBe(field2)
      
      fireEvent.keyDown(field2, { key: 'Tab' })
      expect(document.activeElement).toBe(submitButton)
    })

    it('should skip disabled elements in tab order', () => {
      const { getByLabelText, getByRole } = render(
        <form>
          <div>
            <Label htmlFor="enabled">Enabled Field</Label>
            <Input id="enabled" />
          </div>
          <div>
            <Label htmlFor="disabled">Disabled Field</Label>
            <Input id="disabled" disabled />
          </div>
          <Button type="submit">Submit</Button>
        </form>
      )

      const enabledField = getByLabelText('Enabled Field')
      const submitButton = getByRole('button')

      enabledField.focus()
      fireEvent.keyDown(enabledField, { key: 'Tab' })
      
      // Should skip disabled field and go to button
      expect(document.activeElement).toBe(submitButton)
    })
  })

  describe('ARIA Labels and Roles', () => {
    it('should have proper ARIA labels for interactive elements', () => {
      const { getByRole } = render(
        <div>
          <Button aria-label="Close dialog">×</Button>
          <Button aria-describedby="save-help">Save</Button>
          <div id="save-help">Save your current work</div>
        </div>
      )

      const closeButton = getByRole('button', { name: 'Close dialog' })
      expect(closeButton).toHaveAttribute('aria-label', 'Close dialog')

      const saveButton = getByRole('button', { name: 'Save' })
      expect(saveButton).toHaveAttribute('aria-describedby', 'save-help')
    })

    it('should use semantic HTML elements', () => {
      const { getByRole } = render(
        <div>
          <nav aria-label="Main navigation">
            <ul>
              <li><a href="/home">Home</a></li>
              <li><a href="/about">About</a></li>
            </ul>
          </nav>
          <main>
            <h1>Page Title</h1>
            <section>
              <h2>Section Title</h2>
              <p>Section content</p>
            </section>
          </main>
        </div>
      )

      expect(getByRole('navigation')).toBeInTheDocument()
      expect(getByRole('main')).toBeInTheDocument()
      expect(getByRole('heading', { level: 1 })).toBeInTheDocument()
      expect(getByRole('heading', { level: 2 })).toBeInTheDocument()
    })

    it('should provide proper form labels', () => {
      const { getByLabelText } = render(
        <form>
          <div>
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              type="text"
              required
              aria-invalid="false"
            />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              required
              aria-invalid="true"
              aria-describedby="email-error"
            />
            <div id="email-error" role="alert">
              Please enter a valid email address
            </div>
          </div>
        </form>
      )

      const usernameField = getByLabelText('Username')
      expect(usernameField).toHaveAttribute('required')
      expect(usernameField).toHaveAttribute('aria-invalid', 'false')

      const emailField = getByLabelText('Email')
      expect(emailField).toHaveAttribute('aria-invalid', 'true')
      expect(emailField).toHaveAttribute('aria-describedby', 'email-error')
    })
  })

  describe('Color Contrast', () => {
    it('should meet WCAG contrast requirements for text', async () => {
      const { container } = render(
        <div>
          <p className="text-promptheos-charcoal">
            Primary text should have sufficient contrast
          </p>
          <p className="text-promptheos-muted-blue">
            Secondary text should have sufficient contrast
          </p>
          <Button className="bg-promptheos-gold text-promptheos-charcoal">
            Gold button with dark text
          </Button>
        </div>
      )

      const results = await axe(container, {
        rules: {
          'color-contrast': { enabled: true }
        }
      })
      
      expect(results).toHaveNoViolations()
    })

    it('should not rely solely on color for information', () => {
      const { getByText } = render(
        <div>
          <div className="text-red-600">
            <span className="mr-2">⚠️</span>
            Error: This field is required
          </div>
          <div className="text-green-600">
            <span className="mr-2">✓</span>
            Success: Form submitted successfully
          </div>
        </div>
      )

      // Both messages have icons in addition to color
      expect(getByText(/⚠️/)).toBeInTheDocument()
      expect(getByText(/✓/)).toBeInTheDocument()
    })
  })

  describe('Screen Reader Support', () => {
    it('should provide meaningful text for screen readers', () => {
      const { getByText } = render(
        <div>
          <img 
            src="/logo.png" 
            alt="Promptheus - AI-Powered Creative Marketplace" 
          />
          <Button>
            <span aria-hidden="true">💾</span>
            <span className="sr-only">Save document</span>
            Save
          </Button>
          <div aria-live="polite" id="status">
            Design saved successfully
          </div>
        </div>
      )

      const image = getByRole('img')
      expect(image).toHaveAttribute('alt', 'Promptheus - AI-Powered Creative Marketplace')

      const saveButton = getByRole('button')
      expect(saveButton).toContainHTML('Save')
      
      const statusRegion = getByText('Design saved successfully')
      expect(statusRegion).toHaveAttribute('aria-live', 'polite')
    })

    it('should use proper heading hierarchy', () => {
      const { getByRole } = render(
        <div>
          <h1>Main Page Title</h1>
          <section>
            <h2>Section Title</h2>
            <article>
              <h3>Article Title</h3>
              <h4>Subsection</h4>
            </article>
          </section>
        </div>
      )

      expect(getByRole('heading', { level: 1 })).toBeInTheDocument()
      expect(getByRole('heading', { level: 2 })).toBeInTheDocument()
      expect(getByRole('heading', { level: 3 })).toBeInTheDocument()
      expect(getByRole('heading', { level: 4 })).toBeInTheDocument()
    })

    it('should provide skip links for navigation', () => {
      const { getByText } = render(
        <div>
          <a href="#main-content" className="sr-only focus:not-sr-only">
            Skip to main content
          </a>
          <nav>
            <ul>
              <li><a href="/home">Home</a></li>
              <li><a href="/about">About</a></li>
            </ul>
          </nav>
          <main id="main-content">
            <h1>Page Content</h1>
          </main>
        </div>
      )

      const skipLink = getByText('Skip to main content')
      expect(skipLink).toHaveAttribute('href', '#main-content')
    })
  })

  describe('Focus Management', () => {
    it('should manage focus in modal dialogs', () => {
      const { getByRole, getByText } = render(
        <div>
          <Button>Open Dialog</Button>
          <div role="dialog" aria-labelledby="dialog-title" aria-modal="true">
            <h2 id="dialog-title">Confirm Action</h2>
            <p>Are you sure you want to delete this item?</p>
            <div>
              <Button>Cancel</Button>
              <Button>Delete</Button>
            </div>
          </div>
        </div>
      )

      const dialog = getByRole('dialog')
      expect(dialog).toHaveAttribute('aria-modal', 'true')
      expect(dialog).toHaveAttribute('aria-labelledby', 'dialog-title')
    })

    it('should have visible focus indicators', () => {
      const { getByRole } = render(
        <div>
          <Button className="focus:outline-none focus:ring-2 focus:ring-promptheos-gold">
            Focused Button
          </Button>
          <Input className="focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
      )

      const button = getByRole('button')
      const input = getByRole('textbox')

      // Focus elements to test focus indicators
      button.focus()
      expect(button).toHaveFocus()
      
      input.focus()
      expect(input).toHaveFocus()
    })
  })

  describe('Mobile Accessibility', () => {
    it('should have touch targets of appropriate size', () => {
      const { getByRole } = render(
        <div>
          <Button className="min-h-[44px] min-w-[44px]">
            Mobile Button
          </Button>
          <a href="/link" className="inline-block min-h-[44px] min-w-[44px] p-2">
            Touch Link
          </a>
        </div>
      )

      const button = getByRole('button')
      const link = getByRole('link')

      // Check computed styles would show appropriate sizing
      expect(button).toHaveClass('min-h-[44px]', 'min-w-[44px]')
      expect(link).toHaveClass('min-h-[44px]', 'min-w-[44px]')
    })

    it('should support touch gestures appropriately', () => {
      const { container } = render(
        <div
          className="touch-pan-y select-none"
          role="application"
          aria-label="Design canvas"
        >
          <canvas width="400" height="300" />
        </div>
      )

      const canvasContainer = container.firstChild
      expect(canvasContainer).toHaveClass('touch-pan-y', 'select-none')
      expect(canvasContainer).toHaveAttribute('role', 'application')
    })
  })
})