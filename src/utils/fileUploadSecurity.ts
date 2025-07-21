/**
 * File Upload Security Utilities
 * Implements comprehensive security measures for file uploads
 */

// Security constants
export const FILE_UPLOAD_LIMITS = {
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  MAX_IMAGE_SIZE: 5 * 1024 * 1024,  // 5MB for images
  MAX_FILES_PER_REQUEST: 5,
  UPLOAD_TIMEOUT: 30000, // 30 seconds
} as const;

export const ALLOWED_FILE_TYPES = {
  images: {
    mimeTypes: [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml'
    ],
    extensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'],
    maxSize: FILE_UPLOAD_LIMITS.MAX_IMAGE_SIZE
  },
  documents: {
    mimeTypes: [
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ],
    extensions: ['.pdf', '.txt', '.doc', '.docx'],
    maxSize: FILE_UPLOAD_LIMITS.MAX_FILE_SIZE
  }
} as const;

// Security validation errors
export class FileUploadError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'FileUploadError';
  }
}

export interface FileValidationResult {
  isValid: boolean;
  error?: FileUploadError;
  sanitizedName?: string;
  warnings?: string[];
}

export interface SecureFileData {
  file: File;
  originalName: string;
  sanitizedName: string;
  size: number;
  type: string;
  hash: string;
  lastModified: number;
}

/**
 * Comprehensive file validation and sanitization
 */
export class FileUploadSecurity {
  
  /**
   * Validate file type and size
   */
  static validateFile(file: File, allowedCategory: keyof typeof ALLOWED_FILE_TYPES): FileValidationResult {
    const category = ALLOWED_FILE_TYPES[allowedCategory];
    const warnings: string[] = [];

    // Check file size
    if (file.size > category.maxSize) {
      return {
        isValid: false,
        error: new FileUploadError(
          `File size exceeds limit of ${category.maxSize / (1024 * 1024)}MB`,
          'FILE_TOO_LARGE',
          { size: file.size, limit: category.maxSize }
        )
      };
    }

    // Check if file is empty
    if (file.size === 0) {
      return {
        isValid: false,
        error: new FileUploadError('File is empty', 'FILE_EMPTY')
      };
    }

    // Validate MIME type
    if (!category.mimeTypes.includes(file.type)) {
      return {
        isValid: false,
        error: new FileUploadError(
          `Invalid file type. Allowed types: ${category.mimeTypes.join(', ')}`,
          'INVALID_FILE_TYPE',
          { type: file.type, allowed: category.mimeTypes }
        )
      };
    }

    // Validate file extension
    const extension = this.getFileExtension(file.name);
    if (!category.extensions.includes(extension)) {
      return {
        isValid: false,
        error: new FileUploadError(
          `Invalid file extension. Allowed extensions: ${category.extensions.join(', ')}`,
          'INVALID_FILE_EXTENSION',
          { extension, allowed: category.extensions }
        )
      };
    }

    // Sanitize filename
    const sanitizedName = this.sanitizeFilename(file.name);
    
    // Check for suspicious filenames
    if (this.isSuspiciousFilename(file.name)) {
      warnings.push('Filename contains potentially dangerous characters');
    }

    return {
      isValid: true,
      sanitizedName,
      warnings
    };
  }

  /**
   * Validate multiple files
   */
  static validateFiles(files: File[], allowedCategory: keyof typeof ALLOWED_FILE_TYPES): FileValidationResult[] {
    // Check file count limit
    if (files.length > FILE_UPLOAD_LIMITS.MAX_FILES_PER_REQUEST) {
      return [{
        isValid: false,
        error: new FileUploadError(
          `Too many files. Maximum ${FILE_UPLOAD_LIMITS.MAX_FILES_PER_REQUEST} files allowed`,
          'TOO_MANY_FILES',
          { count: files.length, limit: FILE_UPLOAD_LIMITS.MAX_FILES_PER_REQUEST }
        )
      }];
    }

    return files.map(file => this.validateFile(file, allowedCategory));
  }

