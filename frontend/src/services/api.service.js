import axios from 'axios';
import { useAuthStore } from '../stores/auth.store.js';

// Create a shared axios instance pointing at the backend base URL.
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 30_000,
});

// ─── Request interceptor ───────────────────────────────────────────────────
// Attach Firebase ID token to every request if the user is authenticated.
// For unauthenticated GET requests (mobile clients) fall back to the API key.
apiClient.interceptors.request.use(async (config) => {
  const authStore = useAuthStore();
  const token = await authStore.getIdToken();

  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  } else {
    // Public GET endpoints (mobile apps) use a static API key instead
    config.headers['X-API-Key'] = import.meta.env.VITE_API_KEY;
  }

  return config;
});

// ─── Config API methods ────────────────────────────────────────────────────
export const configApi = {
  /**
   * Fetch default or country-specific config.
   * @param {string} appId
   * @param {string|null} country  ISO-2 code, e.g. "TR"
   */
  getConfig(appId, country = null) {
    const params = country ? { country } : {};
    return apiClient.get(`/api/config/${appId}`, { params });
  },

  /**
   * Update the main config with optimistic locking.
   * @param {string} appId
   * @param {object} parameters  Full parameter map
   * @param {number} version     Current version the client last read
   */
  updateConfig(appId, parameters, version) {
    return apiClient.put(`/api/config/${appId}`, { parameters, version });
  },

  /**
   * Upsert country-specific overrides.
   * @param {string} appId
   * @param {string} country
   * @param {object} parameters  Only the keys to override
   */
  updateCountryOverride(appId, country, parameters) {
    return apiClient.put(`/api/config/${appId}`, { parameters, country });
  },

  /**
   * Fetch AI-generated country suggestions.
   * Requires a valid Firebase token (admin only).
   * @param {string} appId
   */
  getSuggestions(appId) {
    return apiClient.get(`/api/config/${appId}/suggestions`);
  },
};

export default apiClient;
