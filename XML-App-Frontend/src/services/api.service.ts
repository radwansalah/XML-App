import axios, { AxiosError } from 'axios';
import type { RSSFeed, ApiResponse } from '../types/rss.types';

/**
 * Normalize RSS feed data - convert empty strings to null for link fields
 */
function normalizeFeed(feed: RSSFeed): RSSFeed {
  return {
    ...feed,
    link: feed.link || null,
    items: feed.items.map(item => ({
      ...item,
      link: item.link || null
    }))
  };
}

/**
 * API Client for communicating with the backend
 */
class ApiClient {
  private baseURL: string;
  private axiosInstance;

  constructor() {
    // Use environment variable or default to localhost
    this.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5263';
    
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: 30000, // 30 seconds
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor for logging
    this.axiosInstance.interceptors.request.use(
      (config) => {
        console.log(`[API Request] ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.axiosInstance.interceptors.response.use(
      (response) => {
        console.log(`[API Response] ${response.status} ${response.config.url}`);
        return response;
      },
      (error) => {
        console.error('[API Error]', error);
        return Promise.reject(error);
      }
    );
  }

  /**
   * Parse RSS feed from URL via backend API
   */
  async parseRSSFeed(url: string): Promise<ApiResponse<RSSFeed>> {
    try {
      const response = await this.axiosInstance.get<ApiResponse<RSSFeed>>(
        '/api/XML/parse',
        {
          params: { url },
        }
      );

      // Normalize the feed data if successful
      if (response.data.success && response.data.data) {
        return {
          ...response.data,
          data: normalizeFeed(response.data.data)
        };
      }

      return response.data;
    } catch (error) {
      return this.handleError(error);
    }
  }

  /**
   * Health check endpoint
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.axiosInstance.get('/api/XML/health');
      return response.status === 200;
    } catch {
      return false;
    }
  }

  /**
   * Export RSS feed to XML format
   */
  async exportToXML(feed: RSSFeed, format: 'rss2.0' | 'atom' = 'rss2.0'): Promise<Blob> {
    try {
      const response = await this.axiosInstance.post(
        '/api/XML/export',
        feed,
        {
          params: { format },
          responseType: 'blob',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('[API Error] Export failed:', error);
      throw error;
    }
  }

  /**
   * Handle API errors and convert to ApiResponse format
   */
  private handleError(error: unknown): ApiResponse<RSSFeed> {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError<ApiResponse<RSSFeed>>;

      // Backend returned an error response
      if (axiosError.response?.data) {
        return axiosError.response.data;
      }

      // Network error
      if (axiosError.code === 'ERR_NETWORK' || axiosError.message.includes('Network Error')) {
        return {
          success: false,
          errorMessage: 'Cannot connect to the server. Please ensure the backend is running.',
          errorType: 'network',
        };
      }

      // Timeout error
      if (axiosError.code === 'ECONNABORTED' || axiosError.message.includes('timeout')) {
        return {
          success: false,
          errorMessage: 'Request timeout. The server took too long to respond.',
          errorType: 'network',
        };
      }

      // Other axios errors
      return {
        success: false,
        errorMessage: axiosError.message || 'An error occurred while connecting to the server',
        errorType: 'network',
      };
    }

    // Unknown error
    return {
      success: false,
      errorMessage: error instanceof Error ? error.message : 'An unexpected error occurred',
      errorType: 'unknown',
    };
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
