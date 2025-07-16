/**
 * Security Middleware for Supabase Edge Functions
 * Implements rate limiting, CORS, and security headers
 */

interface SecurityConfig {
  rateLimit?: {
    maxRequests: number;
    windowMs: number;
  };
  cors?: {
    origin: string | string[];
    methods: string[];
    allowedHeaders: string[];
  };
  requireAuth?: boolean;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// In-memory storage for rate limiting (consider Redis for production scale)
const rateLimitStorage = new Map<string, RateLimitEntry>();

/**
 * Security middleware wrapper for Edge Functions
 */
export function withSecurity(
  handler: (req: Request) => Promise<Response>,
  config: SecurityConfig = {}
) {
  return async (req: Request): Promise<Response> => {
    try {
      // 1. CORS Headers
      const corsHeaders = getCorsHeaders(req, config.cors);
      
      // Handle preflight requests
      if (req.method === 'OPTIONS') {
        return new Response(null, {
          status: 200,
          headers: corsHeaders,
        });
      }

      // 2. Security Headers
      const securityHeaders = getSecurityHeaders();

      // 3. Rate Limiting
      if (config.rateLimit) {
        const rateLimitResult = await checkRateLimit(req, config.rateLimit);
        if (!rateLimitResult.allowed) {
          return new Response(
            JSON.stringify({
              error: 'Rate limit exceeded',
              retryAfter: rateLimitResult.retryAfter,
            }),
            {
              status: 429,
              headers: {
                ...corsHeaders,
                ...securityHeaders,
                'Retry-After': rateLimitResult.retryAfter?.toString() || '60',
                'X-RateLimit-Limit': config.rateLimit.maxRequests.toString(),
                'X-RateLimit-Remaining': '0',
                'X-RateLimit-Reset': rateLimitResult.resetTime.toString(),
                'Content-Type': 'application/json',
              },
            }
          );
        }
      }

      // 4. Authentication Check
      if (config.requireAuth) {
        const authResult = await validateAuth(req);
        if (!authResult.valid) {
          return new Response(
            JSON.stringify({
              error: 'Authentication required',
              message: authResult.message,
            }),
            {
              status: 401,
              headers: {
                ...corsHeaders,
                ...securityHeaders,
                'Content-Type': 'application/json',
              },
            }
          );
        }
      }

      // 5. Input Validation & Sanitization
      const sanitizedRequest = await sanitizeRequest(req);

      // 6. Execute Handler
      const response = await handler(sanitizedRequest);

      // 7. Add security headers to response
      const responseHeaders = new Headers(response.headers);
      Object.entries(securityHeaders).forEach(([key, value]) => {
        responseHeaders.set(key, value);
      });
      Object.entries(corsHeaders).forEach(([key, value]) => {
        responseHeaders.set(key, value);
      });

      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
      });

    } catch (error) {
      console.error('Security middleware error:', error);
      
      return new Response(
        JSON.stringify({
          error: 'Internal server error',
          message: 'An unexpected error occurred',
        }),
        {
          status: 500,
          headers: {
            'Content-Type': 'application/json',
            ...getSecurityHeaders(),
          },
        }
      );
    }
  };
}

/**
 * Rate limiting implementation
 */
async function checkRateLimit(
  req: Request,
  config: { maxRequests: number; windowMs: number }
): Promise<{ allowed: boolean; retryAfter?: number; resetTime: number }> {
  const clientIP = getClientIP(req);
  const key = `ratelimit:${clientIP}`;
  const now = Date.now();

  // Get or create rate limit entry
  const entry = rateLimitStorage.get(key);

  if (!entry || now >= entry.resetTime) {
    // No entry or window expired
    const newEntry: RateLimitEntry = {
      count: 1,
      resetTime: now + config.windowMs,
    };
    rateLimitStorage.set(key, newEntry);
    
    return {
      allowed: true,
      resetTime: newEntry.resetTime,
    };
  }

  // Check if limit exceeded
  if (entry.count >= config.maxRequests) {
    const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
    return {
      allowed: false,
      retryAfter,
      resetTime: entry.resetTime,
    };
  }

  // Increment and allow
  entry.count++;
  rateLimitStorage.set(key, entry);

  return {
    allowed: true,
    resetTime: entry.resetTime,
  };
}

/**
 * CORS headers configuration
 */