  /**
   * Sanitize filename to prevent directory traversal and other attacks
   */
  static sanitizeFilename(filename: string): string {
    // Remove directory traversal patterns
    let sanitized = filename.replace(/[\/\\]/g, '');
    
    // Remove null bytes and control characters
    sanitized = sanitized.replace(/[\x00-\x1f\x7f-\x9f]/g, '');
    
    // Remove potentially dangerous characters
    sanitized = sanitized.replace(/[<>:"|?*]/g, '');
    
    // Limit filename length
    if (sanitized.length > 255) {
      const extension = this.getFileExtension(sanitized);
      const nameWithoutExt = sanitized.substring(0, sanitized.lastIndexOf('.'));
      sanitized = nameWithoutExt.substring(0, 255 - extension.length) + extension;
    }

    // Ensure filename is not empty after sanitization
    if (!sanitized || sanitized.trim() === '') {
      sanitized = `file_${Date.now()}.bin`;
    }

    return sanitized;
  }

  /**
   * Check if filename is suspicious
   */
  static isSuspiciousFilename(filename: string): boolean {
    const suspiciousPatterns = [
      /\.(php|jsp|asp|aspx|exe|bat|cmd|scr|vbs|js|jar|com|pif|sh|pl|py|rb)$/i,
      /\.(htaccess|htpasswd|config|ini|env)$/i,
      /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i,
      /\.\./,
      /^\.+$/,
      /\x00/,
      /[<>:"|?*]/
    ];

    return suspiciousPatterns.some(pattern => pattern.test(filename));
  }

  /**
   * Get file extension
   */
  static getFileExtension(filename: string): string {
    const lastDotIndex = filename.lastIndexOf('.');
    return lastDotIndex === -1 ? '' : filename.substring(lastDotIndex).toLowerCase();
  }

  /**
   * Generate secure filename with timestamp and hash
   */
  static generateSecureFilename(originalName: string, userId?: string): string {
    const extension = this.getFileExtension(originalName);
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const userPrefix = userId ? `${userId}_` : '';
    
    return `${userPrefix}${timestamp}_${random}${extension}`;
  }

  /**
   * Validate file content (basic magic number check)
   */
  static async validateFileContent(file: File): Promise<boolean> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const arrayBuffer = e.target?.result as ArrayBuffer;
        const uint8Array = new Uint8Array(arrayBuffer.slice(0, 16));
        const hex = Array.from(uint8Array).map(b => b.toString(16).padStart(2, '0')).join('');
        
        // Check magic numbers for common file types
        const magicNumbers = {
          'ffd8ff': 'image/jpeg',
          '89504e47': 'image/png',
          '47494638': 'image/gif',
          '52494646': 'image/webp',
          '3c3f786d': 'image/svg+xml',
          '25504446': 'application/pdf'
        };

        const detected = Object.keys(magicNumbers).find(magic => 
          hex.startsWith(magic)
        );

        resolve(detected ? magicNumbers[detected as keyof typeof magicNumbers] === file.type : false);
      };
      reader.onerror = () => resolve(false);
      reader.readAsArrayBuffer(file.slice(0, 16));
    });
  }

  /**
   * Calculate file hash for duplicate detection
   */
  static async calculateFileHash(file: File): Promise<string> {
    const buffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Create secure file data object
   */
  static async createSecureFileData(file: File): Promise<SecureFileData> {
    const hash = await this.calculateFileHash(file);
    const sanitizedName = this.sanitizeFilename(file.name);

    return {
      file,
      originalName: file.name,
      sanitizedName,
      size: file.size,
      type: file.type,
      hash,
      lastModified: file.lastModified
    };
  }

  /**
   * Scan for malicious content patterns
   */
  static async scanForMaliciousContent(file: File): Promise<{ isSafe: boolean; threats: string[] }> {
    const threats: string[] = [];
    
    try {
      // For text-based files, scan content
      if (file.type.startsWith('text/') || file.type.includes('svg')) {
        const content = await file.text();
        
        // Check for script injection
        if (/<script[^>]*>[\s\S]*?<\/script>/i.test(content)) {
          threats.push('Script injection detected');
        }
        
        // Check for PHP code
        if (/<\?php/i.test(content)) {
          threats.push('PHP code detected');
        }
        
        // Check for suspicious JavaScript
        if (/javascript:|vbscript:|data:text\/html/i.test(content)) {
          threats.push('Suspicious JavaScript detected');
        }
      }
      
      // Check file size vs content size for compression bombs
      if (file.size < 1000 && file.name.includes('.zip')) {
        threats.push('Potential compression bomb');
      }
      
    } catch (error) {
      console.error('Error scanning file content:', error);
      threats.push('Unable to scan file content');
    }

    return {
      isSafe: threats.length === 0,
      threats
    };
  }

  /**
   * Generate Content Security Policy headers for uploads
   */
  static getSecurityHeaders(): Record<string, string> {
    return {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Content-Security-Policy': 'default-src \'self\'; script-src \'none\'; object-src \'none\';',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains'
    };
  }

  /**
   * Rate limiting for file uploads
   */
  static rateLimitCheck(userId: string, uploadCount: number): { allowed: boolean; resetTime?: number } {
    const RATE_LIMIT = {
      maxUploads: 20,
      timeWindow: 60 * 60 * 1000 // 1 hour
    };

    // In production, this should use Redis or similar persistent storage
    const userUploads = JSON.parse(localStorage.getItem(`uploads_${userId}`) || '[]');
    const now = Date.now();
    const windowStart = now - RATE_LIMIT.timeWindow;
    
    // Filter uploads within the time window
    const recentUploads = userUploads.filter((timestamp: number) => timestamp > windowStart);
    
    if (recentUploads.length >= RATE_LIMIT.maxUploads) {
      return {
        allowed: false,
        resetTime: recentUploads[0] + RATE_LIMIT.timeWindow
      };
    }

    // Add current upload timestamp
    recentUploads.push(now);
    localStorage.setItem(`uploads_${userId}`, JSON.stringify(recentUploads));

    return { allowed: true };
  }
}

