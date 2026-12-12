const TOKEN_KEY = 'lapse-token';

// No cookies means no CSRF. The trade-off is XSS, so never render raw HTML.
export const readAuthToken = () => localStorage.getItem(TOKEN_KEY);
export const saveAuthToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearAuthToken = () => localStorage.removeItem(TOKEN_KEY);
