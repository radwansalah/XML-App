import { z } from 'zod';
import type { RSSItem, ValidationRule } from '../types/rss.types';

/**
 * Validation schemas for RSS fields
 */

// URL validation schema
const urlSchema = z.string().url('Must be a valid URL').refine(
  (url) => url.startsWith('http://') || url.startsWith('https://'),
  { message: 'URL must start with http:// or https://' }
);

// Date validation schema
const dateSchema = z.string().refine(
  (date) => {
    if (!date) return true; // Optional field
    const parsed = Date.parse(date);
    return !isNaN(parsed);
  },
  { message: 'Must be a valid date format' }
);

// Title validation schema
const titleSchema = z.string().min(1, 'Title is required').max(500, 'Title is too long (max 500 characters)');

// Description validation schema
const descriptionSchema = z.string().max(5000, 'Description is too long (max 5000 characters)');

// Author validation schema
const authorSchema = z.string().max(200, 'Author name is too long (max 200 characters)');

/**
 * Validation rules for RSS item fields
 */
export const validationRules: Record<keyof Partial<RSSItem>, ValidationRule> = {
  title: {
    field: 'title',
    required: true,
    message: 'Title is required and must be 1-500 characters'
  },
  link: {
    field: 'link',
    required: false,
    pattern: /^https?:\/\/.+/,
    message: 'Link must be a valid HTTP/HTTPS URL'
  },
  description: {
    field: 'description',
    required: false,
    message: 'Description must be less than 5000 characters'
  },
  author: {
    field: 'author',
    required: false,
    message: 'Author name must be less than 200 characters'
  },
  pubDate: {
    field: 'pubDate',
    required: false,
    message: 'Must be a valid date format'
  }
};

/**
 * Validates a single RSS item field
 */
export function validateField(
  field: keyof RSSItem,
  value: string | undefined
): { isValid: boolean; error?: string } {
  try {
    switch (field) {
      case 'title':
        titleSchema.parse(value);
        break;

      case 'link':
        if (value && value.trim()) {
          urlSchema.parse(value);
        }
        break;

      case 'description':
        if (value) {
          descriptionSchema.parse(value);
        }
        break;

      case 'author':
        if (value) {
          authorSchema.parse(value);
        }
        break;

      case 'pubDate':
        if (value && value.trim()) {
          dateSchema.parse(value);
        }
        break;

      default:
        return { isValid: true };
    }

    return { isValid: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        isValid: false,
        error: error.issues[0]?.message || 'Validation error'
      };
    }
    return { isValid: false, error: 'Unknown validation error' };
  }
}

/**
 * Validates an entire RSS item
 */
export function validateItem(item: RSSItem): { isValid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  // Validate title (required)
  const titleValidation = validateField('title', item.title);
  if (!titleValidation.isValid) {
    errors.title = titleValidation.error || 'Invalid title';
  }

  // Validate link (optional but must be valid if present)
  if (item.link) {
    const linkValidation = validateField('link', item.link);
    if (!linkValidation.isValid) {
      errors.link = linkValidation.error || 'Invalid link';
    }
  }

  // Validate description
  if (item.description) {
    const descValidation = validateField('description', item.description);
    if (!descValidation.isValid) {
      errors.description = descValidation.error || 'Invalid description';
    }
  }

  // Validate author
  if (item.author) {
    const authorValidation = validateField('author', item.author);
    if (!authorValidation.isValid) {
      errors.author = authorValidation.error || 'Invalid author';
    }
  }

  // Validate pubDate
  if (item.pubDate) {
    const dateValidation = validateField('pubDate', item.pubDate);
    if (!dateValidation.isValid) {
      errors.pubDate = dateValidation.error || 'Invalid date';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

/**
 * Validates entire RSS feed
 */
export function validateFeed(items: RSSItem[]): {
  isValid: boolean;
  itemErrors: Map<string, Record<string, string>>;
} {
  const itemErrors = new Map<string, Record<string, string>>();

  items.forEach((item) => {
    const validation = validateItem(item);
    if (!validation.isValid) {
      itemErrors.set(item.id, validation.errors);
    }
  });

  return {
    isValid: itemErrors.size === 0,
    itemErrors
  };
}

/**
 * Sanitizes user input to prevent XSS
 */
export function sanitizeInput(value: string): string {
  if (!value) return value;

  // Remove any HTML tags
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .trim();
}

/**
 * Formats date for display
 */
export function formatDate(dateString: string): string {
  if (!dateString) return '';

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  } catch {
    return dateString;
  }
}

/**
 * Checks if two values are different for edit tracking
 */
export function hasChanged(original: string | undefined, current: string | undefined): boolean {
  const orig = (original || '').trim();
  const curr = (current || '').trim();
  return orig !== curr;
}