/**
 * Secure file upload hook
 */
export const useSecureFileUpload = () => {
  const validateAndUpload = async (
    files: File[],
    allowedCategory: keyof typeof ALLOWED_FILE_TYPES,
    userId?: string
  ): Promise<{ success: boolean; files?: SecureFileData[]; errors?: FileUploadError[] }> => {
    try {
      // Rate limiting check
      if (userId) {
        const rateLimit = FileUploadSecurity.rateLimitCheck(userId, files.length);
        if (!rateLimit.allowed) {
          return {
            success: false,
            errors: [new FileUploadError(
              'Upload rate limit exceeded. Please try again later.',
              'RATE_LIMIT_EXCEEDED',
              { resetTime: rateLimit.resetTime }
            )]
          };
        }
      }

      // Validate files
      const validationResults = FileUploadSecurity.validateFiles(files, allowedCategory);
      const errors = validationResults.filter(r => !r.isValid).map(r => r.error!);
      
      if (errors.length > 0) {
        return { success: false, errors };
      }

      // Create secure file data
      const secureFiles = await Promise.all(
        files.map(file => FileUploadSecurity.createSecureFileData(file))
      );

      // Scan for malicious content
      const scanResults = await Promise.all(
        files.map(file => FileUploadSecurity.scanForMaliciousContent(file))
      );

      const threats = scanResults.filter(r => !r.isSafe);
      if (threats.length > 0) {
        return {
          success: false,
          errors: [new FileUploadError(
            'Malicious content detected',
            'MALICIOUS_CONTENT',
            { threats: threats.flatMap(t => t.threats) }
          )]
        };
      }

      return { success: true, files: secureFiles };
    } catch (error) {
      console.error('File upload security error:', error);
      return {
        success: false,
        errors: [new FileUploadError(
          'Security validation failed',
          'SECURITY_ERROR',
          { originalError: error }
        )]
      };
    }
  };

  return { validateAndUpload };
};

export default FileUploadSecurity;