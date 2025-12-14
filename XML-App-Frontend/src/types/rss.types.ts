/**
 * RSS Feed Types - Matching backend models
 */

export interface RSSItem {
  id: string;
  title: string;
  link: string | null;
  description: string;
  pubDate: string;
  author?: string;
  category?: string[];
  guid?: string;
  enclosure?: RSSEnclosure;
  content?: string;
  // Editing state
  isEdited?: boolean;
  originalData?: Partial<RSSItem>;
}

export interface RSSEnclosure {
  url: string;
  type: string;
  length?: string;
}

export interface RSSFeed {
  title: string;
  description: string;
  link: string | null;
  language?: string;
  copyright?: string;
  lastBuildDate?: string;
  pubDate?: string;
  items: RSSItem[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  errorMessage?: string;
  errorType?: 'validation' | 'network' | 'parsing' | 'unknown';
}

export interface RSSState {
  isLoading: boolean;
  error: ApiResponse<never> | null;
  feed: RSSFeed | null;
  url: string;
}

export interface EditableCell {
  rowId: string;
  field: keyof RSSItem;
  value: string;
  isValid: boolean;
  validationError?: string;
}

export interface ValidationRule {
  field: keyof RSSItem;
  required?: boolean;
  pattern?: RegExp;
  message: string;
}

export interface ExportOptions {
  format: 'rss2.0' | 'atom';
  includeOnlyEdited?: boolean;
}

