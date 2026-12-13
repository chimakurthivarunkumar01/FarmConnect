/**
 * Image Cache Service
 *
 * Provides client-side image caching using localStorage with TTL support.
 * Handles caching, preloading, and cleanup of image data.
 */

/**
 * Cache entry metadata structure
 */
interface CacheEntry {
  url: string;
  data: string;
  timestamp: number;
}

/**
 * Image caching service
 *
 * Features:
 * - Cache images in localStorage with 1-hour TTL
 * - Preload images in background
 * - Graceful error handling for quota/access issues
 * - Automatic cleanup of expired entries
 */
class ImageCacheService {
  private readonly CACHE_PREFIX = 'IMG_CACHE_';
  private readonly TTL = 3600000; // 1 hour in milliseconds
  private readonly MAX_CACHE_SIZE = 10 * 1024 * 1024; // 10MB approximate limit

  /**
   * Generate cache key from URL
   *
   * @param url - The image URL to cache
   * @returns The cache key with prefix
   */
  private generateCacheKey(url: string): string {
    return `${this.CACHE_PREFIX}${url}`;
  }

  /**
   * Check if cache entry is still valid
   *
   * @param entry - The cache entry to check
   * @returns True if entry is not expired
   */
  private isEntryValid(entry: CacheEntry): boolean {
    const now = Date.now();
    const entryAge = now - entry.timestamp;
    return entryAge < this.TTL;
  }

  /**
   * Get cached image or fetch new one
   *
   * Returns the cached image data if available and valid.
   * Otherwise, fetches the image and caches it for future use.
   *
   * @param url - The image URL to fetch or retrieve from cache
   * @returns Promise containing the data URL or original URL on error
   */
  async getCachedImage(url: string): Promise<string> {
    if (!url) {
      return url;
    }

    try {
      const cacheKey = this.generateCacheKey(url);
      const cachedData = localStorage.getItem(cacheKey);

      if (cachedData) {
        try {
          const entry: CacheEntry = JSON.parse(cachedData);

          if (this.isEntryValid(entry)) {
            return entry.data;
          } else {
            // Remove expired entry
            localStorage.removeItem(cacheKey);
          }
        } catch (parseError) {
          console.warn('Failed to parse cache entry for', url, parseError);
          localStorage.removeItem(cacheKey);
        }
      }

      // Fetch and cache the image
      const imageData = await this.fetchAndCacheImage(url);
      return imageData;
    } catch (error) {
      console.error('Failed to get cached image for', url, error);
      // Return original URL as fallback
      return url;
    }
  }

  /**
   * Fetch image and store in cache
   *
   * @param url - The image URL to fetch
   * @returns Promise containing the data URL
   */
  private async fetchAndCacheImage(url: string): Promise<string> {
    try {
      const response = await fetch(url, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();
      const reader = new FileReader();

      return new Promise<string>((resolve, reject) => {
        reader.onload = () => {
          const dataUrl = reader.result as string;

          // Try to cache the data
          try {
            const cacheKey = this.generateCacheKey(url);
            const cacheEntry: CacheEntry = {
              url,
              data: dataUrl,
              timestamp: Date.now(),
            };

            const serialized = JSON.stringify(cacheEntry);

            // Check approximate size before storing
            if (serialized.length <= this.MAX_CACHE_SIZE) {
              localStorage.setItem(cacheKey, serialized);
            } else {
              console.warn('Image too large to cache:', url);
            }
          } catch (storageError: any) {
            if (storageError.name === 'QuotaExceededError') {
              console.warn('localStorage quota exceeded, clearing old entries');
              this.clearExpiredEntries();

              // Try again after cleanup
              try {
                const cacheKey = this.generateCacheKey(url);
                const cacheEntry: CacheEntry = {
                  url,
                  data: dataUrl,
                  timestamp: Date.now(),
                };
                localStorage.setItem(cacheKey, JSON.stringify(cacheEntry));
              } catch (retryError) {
                console.error('Failed to cache image after cleanup:', retryError);
              }
            } else if (storageError.name === 'SecurityError') {
              console.warn('localStorage access denied (possibly private browsing)');
            } else {
              console.warn('Failed to cache image:', storageError);
            }
          }

          resolve(dataUrl);
        };

        reader.onerror = () => {
          reject(new Error('Failed to read blob'));
        };

        reader.readAsDataURL(blob);
      });
    } catch (error) {
      console.error('Failed to fetch image:', url, error);
      throw error;
    }
  }

  /**
   * Preload image in background
   *
   * Fetches and caches an image without returning the data.
   * Useful for preloading images that will be used soon.
   *
   * @param url - The image URL to preload
   * @returns Promise that resolves when preload is complete
   */
  async preloadImage(url: string): Promise<void> {
    if (!url) {
      return;
    }

    try {
      await this.getCachedImage(url);
    } catch (error) {
      // Silently fail for preload operations
      console.debug('Failed to preload image:', url, error);
    }
  }

  /**
   * Preload multiple images
   *
   * @param urls - Array of image URLs to preload
   * @returns Promise that resolves when all preloads are complete
   */
  async preloadImages(urls: string[]): Promise<void> {
    try {
      await Promise.all(urls.map(url => this.preloadImage(url)));
    } catch (error) {
      console.error('Failed to preload images:', error);
    }
  }

  /**
   * Clear all cached images
   *
   * Removes all entries with the cache prefix from localStorage.
   */
  clearCache(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.CACHE_PREFIX)) {
          try {
            localStorage.removeItem(key);
          } catch (error) {
            console.warn(`Failed to remove cache entry: ${key}`, error);
          }
        }
      });
    } catch (error) {
      console.error('Failed to clear image cache:', error);
    }
  }

  /**
   * Clear expired cache entries
   *
   * Removes entries that have exceeded the TTL.
   */
  private clearExpiredEntries(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.CACHE_PREFIX)) {
          try {
            const data = localStorage.getItem(key);
            if (data) {
              const entry: CacheEntry = JSON.parse(data);
              if (!this.isEntryValid(entry)) {
                localStorage.removeItem(key);
              }
            }
          } catch (error) {
            // Remove invalid entries
            localStorage.removeItem(key);
          }
        }
      });
    } catch (error) {
      console.error('Failed to clear expired entries:', error);
    }
  }

  /**
   * Get cache statistics
   *
   * @returns Object containing cache info (entry count, approximate size)
   */
  getCacheStats(): { entryCount: number; approximateSize: number } {
    try {
      const keys = Object.keys(localStorage);
      const cacheKeys = keys.filter(key => key.startsWith(this.CACHE_PREFIX));

      let totalSize = 0;
      cacheKeys.forEach(key => {
        const data = localStorage.getItem(key);
        if (data) {
          totalSize += data.length;
        }
      });

      return {
        entryCount: cacheKeys.length,
        approximateSize: totalSize,
      };
    } catch (error) {
      console.error('Failed to get cache stats:', error);
      return { entryCount: 0, approximateSize: 0 };
    }
  }

  /**
   * Check if localStorage is available
   *
   * @returns True if localStorage is accessible
   */
  isStorageAvailable(): boolean {
    try {
      const test = '__localStorage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const imageCache = new ImageCacheService();

export default imageCache;
