import { describe, it, expect } from 'vitest';
import {
  validateField,
  validateItem,
  validateFeed,
  sanitizeInput,
  formatDate,
  hasChanged,
  validationRules
} from '../utils/rssValidation';
import type { RSSItem } from '../types/rss.types';

describe('rssValidation.ts - RSS Validation Utilities', () => {
  
  describe('validateField', () => {
    describe('Title validation', () => {
      it('should validate valid titles', () => {
        expect(validateField('title', 'Valid Title').isValid).toBe(true);
        expect(validateField('title', 'A').isValid).toBe(true); // Min length
        expect(validateField('title', 'T'.repeat(500)).isValid).toBe(true); // Max length
      });

      it('should reject empty titles', () => {
        const result = validateField('title', '');
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('required');
      });

      it('should reject undefined titles', () => {
        const result = validateField('title', undefined);
        expect(result.isValid).toBe(false);
        expect(result.error).toBeTruthy();
      });

      it('should reject titles exceeding max length', () => {
        const result = validateField('title', 'T'.repeat(501));
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('too long');
      });

      it('should accept titles with special characters', () => {
        expect(validateField('title', 'Title with "quotes" & ampersands').isValid).toBe(true);
        expect(validateField('title', 'Title with emojis 🚀💡').isValid).toBe(true);
      });
    });

    describe('Link validation', () => {
      it('should validate valid HTTP/HTTPS links', () => {
        expect(validateField('link', 'https://example.com').isValid).toBe(true);
        expect(validateField('link', 'http://www.example.com/path').isValid).toBe(true);
        expect(validateField('link', 'https://subdomain.example.co.uk:8080/path?q=1').isValid).toBe(true);
      });

      it('should allow empty or undefined links (optional field)', () => {
        expect(validateField('link', '').isValid).toBe(true);
        expect(validateField('link', undefined).isValid).toBe(true);
        expect(validateField('link', '   ').isValid).toBe(true); // Whitespace only
      });

      it('should reject invalid link formats', () => {
        const result = validateField('link', 'not-a-url');
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('URL');
      });

      it('should reject non-HTTP protocols', () => {
        expect(validateField('link', 'ftp://example.com').isValid).toBe(false);
        expect(validateField('link', 'file:///path').isValid).toBe(false);
        expect(validateField('link', 'javascript:alert(1)').isValid).toBe(false);
      });

      it('should reject links without protocol', () => {
        const result = validateField('link', 'example.com');
        expect(result.isValid).toBe(false);
      });
    });

    describe('Description validation', () => {
      it('should validate valid descriptions', () => {
        expect(validateField('description', 'Short description').isValid).toBe(true);
        expect(validateField('description', 'D'.repeat(5000)).isValid).toBe(true); // Max length
      });

      it('should allow empty descriptions (optional field)', () => {
        expect(validateField('description', '').isValid).toBe(true);
        expect(validateField('description', undefined).isValid).toBe(true);
      });

      it('should reject descriptions exceeding max length', () => {
        const result = validateField('description', 'D'.repeat(5001));
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('too long');
      });

      it('should accept descriptions with HTML and special characters', () => {
        expect(validateField('description', '<p>HTML content</p>').isValid).toBe(true);
        expect(validateField('description', 'Description with © & ™ symbols').isValid).toBe(true);
      });
    });

    describe('Author validation', () => {
      it('should validate valid author names', () => {
        expect(validateField('author', 'John Doe').isValid).toBe(true);
        expect(validateField('author', 'A'.repeat(200)).isValid).toBe(true); // Max length
      });

      it('should allow empty authors (optional field)', () => {
        expect(validateField('author', '').isValid).toBe(true);
        expect(validateField('author', undefined).isValid).toBe(true);
      });

      it('should reject authors exceeding max length', () => {
        const result = validateField('author', 'A'.repeat(201));
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('too long');
      });

      it('should accept author names with special characters', () => {
        expect(validateField('author', "O'Brien").isValid).toBe(true);
        expect(validateField('author', 'José García').isValid).toBe(true);
        expect(validateField('author', '李明').isValid).toBe(true);
      });
    });

    describe('PubDate validation', () => {
      it('should validate valid date formats', () => {
        expect(validateField('pubDate', '2025-12-13T10:00:00Z').isValid).toBe(true);
        expect(validateField('pubDate', '2025-12-13').isValid).toBe(true);
        expect(validateField('pubDate', 'Fri, 13 Dec 2025 10:00:00 GMT').isValid).toBe(true);
      });

      it('should allow empty dates (optional field)', () => {
        expect(validateField('pubDate', '').isValid).toBe(true);
        expect(validateField('pubDate', undefined).isValid).toBe(true);
        expect(validateField('pubDate', '   ').isValid).toBe(true);
      });

      it('should reject invalid date formats', () => {
        const result = validateField('pubDate', 'not-a-date');
        expect(result.isValid).toBe(false);
        expect(result.error).toContain('date');
      });

      it('should reject invalid date values', () => {
        // Note: Date.parse is lenient, so we test clearly invalid formats
        expect(validateField('pubDate', 'not-a-date-at-all').isValid).toBe(false);
        expect(validateField('pubDate', '99/99/9999').isValid).toBe(false);
      });

      it('should accept various valid date formats', () => {
        const validDates = [
          '2025-12-13T10:00:00Z',
          '2025-12-13T10:00:00+00:00',
          '2025-12-13T10:00:00.000Z',
          '2025/12/13',
          'December 13, 2025',
          '13 Dec 2025'
        ];

        validDates.forEach(date => {
          expect(validateField('pubDate', date).isValid).toBe(true);
        });
      });
    });

    describe('Unknown fields', () => {
      it('should return valid for unknown fields', () => {
        // @ts-expect-error Testing unknown field handling
        expect(validateField('unknownField', 'value').isValid).toBe(true);
      });
    });
  });

  describe('validateItem', () => {
    const createValidItem = (): RSSItem => ({
      id: '1',
      title: 'Test Article',
      link: 'https://example.com/article',
      description: 'Test description',
      pubDate: '2025-12-13T10:00:00Z',
      author: 'John Doe'
    });

    it('should validate a complete valid item', () => {
      const item = createValidItem();
      const result = validateItem(item);
      
      expect(result.isValid).toBe(true);
      expect(Object.keys(result.errors)).toHaveLength(0);
    });

    it('should validate an item with only required fields', () => {
      const item: RSSItem = {
        id: '1',
        title: 'Test',
        link: '',
        description: '',
        pubDate: ''
      };
      
      const result = validateItem(item);
      expect(result.isValid).toBe(true);
    });

    it('should reject item with missing title', () => {
      const item = { ...createValidItem(), title: '' };
      const result = validateItem(item);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.title).toBeTruthy();
      expect(result.errors.title).toMatch(/required|title/i);
    });

    it('should reject item with invalid link', () => {
      const item = { ...createValidItem(), link: 'not-a-url' };
      const result = validateItem(item);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.link).toBeTruthy();
    });

    it('should reject item with invalid date', () => {
      const item = { ...createValidItem(), pubDate: 'invalid-date' };
      const result = validateItem(item);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.pubDate).toBeTruthy();
    });

    it('should accumulate multiple validation errors', () => {
      const item: RSSItem = {
        id: '1',
        title: '', // Invalid
        link: 'not-a-url', // Invalid
        description: 'D'.repeat(5001), // Invalid
        pubDate: 'bad-date', // Invalid
        author: 'A'.repeat(201) // Invalid
      };
      
      const result = validateItem(item);
      
      expect(result.isValid).toBe(false);
      expect(Object.keys(result.errors).length).toBeGreaterThan(0);
      expect(result.errors.title).toBeTruthy();
      expect(result.errors.link).toBeTruthy();
      expect(result.errors.description).toBeTruthy();
      expect(result.errors.pubDate).toBeTruthy();
      expect(result.errors.author).toBeTruthy();
    });

    it('should validate item with special characters in all fields', () => {
      const item: RSSItem = {
        id: '1',
        title: 'Title with "quotes" & symbols',
        link: 'https://example.com/path?q=value&x=2',
        description: 'Description with © ® ™',
        pubDate: '2025-12-13T10:00:00Z',
        author: "O'Brien & García"
      };
      
      const result = validateItem(item);
      expect(result.isValid).toBe(true);
    });

    it('should handle items with optional fields omitted', () => {
      const item: RSSItem = {
        id: '1',
        title: 'Minimal Item',
        link: '',
        description: '',
        pubDate: ''
      };
      
      const result = validateItem(item);
      expect(result.isValid).toBe(true);
    });
  });

  describe('validateFeed', () => {
    const createValidItem = (id: string): RSSItem => ({
      id,
      title: `Article ${id}`,
      link: `https://example.com/${id}`,
      description: `Description ${id}`,
      pubDate: '2025-12-13T10:00:00Z',
      author: 'Test Author'
    });

    it('should validate feed with all valid items', () => {
      const items = [
        createValidItem('1'),
        createValidItem('2'),
        createValidItem('3')
      ];
      
      const result = validateFeed(items);
      
      expect(result.isValid).toBe(true);
      expect(result.itemErrors.size).toBe(0);
    });

    it('should handle empty feed', () => {
      const result = validateFeed([]);
      
      expect(result.isValid).toBe(true);
      expect(result.itemErrors.size).toBe(0);
    });

    it('should identify invalid items in feed', () => {
      const items: RSSItem[] = [
        createValidItem('1'),
        { ...createValidItem('2'), title: '' }, // Invalid
        createValidItem('3'),
        { ...createValidItem('4'), link: 'bad-url' } // Invalid
      ];
      
      const result = validateFeed(items);
      
      expect(result.isValid).toBe(false);
      expect(result.itemErrors.size).toBe(2);
      expect(result.itemErrors.has('2')).toBe(true);
      expect(result.itemErrors.has('4')).toBe(true);
    });

    it('should map errors to correct item IDs', () => {
      const items: RSSItem[] = [
        { ...createValidItem('item-1'), title: '' },
        { ...createValidItem('item-2'), link: 'invalid' }
      ];
      
      const result = validateFeed(items);
      
      expect(result.itemErrors.get('item-1')?.title).toBeTruthy();
      expect(result.itemErrors.get('item-2')?.link).toBeTruthy();
    });

    it('should validate large feeds efficiently', () => {
      const items = Array.from({ length: 100 }, (_, i) => createValidItem(`item-${i}`));
      
      const startTime = performance.now();
      const result = validateFeed(items);
      const endTime = performance.now();
      
      expect(result.isValid).toBe(true);
      expect(endTime - startTime).toBeLessThan(200); // Should complete quickly
    });

    it('should handle feed with all invalid items', () => {
      const items: RSSItem[] = [
        { ...createValidItem('1'), title: '' },
        { ...createValidItem('2'), title: '' },
        { ...createValidItem('3'), title: '' }
      ];
      
      const result = validateFeed(items);
      
      expect(result.isValid).toBe(false);
      expect(result.itemErrors.size).toBe(3);
    });
  });

  describe('sanitizeInput', () => {
    it('should remove script tags', () => {
      const input = 'Hello <script>alert("XSS")</script> World';
      const result = sanitizeInput(input);
      
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('alert');
      expect(result).toContain('Hello');
      expect(result).toContain('World');
    });

    it('should remove iframe tags', () => {
      const input = '<iframe src="malicious.com"></iframe>';
      const result = sanitizeInput(input);
      
      expect(result).not.toContain('<iframe>');
      expect(result).not.toContain('malicious');
    });

    it('should remove event handlers', () => {
      const input = '<div onclick="alert(1)">Click me</div>';
      const result = sanitizeInput(input);
      
      expect(result).not.toContain('onclick');
      expect(result).not.toContain('alert');
    });

    it('should handle multiple dangerous patterns', () => {
      const input = '<script>bad()</script><iframe></iframe><div onload="evil()"></div>';
      const result = sanitizeInput(input);
      
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('<iframe>');
      expect(result).not.toContain('onload');
    });

    it('should trim whitespace', () => {
      const input = '   text with spaces   ';
      const result = sanitizeInput(input);
      
      expect(result).toBe('text with spaces');
    });

    it('should handle empty input', () => {
      expect(sanitizeInput('')).toBe('');
      expect(sanitizeInput('   ')).toBe('');
    });

    it('should preserve safe content', () => {
      const input = 'This is <b>bold</b> and <i>italic</i> text';
      const result = sanitizeInput(input);
      
      expect(result).toContain('<b>');
      expect(result).toContain('<i>');
      expect(result).toContain('bold');
      expect(result).toContain('italic');
    });

    it('should handle various event handler patterns', () => {
      const inputs = [
        'onmouseover="evil()"',
        'ONMOUSEOVER="evil()"',
        'onload = "evil()"',
        'onclick=\'evil()\'',
        'onerror="evil()"'
      ];

      inputs.forEach(input => {
        const result = sanitizeInput(`<div ${input}>text</div>`);
        expect(result).not.toContain('evil');
      });
    });

    it('should handle nested script tags', () => {
      const input = '<script><script>alert(1)</script></script>';
      const result = sanitizeInput(input);
      
      expect(result).not.toContain('alert');
      expect(result.length).toBeLessThan(input.length);
    });

    it('should return original value for null/undefined', () => {
      // @ts-expect-error Testing runtime behavior
      expect(sanitizeInput(null)).toBe(null);
      // @ts-expect-error Testing runtime behavior
      expect(sanitizeInput(undefined)).toBe(undefined);
    });
  });

  describe('formatDate', () => {
    it('should format ISO date strings', () => {
      const date = '2025-12-13T10:00:00Z';
      const result = formatDate(date);
      
      expect(result).toBeTruthy();
      expect(result).toContain('Dec');
      expect(result).toContain('13');
      expect(result).toContain('2025');
    });

    it('should format various date formats', () => {
      const dates = [
        '2025-12-13',
        'December 13, 2025',
        '12/13/2025',
        'Fri, 13 Dec 2025 10:00:00 GMT'
      ];

      dates.forEach(date => {
        const result = formatDate(date);
        expect(result).toBeTruthy();
        expect(result.length).toBeGreaterThan(0);
      });
    });

    it('should return original string for invalid dates', () => {
      const invalidDate = 'not-a-date';
      const result = formatDate(invalidDate);
      
      expect(result).toBe(invalidDate);
    });

    it('should return empty string for empty input', () => {
      expect(formatDate('')).toBe('');
    });

    it('should handle edge case dates', () => {
      expect(formatDate('2025-01-01T00:00:00Z')).toBeTruthy();
      expect(formatDate('2025-12-31T23:59:59Z')).toBeTruthy();
    });

    it('should include time in formatted output', () => {
      const date = '2025-12-13T14:30:00Z';
      const result = formatDate(date);
      
      expect(result).toMatch(/\d{1,2}:\d{2}/); // Should contain time like "14:30"
    });

    it('should handle timestamps', () => {
      const timestamp = Date.now();
      const result = formatDate(timestamp.toString());
      
      expect(result).toBeTruthy();
      // Timestamps are treated as invalid dates when passed as strings
      expect(result.length).toBeGreaterThan(0);
    });
  });

  describe('hasChanged', () => {
    it('should return true when values differ', () => {
      expect(hasChanged('original', 'modified')).toBe(true);
      expect(hasChanged('abc', 'xyz')).toBe(true);
      expect(hasChanged('', 'new')).toBe(true);
      expect(hasChanged('old', '')).toBe(true);
    });

    it('should return false when values are identical', () => {
      expect(hasChanged('same', 'same')).toBe(false);
      expect(hasChanged('', '')).toBe(false);
      expect(hasChanged('test', 'test')).toBe(false);
    });

    it('should handle undefined values', () => {
      expect(hasChanged(undefined, 'new')).toBe(true);
      expect(hasChanged('old', undefined)).toBe(true);
      expect(hasChanged(undefined, undefined)).toBe(false);
    });

    it('should trim whitespace before comparison', () => {
      expect(hasChanged('  test  ', 'test')).toBe(false);
      expect(hasChanged('test', '  test  ')).toBe(false);
      expect(hasChanged('  ', '')).toBe(false);
    });

    it('should handle mixed whitespace and undefined', () => {
      expect(hasChanged('   ', undefined)).toBe(false);
      expect(hasChanged(undefined, '   ')).toBe(false);
    });

    it('should be case-sensitive', () => {
      expect(hasChanged('Test', 'test')).toBe(true);
      expect(hasChanged('TEST', 'test')).toBe(true);
    });

    it('should handle special characters', () => {
      expect(hasChanged('test!', 'test!')).toBe(false);
      expect(hasChanged('test!', 'test?')).toBe(true);
      expect(hasChanged('a&b', 'a&b')).toBe(false);
    });
  });

  describe('validationRules', () => {
    it('should have rules for all expected fields', () => {
      expect(validationRules.title).toBeDefined();
      expect(validationRules.link).toBeDefined();
      expect(validationRules.description).toBeDefined();
      expect(validationRules.author).toBeDefined();
      expect(validationRules.pubDate).toBeDefined();
    });

    it('should mark title as required', () => {
      expect(validationRules.title.required).toBe(true);
    });

    it('should mark optional fields as not required', () => {
      expect(validationRules.link.required).toBeFalsy();
      expect(validationRules.description.required).toBeFalsy();
      expect(validationRules.author.required).toBeFalsy();
      expect(validationRules.pubDate.required).toBeFalsy();
    });

    it('should have patterns for link validation', () => {
      expect(validationRules.link.pattern).toBeDefined();
      expect(validationRules.link.pattern).toBeInstanceOf(RegExp);
    });

    it('should have error messages for all rules', () => {
      Object.values(validationRules).forEach(rule => {
        expect(rule.message).toBeDefined();
        expect(typeof rule.message).toBe('string');
        expect(rule.message.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Integration and edge cases', () => {
    it('should handle complex validation scenarios', () => {
      const item: RSSItem = {
        id: 'complex-1',
        title: 'Title with "quotes" & symbols',
        link: 'https://example.com/path?a=1&b=2#section',
        description: '<p>HTML content with © symbols</p>',
        pubDate: '2025-12-13T10:00:00+00:00',
        author: "O'Brien-García (Editor)"
      };

      const result = validateItem(item);
      expect(result.isValid).toBe(true);
    });

    it('should validate and sanitize user input pipeline', () => {
      const userInput = '<script>alert(1)</script>Safe content';
      const sanitized = sanitizeInput(userInput);
      
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).toContain('Safe content');
      
      // Validate the sanitized input
      const validation = validateField('description', sanitized);
      expect(validation.isValid).toBe(true);
    });

    it('should handle validation of date and formatting pipeline', () => {
      const dateString = '2025-12-13T10:00:00Z';
      
      // Validate
      const validation = validateField('pubDate', dateString);
      expect(validation.isValid).toBe(true);
      
      // Format
      const formatted = formatDate(dateString);
      expect(formatted).toBeTruthy();
      expect(formatted).not.toBe(dateString);
    });
  });
});