function getCorsHeaders(
  req: Request,
  corsConfig?: SecurityConfig['cors']
): Record<string, string> {
  const defaultConfig = {
    origin: ['http://localhost:5173', 'https://promptheos.com', 'https://*.promptheos.com'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-client-info', 'apikey'],
  };

  const config = { ...defaultConfig, ...corsConfig };
  const origin = req.headers.get('origin') || '';

  // Check if origin is allowed
  const allowedOrigin = Array.isArray(config.origin)
    ? config.origin.some(allowed => 
        allowed === '*' || 
        origin === allowed || 
        (allowed.includes('*') && new RegExp(allowed.replace('*', '.*')).test(origin))
      )
    : config.origin === '*' || origin === config.origin;

  return {
    'Access-Control-Allow-Origin': allowedOrigin ? origin : '',
    'Access-Control-Allow-Methods': config.methods.join(', '),
    'Access-Control-Allow-Headers': config.allowedHeaders.join(', '),
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400', // 24 hours
  };
}

/**
 * Security headers for all responses
 */
function getSecurityHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': 
      "default-src 'self'; " +
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://js.stripe.com https://www.paypal.com; " +
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
      "font-src 'self' https://fonts.gstatic.com; " +
      "img-src 'self' data: https: blob:; " +
      "connect-src 'self' https: wss:; " +
      "frame-src https://js.stripe.com https://www.paypal.com;",
  };
}

/**
 * Authentication validation
 */
async function validateAuth(req: Request): Promise<{ valid: boolean; message?: string }> {
  const authHeader = req.headers.get('authorization');
  
  if (!authHeader) {
    return { valid: false, message: 'No authorization header provided' };
  }

  if (!authHeader.startsWith('Bearer ')) {
    return { valid: false, message: 'Invalid authorization header format' };
  }

  const token = authHeader.substring(7);
  
  if (!token) {
    return { valid: false, message: 'No token provided' };
  }

  // Basic token validation (in production, verify JWT signature)
  if (token.length < 20) {
    return { valid: false, message: 'Invalid token format' };
  }

  return { valid: true };
}

/**
 * Request sanitization
 */
async function sanitizeRequest(req: Request): Promise<Request> {
  // For now, return the request as-is
  // In production, implement input sanitization based on content-type
  return req;
}

/**
 * Extract client IP address
 */
function getClientIP(req: Request): string {
  // Try various headers for client IP
  const headers = [
    'x-forwarded-for',
    'x-real-ip',
    'x-client-ip',
    'cf-connecting-ip', // Cloudflare
    'x-forwarded', 
    'forwarded-for',
    'forwarded',
  ];

  for (const header of headers) {
    const value = req.headers.get(header);
    if (value) {
      // Take the first IP if comma-separated
      return value.split(',')[0].trim();
    }
  }

  return 'unknown';
}

/**
 * Predefined security configurations
 */
export const securityPresets = {
  // Business-critical endpoints (payments, orders)
  businessCritical: {
    rateLimit: { maxRequests: 10, windowMs: 60000 }, // 10/min
    requireAuth: true,
    cors: {
      origin: ['https://promptheos.com', 'https://*.promptheos.com'],
      methods: ['POST'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
  },

  // AI generation endpoints
  aiGeneration: {
    rateLimit: { maxRequests: 20, windowMs: 60000 }, // 20/min
    requireAuth: true,
    cors: {
      origin: ['https://promptheos.com', 'https://*.promptheos.com', 'http://localhost:5173'],
      methods: ['POST'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
  },

  // Public endpoints (health checks, static content)
  public: {
    rateLimit: { maxRequests: 100, windowMs: 60000 }, // 100/min
    requireAuth: false,
    cors: {
      origin: '*',
      methods: ['GET', 'HEAD'],
      allowedHeaders: ['Content-Type'],
    },
  },

  // File upload endpoints
  fileUpload: {
    rateLimit: { maxRequests: 50, windowMs: 300000 }, // 50/5min
    requireAuth: true,
    cors: {
      origin: ['https://promptheos.com', 'https://*.promptheos.com', 'http://localhost:5173'],
      methods: ['POST', 'PUT'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
  },
};

/**
 * Cleanup expired rate limit entries (call periodically)
 */
export function cleanupRateLimitStorage(): void {
  const now = Date.now();
  let cleanedCount = 0;

  for (const [key, entry] of rateLimitStorage.entries()) {
    if (now >= entry.resetTime) {
      rateLimitStorage.delete(key);
      cleanedCount++;
    }
  }

  if (cleanedCount > 0) {
    console.log(`Rate limit cleanup: removed ${cleanedCount} expired entries`);
  }
}

// Cleanup every 5 minutes
setInterval(cleanupRateLimitStorage, 300000);