/**
 * API Client
 *
 * Centralized Axios instance configured for:
 * - VITE_API_URL support (for proxy or direct URL)
 * - Bearer token interceptor for authenticated requests
 * - Automatic token attachment from localStorage
 * - Token refresh on expiry handling
 */

import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Create Axios instance with base URL
 */
const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  }
});

/**
 * Get JWT token from localStorage
 */
function getToken() {
  return localStorage.getItem('authToken');
}

/**
 * Store JWT token in localStorage
 */
function setToken(token) {
  localStorage.setItem('authToken', token);
}

/**
 * Remove JWT token from localStorage
 */
function removeToken() {
  localStorage.removeItem('authToken');
}

/**
 * Response interceptor for handling errors and token expiry
 */
api.interceptors.response.use(
  response => response,
  error => {
    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      // Token might be expired or invalid
      removeToken();
      // Redirect to login (will be handled by router)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('auth:logout'));
      }
    }

    return Promise.reject(error);
  }
);

/**
 * Request interceptor to attach Bearer token
 */
api.interceptors.request.use(
  config => {
    const token = getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => {
    return Promise.reject(error);
  }
);

export {
  api,
  getToken,
  setToken,
  removeToken
};