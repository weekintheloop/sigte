/**
 * @file Utils.gs
 * @description Utility functions for common operations across the SIG-TE system
 */

const Utils = {
  /**
   * Adds timestamp to response objects
   * @param {Object} response - Response object to add timestamp to
   * @returns {Object} Response with timestamp added
   */
  addTimestamp: function(response) {
    if (typeof response === 'object' && response !== null) {
      response.timestamp = new Date().toISOString();
    }
    return response;
  },

  /**
   * Handles errors consistently across services
   * @param {string} message - Error message
   * @param {string} context - Context where error occurred
   * @returns {Object} Standardized error response
   */
  handleError: function(message, context) {
    const errorResponse = {
      success: false,
      error: message,
      context: context,
      timestamp: new Date().toISOString()
    };

    // Log the error if LoggerService is available
    if (typeof LoggerService !== 'undefined' && LoggerService.logEvent) {
      LoggerService.logEvent('ERROR', context, message);
    }

    return errorResponse;
  },

  /**
   * Formats various error shapes into a readable string.
   * Accepts arrays, strings, objects (with message), or other values.
   * @param {*} errors - Errors to format
   * @returns {string} Human-readable error string
   */
  formatErrors: function(errors) {
    if (errors === undefined || errors === null) {
      return '';
    }

    if (Array.isArray(errors)) {
      return errors.map(err => {
        if (typeof err === 'string') return err;
        if (err && typeof err === 'object') {
          if (err.message) return err.message;
          try { return JSON.stringify(err); } catch (e) { return String(err); }
        }
        return String(err);
      }).join(', ');
    }

    if (typeof errors === 'string') {
      return errors;
    }

    if (typeof errors === 'object') {
      if (errors.message) return errors.message;
      try { return JSON.stringify(errors); } catch (e) { return String(errors); }
    }

    return String(errors);
  },

  /**
   * Creates a success response with consistent format
   * @param {*} data - Data to include in response
   * @param {string} message - Optional success message
   * @returns {Object} Standardized success response
   */
  createSuccessResponse: function(data, message) {
    return this.addTimestamp({
      success: true,
      data: data,
      message: message || 'Operation completed successfully'
    });
  },

  /**
   * Validates required parameters
   * @param {Object} params - Parameters to validate
   * @param {Array} required - Array of required parameter names
   * @returns {Object} Validation result
   */
  validateRequiredParams: function(params, required) {
    const missing = [];
    
    for (const param of required) {
      if (params[param] === undefined || params[param] === null || params[param] === '') {
        missing.push(param);
      }
    }

    return {
      valid: missing.length === 0,
      missing: missing,
      message: missing.length > 0 ? `Missing required parameters: ${missing.join(', ')}` : 'All required parameters present'
    };
  },

  /**
   * Safely gets nested object properties
   * @param {Object} obj - Object to traverse
   * @param {string} path - Dot notation path (e.g., 'user.profile.name')
   * @param {*} defaultValue - Default value if path not found
   * @returns {*} Value at path or default value
   */
  getNestedProperty: function(obj, path, defaultValue) {
    try {
      return path.split('.').reduce((current, key) => current && current[key], obj) || defaultValue;
    } catch (error) {
      return defaultValue;
    }
  },

  /**
   * Formats numbers with appropriate precision
   * @param {number} value - Number to format
   * @param {number} decimals - Number of decimal places
   * @returns {string} Formatted number
   */
  formatNumber: function(value, decimals = 2) {
    if (typeof value !== 'number' || isNaN(value)) {
      return '0';
    }
    return value.toFixed(decimals);
  },

  /**
   * Calculates percentage with proper formatting
   * @param {number} part - Part value
   * @param {number} total - Total value
   * @param {number} decimals - Decimal places
   * @returns {string} Formatted percentage
   */
  calculatePercentage: function(part, total, decimals = 1) {
    if (!total || total === 0) {
      return '0%';
    }
    const percentage = (part / total) * 100;
    return this.formatNumber(percentage, decimals) + '%';
  },

  /**
   * Debounce function to limit execution frequency
   * @param {Function} func - Function to debounce
   * @param {number} wait - Wait time in milliseconds
   * @returns {Function} Debounced function
   */
  debounce: function(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  },

  /**
   * Deep clones an object
   * @param {*} obj - Object to clone
   * @returns {*} Cloned object
   */
  deepClone: function(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    
    if (obj instanceof Date) {
      return new Date(obj.getTime());
    }
    
    if (obj instanceof Array) {
      return obj.map(item => this.deepClone(item));
    }
    
    if (typeof obj === 'object') {
      const cloned = {};
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          cloned[key] = this.deepClone(obj[key]);
        }
      }
      return cloned;
    }
    
    return obj;
  },

  /**
   * Generates a unique ID
   * @param {string} prefix - Optional prefix for the ID
   * @returns {string} Unique ID
   */
  generateId: function(prefix = '') {
    const timestamp = Date.now().toString(36);
    const randomPart = Math.random().toString(36).substr(2, 5);
    return prefix ? `${prefix}_${timestamp}_${randomPart}` : `${timestamp}_${randomPart}`;
  },

  /**
   * Safely parses JSON with error handling
   * @param {string} jsonString - JSON string to parse
   * @param {*} defaultValue - Default value if parsing fails
   * @returns {*} Parsed object or default value
   */
  safeJsonParse: function(jsonString, defaultValue = null) {
    try {
      return JSON.parse(jsonString);
    } catch (error) {
      return defaultValue;
    }
  },

  /**
   * Safely stringifies objects with error handling
   * @param {*} obj - Object to stringify
   * @param {string} defaultValue - Default value if stringification fails
   * @returns {string} JSON string or default value
   */
  safeJsonStringify: function(obj, defaultValue = '{}') {
    try {
      return JSON.stringify(obj);
    } catch (error) {
      return defaultValue;
    }
  },

  /**
   * Checks if a value is empty (null, undefined, empty string, empty array, empty object)
   * @param {*} value - Value to check
   * @returns {boolean} True if empty
   */
  isEmpty: function(value) {
    if (value === null || value === undefined) {
      return true;
    }
    
    if (typeof value === 'string' && value.trim() === '') {
      return true;
    }
    
    if (Array.isArray(value) && value.length === 0) {
      return true;
    }
    
    if (typeof value === 'object' && Object.keys(value).length === 0) {
      return true;
    }
    
    return false;
  },

  /**
   * Retries a function with exponential backoff
   * @param {Function} func - Function to retry
   * @param {number} maxRetries - Maximum number of retries
   * @param {number} baseDelay - Base delay in milliseconds
   * @returns {Promise} Promise that resolves with function result
   */
  retryWithBackoff: async function(func, maxRetries = 3, baseDelay = 1000) {
    let lastError;
    
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await func();
      } catch (error) {
        lastError = error;
        
        if (attempt === maxRetries) {
          break;
        }
        
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError;
  }
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Utils;
}
