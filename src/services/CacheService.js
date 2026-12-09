import LRU from 'lru-cache';

/**
 * Cache Service for SecureBox
 * Uses LRU-Cache for efficient memory management and performance optimization
 */
class CacheServiceClass {
  constructor() {
    // File metadata cache - stores decrypted metadata temporarily
    this.metadataCache = new LRU({
      max: 100, // Maximum 100 file metadata entries
      ttl: 1000 * 60 * 10, // 10 minutes TTL
      allowStale: false,
      updateAgeOnGet: true
    });

    // Exchange rates cache for currency converter
    this.exchangeRatesCache = new LRU({
      max: 50, // Maximum 50 currency pairs
      ttl: 1000 * 60 * 5, // 5 minutes TTL (rates change frequently)
      allowStale: true, // Allow stale rates if API fails
      updateAgeOnGet: true
    });

    // Decrypted file content cache (small files only)
    this.fileContentCache = new LRU({
      max: 20, // Only cache 20 small files
      maxSize: 1024 * 1024 * 10, // Max 10MB total cache size
      sizeCalculation: (value) => {
        return value.content ? value.content.length : 0;
      },
      ttl: 1000 * 60 * 2, // 2 minutes TTL for security
      allowStale: false
    });

    // Authentication session cache
    this.sessionCache = new LRU({
      max: 1, // Only one active session
      ttl: 1000 * 60 * 5, // 5 minutes session timeout
      allowStale: false
    });

    // Currency converter UI state cache
    this.uiStateCache = new LRU({
      max: 10,
      ttl: 1000 * 60 * 30, // 30 minutes
      allowStale: true
    });
  }

  /**
   * Cache file metadata after decryption
   */
  cacheFileMetadata(fileId, metadata) {
    this.metadataCache.set(fileId, {
      ...metadata,
      cachedAt: Date.now()
    });
  }

  /**
   * Get cached file metadata
   */
  getCachedFileMetadata(fileId) {
    return this.metadataCache.get(fileId);
  }

  /**
   * Cache exchange rates
   */
  cacheExchangeRates(baseCurrency, rates) {
    const cacheKey = `rates_${baseCurrency}`;
    this.exchangeRatesCache.set(cacheKey, {
      rates,
      timestamp: Date.now(),
      baseCurrency
    });
  }

  /**
   * Get cached exchange rates
   */
  getCachedExchangeRates(baseCurrency) {
    const cacheKey = `rates_${baseCurrency}`;
    return this.exchangeRatesCache.get(cacheKey);
  }

  /**
   * Cache small decrypted file content temporarily
   */
  cacheFileContent(fileId, content, metadata) {
    // Only cache small files (< 1MB) for security
    if (content.length < 1024 * 1024) {
      this.fileContentCache.set(fileId, {
        content,
        metadata,
        cachedAt: Date.now()
      });
    }
  }

  /**
   * Get cached file content
   */
  getCachedFileContent(fileId) {
    return this.fileContentCache.get(fileId);
  }

  /**
   * Cache authentication session
   */
  cacheSession(sessionData) {
    this.sessionCache.set('current_session', {
      ...sessionData,
      cachedAt: Date.now()
    });
  }

  /**
   * Get cached session
   */
  getCachedSession() {
    return this.sessionCache.get('current_session');
  }

  /**
   * Cache UI state for currency converter
   */
  cacheUIState(key, state) {
    this.uiStateCache.set(key, {
      ...state,
      cachedAt: Date.now()
    });
  }

  /**
   * Get cached UI state
   */
  getCachedUIState(key) {
    return this.uiStateCache.get(key);
  }

  /**
   * Clear all caches (for security)
   */
  clearAllCaches() {
    this.metadataCache.clear();
    this.exchangeRatesCache.clear();
    this.fileContentCache.clear();
    this.sessionCache.clear();
    this.uiStateCache.clear();
  }

  /**
   * Clear sensitive caches (keep UI caches)
   */
  clearSensitiveCaches() {
    this.metadataCache.clear();
    this.fileContentCache.clear();
    this.sessionCache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      metadata: {
        size: this.metadataCache.size,
        max: this.metadataCache.max
      },
      exchangeRates: {
        size: this.exchangeRatesCache.size,
        max: this.exchangeRatesCache.max
      },
      fileContent: {
        size: this.fileContentCache.size,
        max: this.fileContentCache.max,
        calculatedSize: this.fileContentCache.calculatedSize
      },
      session: {
        size: this.sessionCache.size,
        max: this.sessionCache.max
      },
      uiState: {
        size: this.uiStateCache.size,
        max: this.uiStateCache.max
      }
    };
  }

  /**
   * Preload frequently accessed data
   */
  async preloadCache() {
    try {
      // Preload exchange rates for common currencies
      const commonCurrencies = ['USD', 'EUR', 'GBP', 'JPY'];
      // This would be called by the currency converter service
      
      console.log('Cache preloading initiated');
    } catch (error) {
      console.error('Cache preloading failed:', error);
    }
  }

  /**
   * Setup cache cleanup on app backgrounding
   */
  setupCacheCleanup() {
    // Clear sensitive data when app goes to background
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.clearSensitiveCaches();
        }
      });
    }
  }

  /**
   * Memory pressure handling
   */
  handleMemoryPressure() {
    // Reduce cache sizes under memory pressure
    this.fileContentCache.max = Math.floor(this.fileContentCache.max / 2);
    this.metadataCache.max = Math.floor(this.metadataCache.max / 2);
    
    // Clear least recently used items
    this.fileContentCache.purgeStale();
    this.metadataCache.purgeStale();
  }
}

export const CacheService = new CacheServiceClass();
