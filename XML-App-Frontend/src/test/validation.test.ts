import { describe, it, expect } from 'vitest';
import { validateUrl, urlSchema } from '../utils/validation';
import { z } from 'zod';

describe('validation.ts - URL Validation', () => {
  describe('urlSchema', () => {
    it('should accept valid HTTP URLs', () => {
      expect(() => urlSchema.parse('http://example.com')).not.toThrow();
      expect(() => urlSchema.parse('http://www.example.com')).not.toThrow();
      expect(() => urlSchema.parse('http://example.com/path')).not.toThrow();
      expect(() => urlSchema.parse('http://example.com/path?query=value')).not.toThrow();
    });

    it('should accept valid HTTPS URLs', () => {
      expect(() => urlSchema.parse('https://example.com')).not.toThrow();
      expect(() => urlSchema.parse('https://www.example.com')).not.toThrow();
      expect(() => urlSchema.parse('https://subdomain.example.com')).not.toThrow();
      expect(() => urlSchema.parse('https://example.com:8080/path')).not.toThrow();
    });

    it('should accept URLs with query parameters and fragments', () => {
      expect(() => urlSchema.parse('https://example.com?param=value')).not.toThrow();
      expect(() => urlSchema.parse('https://example.com#fragment')).not.toThrow();
      expect(() => urlSchema.parse('https://example.com/path?a=1&b=2#section')).not.toThrow();
    });

    it('should accept URLs with authentication', () => {
      expect(() => urlSchema.parse('https://user:pass@example.com')).not.toThrow();
      expect(() => urlSchema.parse('http://user@example.com')).not.toThrow();
    });

    it('should accept URLs with IP addresses', () => {
      expect(() => urlSchema.parse('http://192.168.1.1')).not.toThrow();
      expect(() => urlSchema.parse('https://127.0.0.1:3000')).not.toThrow();
      expect(() => urlSchema.parse('http://[::1]')).not.toThrow(); // IPv6
    });

    it('should reject empty or null URLs', () => {
      expect(() => urlSchema.parse('')).toThrow();
      expect(() => urlSchema.parse(null)).toThrow();
      expect(() => urlSchema.parse(undefined)).toThrow();
      expect(() => urlSchema.parse('   ')).toThrow();
    });

    it('should reject non-HTTP/HTTPS protocols', () => {
      expect(() => urlSchema.parse('ftp://example.com')).toThrow();
      expect(() => urlSchema.parse('file:///path/to/file')).toThrow();
      expect(() => urlSchema.parse('ws://example.com')).toThrow();
      expect(() => urlSchema.parse('mailto:test@example.com')).toThrow();
      expect(() => urlSchema.parse('javascript:alert(1)')).toThrow();
    });

    it('should reject invalid URL formats', () => {
      expect(() => urlSchema.parse('not-a-url')).toThrow();
      expect(() => urlSchema.parse('example.com')).toThrow(); // Missing protocol
      expect(() => urlSchema.parse('//example.com')).toThrow(); // Protocol-relative
      expect(() => urlSchema.parse('htp://wrong-protocol.com')).toThrow();
    });

    it('should reject URLs with invalid characters', () => {
      expect(() => urlSchema.parse('https://example .com')).toThrow();
      expect(() => urlSchema.parse('https://example<>.com')).toThrow();
    });
  });

  describe('validateUrl function', () => {
    it('should return isValid true for valid HTTP URLs', () => {
      expect(validateUrl('http://example.com')).toEqual({ isValid: true });
      expect(validateUrl('http://www.example.com/path')).toEqual({ isValid: true });
    });

    it('should return isValid true for valid HTTPS URLs', () => {
      expect(validateUrl('https://example.com')).toEqual({ isValid: true });
      expect(validateUrl('https://subdomain.example.com')).toEqual({ isValid: true });
    });

    it('should return isValid false with error message for empty URL', () => {
      const result = validateUrl('');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('URL is required');
    });

    it('should return isValid false with error for whitespace URL', () => {
      const result = validateUrl('   ');
      expect(result.isValid).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('should return isValid false with error for invalid format', () => {
      const result = validateUrl('not-a-url');
      expect(result.isValid).toBe(false);
      expect(result.error).toBe('Invalid URL format');
    });

    it('should return isValid false with error for missing protocol', () => {
      const result = validateUrl('example.com');
      expect(result.isValid).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('should return isValid false for non-HTTP/HTTPS protocols', () => {
      expect(validateUrl('ftp://example.com').isValid).toBe(false);
      expect(validateUrl('file:///path').isValid).toBe(false);
      expect(validateUrl('javascript:void(0)').isValid).toBe(false);
    });

    it('should return isValid false for malformed URLs', () => {
      expect(validateUrl('https://').isValid).toBe(false);
      expect(validateUrl('https://example .com').isValid).toBe(false);
    });

    it('should handle edge cases gracefully', () => {
      expect(validateUrl('https://example.com?').isValid).toBe(true);
      expect(validateUrl('https://example.com#').isValid).toBe(true);
      expect(validateUrl('https://example.com/').isValid).toBe(true);
    });

    it('should return specific error messages from Zod', () => {
      const emptyResult = validateUrl('');
      expect(emptyResult.error).toContain('required');

      const invalidResult = validateUrl('not-a-url');
      expect(invalidResult.error).toContain('Invalid URL');

      const wrongProtocolResult = validateUrl('ftp://example.com');
      expect(wrongProtocolResult.error).toContain('HTTP or HTTPS');
    });

    it('should accept complex valid URLs', () => {
      const complexUrls = [
        'https://example.com:8080/path/to/resource?query=value&other=123#section',
        'http://user:pass@subdomain.example.co.uk:3000/api/v1/users?filter=active',
        'https://192.168.1.1:8080/admin',
        'http://localhost:3000/api/test'
      ];

      complexUrls.forEach(url => {
        expect(validateUrl(url)).toEqual({ isValid: true });
      });
    });

    it('should handle international domain names', () => {
      // IDNs should work with proper encoding
      expect(validateUrl('https://xn--e1afmkfd.xn--p1ai').isValid).toBe(true);
    });
  });

  describe('Error handling and edge cases', () => {
    it('should handle unexpected input types gracefully', () => {
      // @ts-expect-error Testing runtime behavior with wrong type
      const result = validateUrl(123);
      expect(result.isValid).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('should return error object with correct structure', () => {
      const result = validateUrl('invalid');
      expect(result).toHaveProperty('isValid');
      expect(result).toHaveProperty('error');
      expect(typeof result.isValid).toBe('boolean');
      expect(typeof result.error).toBe('string');
    });

    it('should not have error property when valid', () => {
      const result = validateUrl('https://example.com');
      expect(result.isValid).toBe(true);
      expect(result.error).toBeUndefined();
    });
  });

  describe('Performance and stress testing', () => {
    it('should handle very long URLs', () => {
      const longPath = '/path/' + 'a'.repeat(1000);
      const longUrl = 'https://example.com' + longPath;
      const result = validateUrl(longUrl);
      expect(result.isValid).toBe(true);
    });

    it('should validate multiple URLs efficiently', () => {
      const urls = Array.from({ length: 100 }, (_, i) => 
        `https://example${i}.com/path${i}`
      );

      const startTime = performance.now();
      urls.forEach(url => validateUrl(url));
      const endTime = performance.now();

      expect(endTime - startTime).toBeLessThan(100); // Should complete in under 100ms
    });

    it('should handle URLs with many query parameters', () => {
      const params = Array.from({ length: 50 }, (_, i) => `param${i}=value${i}`).join('&');
      const url = `https://example.com/api?${params}`;
      expect(validateUrl(url).isValid).toBe(true);
    });
  });

  describe('Security considerations', () => {
    it('should reject potentially dangerous protocols', () => {
      const dangerousUrls = [
        'javascript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'file:///etc/passwd'
      ];

      dangerousUrls.forEach(url => {
        expect(validateUrl(url).isValid).toBe(false);
      });
    });

    it('should handle URLs with encoded characters safely', () => {
      expect(validateUrl('https://example.com/path%20with%20spaces').isValid).toBe(true);
      expect(validateUrl('https://example.com/%3Cscript%3E').isValid).toBe(true);
    });
  });
});
