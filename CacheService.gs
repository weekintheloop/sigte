/**
 * @file CacheService.gs
 * @description Provides a centralized caching mechanism for the application.
 *              Uses Google Apps Script's CacheService to store and retrieve frequently accessed data,
 *              such as the content of static HTML, CSS, and JavaScript files.
 * @version 1.0.0
 */

const AppCacheService = (function() {
  // Get a script-level cache instance.
    const SCRIPT_CACHE = CacheService.getScriptCache(); // This will now correctly reference the native GAS CacheService
  // Set a default expiration time for cache entries in seconds (e.g., 1 hour).
  const DEFAULT_EXPIRATION = 3600;

  /**
   * Retrieves an item from the cache.
   * @param {string} key The key for the item to retrieve.
   * @returns {string|null} The cached item as a string, or null if not found or on error.
   */
  function get(key) {
    try {
      return SCRIPT_CACHE.get(key);
    } catch (e) {
      Logger.log('Error getting item from cache. Key: ' + key + '. Error: ' + e.message);
      return null;
    }
  }

  /**
   * Puts an item into the cache.
   * @param {string} key The key for the item to store.
   * @param {string} value The value to store.
   * @param {number} [expirationInSeconds=DEFAULT_EXPIRATION] The cache expiration time in seconds.
   */
  function put(key, value, expirationInSeconds) {
    try {
      const expiration = expirationInSeconds || DEFAULT_EXPIRATION;
      SCRIPT_CACHE.put(key, value, expiration);
    } catch (e) {
      Logger.log('Error putting item into cache. Key: ' + key + '. Error: ' + e.message);
    }
  }

  /**
   * Removes an item from the cache.
   * @param {string} key The key for the item to remove.
   */
  function remove(key) {
    try {
      SCRIPT_CACHE.remove(key);
    } catch (e) {
      Logger.log('Error removing item from cache. Key: ' + key + '. Error: ' + e.message);
    }
  }

  /**
   * Public API for the CacheService module.
   */
  return {
    get: get,
    put: put,
    remove: remove
  };
})();

// Alias for backward compatibility if needed, though direct replacement is better.
// var CacheService = AppCacheService;
