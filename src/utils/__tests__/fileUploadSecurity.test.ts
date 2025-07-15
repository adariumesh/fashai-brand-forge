import { FileUploadSecurity, FileUploadError, ALLOWED_FILE_TYPES, FILE_UPLOAD_LIMITS } from '../fileUploadSecurity';

// Mock File constructor for testing
const createMockFile = (name: string, size: number, type: string, content?: string): File => {
  const fileContent = content || 'test content';
  const file = new File([fileContent], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  
  // Mock missing methods for testing environment
  if (!file.arrayBuffer) {
    Object.defineProperty(file, 'arrayBuffer', {
      value: async () => new TextEncoder().encode(fileContent).buffer
    });
  }
  
  if (!file.text) {
    Object.defineProperty(file, 'text', {
      value: async () => fileContent
    });
  }
  
  return file;
};

describe('FileUploadSecurity', () => {
  describe('validateFile', () => {
    test('should accept valid image files', () => {
      const file = createMockFile('test.jpg', 1024 * 1024, 'image/jpeg');
      const result = FileUploadSecurity.validateFile(file, 'images');
      
      expect(result.isValid).toBe(true);
      expect(result.sanitizedName).toBe('test.jpg');
    });

    test('should reject files that are too large', () => {
      const file = createMockFile('large.jpg', 10 * 1024 * 1024, 'image/jpeg');
      const result = FileUploadSecurity.validateFile(file, 'images');
      
      expect(result.isValid).toBe(false);
      expect(result.error?.code).toBe('FILE_TOO_LARGE');
    });

    test('should reject empty files', () => {
      const file = createMockFile('empty.jpg', 0, 'image/jpeg');
      const result = FileUploadSecurity.validateFile(file, 'images');
      
      expect(result.isValid).toBe(false);
      expect(result.error?.code).toBe('FILE_EMPTY');
    });

    test('should reject invalid MIME types', () => {
      const file = createMockFile('test.exe', 1024, 'application/octet-stream');
      const result = FileUploadSecurity.validateFile(file, 'images');
      
      expect(result.isValid).toBe(false);
      expect(result.error?.code).toBe('INVALID_FILE_TYPE');
    });

    test('should reject invalid file extensions', () => {
      const file = createMockFile('test.exe', 1024, 'image/jpeg');
      const result = FileUploadSecurity.validateFile(file, 'images');
      
      expect(result.isValid).toBe(false);
      expect(result.error?.code).toBe('INVALID_FILE_EXTENSION');
    });

    test('should validate PDF files in documents category', () => {
      const file = createMockFile('document.pdf', 1024 * 1024, 'application/pdf');
      const result = FileUploadSecurity.validateFile(file, 'documents');
      
      expect(result.isValid).toBe(true);
      expect(result.sanitizedName).toBe('document.pdf');
    });
  });

  describe('validateFiles', () => {
    test('should reject too many files', () => {
      const files = Array.from({ length: 10 }, (_, i) => 
        createMockFile(`test${i}.jpg`, 1024, 'image/jpeg')
      );
      
      const results = FileUploadSecurity.validateFiles(files, 'images');
      
      expect(results).toHaveLength(1);
      expect(results[0].isValid).toBe(false);
      expect(results[0].error?.code).toBe('TOO_MANY_FILES');
    });

    test('should validate each file individually', () => {
      const files = [
        createMockFile('valid.jpg', 1024, 'image/jpeg'),
        createMockFile('invalid.exe', 1024, 'application/octet-stream'),
        createMockFile('large.jpg', 10 * 1024 * 1024, 'image/jpeg')
      ];
      
      const results = FileUploadSecurity.validateFiles(files, 'images');
      
      expect(results).toHaveLength(3);
      expect(results[0].isValid).toBe(true);
      expect(results[1].isValid).toBe(false);
      expect(results[2].isValid).toBe(false);
    });
  });

  describe('sanitizeFilename', () => {
    test('should remove directory traversal patterns', () => {
      const filename = '../../../etc/passwd';
      const sanitized = FileUploadSecurity.sanitizeFilename(filename);
      
      expect(sanitized).not.toContain('../');
      expect(sanitized).not.toContain('\\');
    });

    test('should remove dangerous characters', () => {
      const filename = 'test<script>alert("xss")</script>.jpg';
      const sanitized = FileUploadSecurity.sanitizeFilename(filename);
      
      expect(sanitized).not.toContain('<');
      expect(sanitized).not.toContain('>');
      expect(sanitized).not.toContain('"');
    });

    test('should handle null bytes', () => {
      const filename = 'test\\x00.jpg';
      const sanitized = FileUploadSecurity.sanitizeFilename(filename);
      
      expect(sanitized).not.toContain('\\x00');
    });

    test('should limit filename length', () => {
      const longName = 'a'.repeat(300) + '.jpg';
      const sanitized = FileUploadSecurity.sanitizeFilename(longName);
      
      expect(sanitized.length).toBeLessThanOrEqual(255);
      expect(sanitized.endsWith('.jpg')).toBe(true);
    });

    test('should handle empty filename', () => {
      const sanitized = FileUploadSecurity.sanitizeFilename('');
      
      expect(sanitized).toMatch(/^file_\d+\.bin$/);
    });
  });

  describe('isSuspiciousFilename', () => {
    test('should detect executable files', () => {
      const suspiciousFiles = [
        'malware.exe',
        'script.bat',
        'virus.scr',
        'trojan.com',
        'backdoor.php',
        'shell.jsp'
      ];
      
      suspiciousFiles.forEach(filename => {
        expect(FileUploadSecurity.isSuspiciousFilename(filename)).toBe(true);
      });
    });

    test('should detect config files', () => {
      const configFiles = [
        '.htaccess',
        '.htpasswd',
        'config.ini',
        'settings.env'
      ];
      
      configFiles.forEach(filename => {
        expect(FileUploadSecurity.isSuspiciousFilename(filename)).toBe(true);
      });
    });

    test('should detect Windows reserved names', () => {
      const reservedNames = [
        'con',
        'prn',
        'aux',
        'nul',
        'com1',
        'lpt1'
      ];
      
      reservedNames.forEach(name => {
        expect(FileUploadSecurity.isSuspiciousFilename(name)).toBe(true);
      });
    });

    test('should accept normal filenames', () => {
      const normalFiles = [
        'photo.jpg',
        'document.pdf',
        'image.png',
        'file.txt'
      ];
      
      normalFiles.forEach(filename => {
        expect(FileUploadSecurity.isSuspiciousFilename(filename)).toBe(false);
      });
    });
  });

  describe('getFileExtension', () => {
    test('should extract file extension', () => {
      expect(FileUploadSecurity.getFileExtension('test.jpg')).toBe('.jpg');
      expect(FileUploadSecurity.getFileExtension('document.pdf')).toBe('.pdf');
      expect(FileUploadSecurity.getFileExtension('file.tar.gz')).toBe('.gz');
    });

    test('should handle files without extension', () => {
      expect(FileUploadSecurity.getFileExtension('filename')).toBe('');
    });

    test('should handle dotfiles', () => {
      expect(FileUploadSecurity.getFileExtension('.gitignore')).toBe('.gitignore');
    });
  });

  describe('generateSecureFilename', () => {
    test('should generate secure filename with timestamp', () => {
      const original = 'test.jpg';
      const secure = FileUploadSecurity.generateSecureFilename(original);
      
      expect(secure).toMatch(/^\d+_[a-z0-9]+\.jpg$/);
    });

    test('should include user ID when provided', () => {
      const original = 'test.jpg';
      const userId = 'user123';
      const secure = FileUploadSecurity.generateSecureFilename(original, userId);
      
      expect(secure).toMatch(/^user123_\d+_[a-z0-9]+\.jpg$/);
    });
  });

  describe('validateFileContent', () => {
    test('should validate JPEG magic number', async () => {
      // Create a mock file with JPEG magic number
      const jpegHeader = new Uint8Array([0xFF, 0xD8, 0xFF]);
      const file = new File([jpegHeader], 'test.jpg', { type: 'image/jpeg' });
      
      const isValid = await FileUploadSecurity.validateFileContent(file);
      expect(isValid).toBe(true);
    });

    test('should validate PNG magic number', async () => {
      // Create a mock file with PNG magic number
      const pngHeader = new Uint8Array([0x89, 0x50, 0x4E, 0x47]);
      const file = new File([pngHeader], 'test.png', { type: 'image/png' });
      
      const isValid = await FileUploadSecurity.validateFileContent(file);
      expect(isValid).toBe(true);
    });

    test('should reject file with mismatched content', async () => {
      // Create a file with wrong magic number
      const wrongHeader = new Uint8Array([0x00, 0x00, 0x00, 0x00]);
      const file = new File([wrongHeader], 'test.jpg', { type: 'image/jpeg' });
      
      const isValid = await FileUploadSecurity.validateFileContent(file);
      expect(isValid).toBe(false);
    });
  });

  describe('scanForMaliciousContent', () => {
    test('should detect script injection in SVG', async () => {
      const maliciousSvg = '<svg><script>alert("xss")</script></svg>';
      const file = new File([maliciousSvg], 'test.svg', { type: 'image/svg+xml' });
      
      const result = await FileUploadSecurity.scanForMaliciousContent(file);
      
      expect(result.isSafe).toBe(false);
      expect(result.threats).toContain('Script injection detected');
    });

    test('should detect PHP code in text files', async () => {
      const phpCode = '<?php echo "hello world"; ?>';
      const file = new File([phpCode], 'test.txt', { type: 'text/plain' });
      
      const result = await FileUploadSecurity.scanForMaliciousContent(file);
      
      expect(result.isSafe).toBe(false);
      expect(result.threats).toContain('PHP code detected');
    });

    test('should detect suspicious JavaScript', async () => {
      const jsCode = 'javascript:alert("xss")';
      const file = new File([jsCode], 'test.html', { type: 'text/html' });
      
      const result = await FileUploadSecurity.scanForMaliciousContent(file);
      
      expect(result.isSafe).toBe(false);
      expect(result.threats).toContain('Suspicious JavaScript detected');
    });

    test('should accept safe content', async () => {
      const safeContent = 'This is a safe text document.';
      const file = new File([safeContent], 'test.txt', { type: 'text/plain' });
      
      const result = await FileUploadSecurity.scanForMaliciousContent(file);
      
      expect(result.isSafe).toBe(true);
      expect(result.threats).toHaveLength(0);
    });
  });

  describe('calculateFileHash', () => {
    test('should calculate consistent hash for same content', async () => {
      const content = 'test content';
      const file1 = new File([content], 'test1.txt', { type: 'text/plain' });
      const file2 = new File([content], 'test2.txt', { type: 'text/plain' });
      
      const hash1 = await FileUploadSecurity.calculateFileHash(file1);
      const hash2 = await FileUploadSecurity.calculateFileHash(file2);
      
      expect(hash1).toBe(hash2);
      expect(hash1).toMatch(/^[a-f0-9]{64}$/);
    });

    test('should calculate different hash for different content', async () => {
      const file1 = new File(['content 1'], 'test1.txt', { type: 'text/plain' });
      const file2 = new File(['content 2'], 'test2.txt', { type: 'text/plain' });
      
      const hash1 = await FileUploadSecurity.calculateFileHash(file1);
      const hash2 = await FileUploadSecurity.calculateFileHash(file2);
      
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('rateLimitCheck', () => {
    beforeEach(() => {
      localStorage.clear();
    });

    test('should allow uploads within rate limit', () => {
      const userId = 'user123';
      const result = FileUploadSecurity.rateLimitCheck(userId, 5);
      
      expect(result.allowed).toBe(true);
    });

    test('should block uploads exceeding rate limit', () => {
      const userId = 'user123';
      
      // Simulate 20 uploads in rapid succession
      for (let i = 0; i < 20; i++) {
        FileUploadSecurity.rateLimitCheck(userId, 1);
      }
      
      const result = FileUploadSecurity.rateLimitCheck(userId, 1);
      
      expect(result.allowed).toBe(false);
      expect(result.resetTime).toBeDefined();
    });

    test('should reset rate limit after time window', () => {
      const userId = 'user123';
      
      // Simulate old upload timestamps
      const oldTimestamp = Date.now() - (2 * 60 * 60 * 1000); // 2 hours ago
      const oldUploads = Array.from({ length: 20 }, () => oldTimestamp);
      localStorage.setItem(`uploads_${userId}`, JSON.stringify(oldUploads));
      
      const result = FileUploadSecurity.rateLimitCheck(userId, 1);
      
      expect(result.allowed).toBe(true);
    });
  });

  describe('getSecurityHeaders', () => {
    test('should return proper security headers', () => {
      const headers = FileUploadSecurity.getSecurityHeaders();
      
      expect(headers['X-Content-Type-Options']).toBe('nosniff');
      expect(headers['X-Frame-Options']).toBe('DENY');
      expect(headers['X-XSS-Protection']).toBe('1; mode=block');
      expect(headers['Content-Security-Policy']).toContain('script-src \'none\'');
      expect(headers['Strict-Transport-Security']).toBeDefined();
    });
  });

  describe('Error handling', () => {
    test('should create proper FileUploadError', () => {
      const error = new FileUploadError('Test message', 'TEST_CODE', { detail: 'test' });
      
      expect(error.message).toBe('Test message');
      expect(error.code).toBe('TEST_CODE');
      expect(error.details).toEqual({ detail: 'test' });
      expect(error.name).toBe('FileUploadError');
    });
  });
});

describe('Constants', () => {
  test('should have proper file upload limits', () => {
    expect(FILE_UPLOAD_LIMITS.MAX_FILE_SIZE).toBe(10 * 1024 * 1024);
    expect(FILE_UPLOAD_LIMITS.MAX_IMAGE_SIZE).toBe(5 * 1024 * 1024);
    expect(FILE_UPLOAD_LIMITS.MAX_FILES_PER_REQUEST).toBe(5);
    expect(FILE_UPLOAD_LIMITS.UPLOAD_TIMEOUT).toBe(30000);
  });

  test('should have proper allowed file types', () => {
    expect(ALLOWED_FILE_TYPES.images.mimeTypes).toContain('image/jpeg');
    expect(ALLOWED_FILE_TYPES.images.mimeTypes).toContain('image/png');
    expect(ALLOWED_FILE_TYPES.images.extensions).toContain('.jpg');
    expect(ALLOWED_FILE_TYPES.images.extensions).toContain('.png');
    
    expect(ALLOWED_FILE_TYPES.documents.mimeTypes).toContain('application/pdf');
    expect(ALLOWED_FILE_TYPES.documents.extensions).toContain('.pdf');
  });
});