import DOMPurify from 'dompurify'

/**
 * Sanitize user input to prevent XSS attacks
 */
export function sanitizeInput(input: string): string {
  // Configure DOMPurify for safe HTML
  const clean = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: ['p', 'strong', 'em', 'u', 'br', 'span'],
    ALLOWED_ATTR: ['class'],
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['onclick', 'onload', 'onerror', 'onmouseover']
  })
  
  return clean
}

/**
 * Validate image URLs to prevent malicious content
 */
export function validateImageUrl(url: string): boolean {
  try {
    const parsedUrl = new URL(url)
    
    // Only allow HTTPS URLs
    if (parsedUrl.protocol !== 'https:') {
      return false
    }
    
    // Check for allowed domains (you can extend this list)
    const allowedDomains = [
      'images.unsplash.com',
      'res.cloudinary.com',
      'imagekit.io',
      'cdn.promptheus.com', // Your CDN
      'oaidalleapiprodscus.blob.core.windows.net', // DALL-E
      'replicate.delivery' // Replicate
    ]
    
    const isAllowedDomain = allowedDomains.some(domain => 
      parsedUrl.hostname === domain || parsedUrl.hostname.endsWith(`.${domain}`)
    )
    
    if (!isAllowedDomain) {
      // For development, also allow localhost
      if (process.env.NODE_ENV === 'development' && parsedUrl.hostname === 'localhost') {
        return true
      }
      return false
    }
    
    // Check file extension for images
    const validExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg']
    const hasValidExtension = validExtensions.some(ext => 
      parsedUrl.pathname.toLowerCase().endsWith(ext)
    )
    
    return hasValidExtension
  } catch {
    return false
  }
}

/**
 * Escape HTML special characters
 */
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;'
  }
  
  return text.replace(/[&<>"']/g, (m) => map[m])
}

/**
 * Validate and sanitize file uploads
 */
export function validateFileUpload(file: File): { valid: boolean; error?: string } {
  // Check file size (max 10MB)
  const maxSize = 10 * 1024 * 1024
  if (file.size > maxSize) {
    return { valid: false, error: 'File size exceeds 10MB limit' }
  }
  
  // Check file type
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml'
  ]
  
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: 'Invalid file type. Only images are allowed.' }
  }
  
  // Check filename for malicious patterns
  const maliciousPatterns = [
    /\.exe$/i,
    /\.js$/i,
    /\.php$/i,
    /\.html$/i,
    /\.bat$/i,
    /\.cmd$/i,
    /\.scr$/i
  ]
  
  const hasMaliciousPattern = maliciousPatterns.some(pattern => 
    pattern.test(file.name)
  )
  
  if (hasMaliciousPattern) {
    return { valid: false, error: 'Filename contains potentially dangerous extensions' }
  }
  
  return { valid: true }
}

/**
 * Generate Content Security Policy header
 */
export function generateCSPHeader(): string {
  const directives = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://js.stripe.com https://www.paypal.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "img-src 'self' https: data:",
    "font-src 'self' https://fonts.gstatic.com",
    "connect-src 'self' https:",
    "frame-src https://js.stripe.com https://www.paypal.com",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ]
  
  return directives.join('; ')
}