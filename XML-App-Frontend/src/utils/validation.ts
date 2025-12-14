import { z } from 'zod';

/**
 * URL Validation Schema
 */
export const urlSchema = z.string()
  .min(1, 'URL is required')
  .url('Invalid URL format')
  .refine(
    (url) => {
      try {
        const urlObj = new URL(url);
        return ['http:', 'https:'].includes(urlObj.protocol);
      } catch {
        return false;
      }
    },
    'URL must use HTTP or HTTPS protocol'
  );

/**
 * Validates if a URL is valid
 */
export const validateUrl = (url: string): { isValid: boolean; error?: string } => {
  try {
    urlSchema.parse(url);
    return { isValid: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { isValid: false, error: error.issues[0].message };
    }
    return { isValid: false, error: 'Invalid URL' };
  }
};
