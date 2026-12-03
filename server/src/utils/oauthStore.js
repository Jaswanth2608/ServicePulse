/**
 * OAuth Authorization Code Store
 *
 * Secure in-memory storage for OAuth authorization codes with:
 * - 60-second expiry for security
 * - PKCE-style verifiers for code binding
 * - Automatic cleanup of expired entries
 * - Replay attack prevention
 *
 * Uses sessionStorage-style storage (in-memory map) since we can't use
 * actual sessionStorage in server-side Node.js. The PKCE verifier is sent
 * from client and validated on callback.
 */

const CODE_EXPIRY_MS = 60 * 1000; // 60 seconds

/**
 * Store entry structure:
 * {
 *   code: string,           // The authorization code from Google
 *   verifier: string,       // PKCE verifier from client
 *   userId: string | null,  // Will be set after user verification
 *   createdAt: number,      // Timestamp for expiry
 *   consumed: boolean       // Replay attack prevention
 * }
 */
const codeStore = new Map();
let cleanupInterval = null;

/**
 * Generate a cryptographically secure random string using Web Crypto API
 */
function generateRandomString(length = 32) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const values = new Uint8Array(length);
  crypto.getRandomValues(values);
  return Array.from(values, (v) => chars[v % chars.length]).join('');
}

/**
 * Store an authorization code with its associated PKCE verifier
 * @param {string} code - The authorization code from Google
 * @param {string} verifier - The PKCE verifier from the client
 * @returns {object} The stored entry
 */
export function storeCode(code, verifier) {
  const entry = {
    code,
    verifier,
    userId: null,
    createdAt: Date.now(),
    consumed: false
  };

  codeStore.set(code, entry);
  return entry;
}

/**
 * Retrieve and mark a code as consumed (atomic operation for replay prevention)
 * @param {string} code - The authorization code
 * @param {string} verifier - The PKCE verifier to validate
 * @returns {object | null} The stored entry if valid, null otherwise
 */
export function consumeCode(code, verifier) {
  const entry = codeStore.get(code);

  if (!entry) {
    return null;
  }

  // Check if already consumed (replay attack prevention)
  if (entry.consumed) {
    codeStore.delete(code);
    return null;
  }

  // Check if expired
  if (Date.now() - entry.createdAt > CODE_EXPIRY_MS) {
    codeStore.delete(code);
    return null;
  }

  // Validate PKCE verifier
  if (entry.verifier !== verifier) {
    return null;
  }

  // Mark as consumed (atomic - prevents replay)
  entry.consumed = true;
  return entry;
}

/**
 * Check if a code exists and validate it (non-consuming check)
 * @param {string} code - The authorization code
 * @returns {boolean}
 */
export function hasCode(code) {
  const entry = codeStore.get(code);
  if (!entry) return false;
  if (entry.consumed) return false;
  if (Date.now() - entry.createdAt > CODE_EXPIRY_MS) {
    codeStore.delete(code);
    return false;
  }
  return true;
}

/**
 * Clean up expired and consumed entries
 */
export function cleanup() {
  const now = Date.now();
  for (const [code, entry] of codeStore.entries()) {
    if (entry.consumed || (now - entry.createdAt > CODE_EXPIRY_MS)) {
      codeStore.delete(code);
    }
  }
}

/**
 * Generate a secure random verifier for PKCE
 * @returns {string}
 */
export function generateVerifier() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => ('0' + byte.toString(16)).slice(-2)).join('');
}

/**
 * Generate Google OAuth state parameter
 * State contains a random nonce for CSRF protection, base64 encoded
 * @returns {string}
 */
export function generateState() {
  const nonce = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...nonce));
}

/**
 * Start automatic cleanup interval (call once on server startup)
 */
export function startCleanupInterval() {
  if (cleanupInterval) return;
  cleanupInterval = setInterval(cleanup, CODE_EXPIRY_MS);
}

/**
 * Stop cleanup interval
 */
export function stopCleanupInterval() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}

/**
 * Get store size (for debugging)
 */
export function getStoreSize() {
  return codeStore.size;
}

// Auto-start cleanup interval when module loads
startCleanupInterval();