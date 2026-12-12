const TOKEN_KEY = 'lapse-token';

// localStorage keeps the session across reloads. The API sends no cookies, so there is no CSRF risk;
// the trade-off is that an XSS bug could read the token, so the app renders no raw HTML.
export const readAuthToken = () => localStorage.getItem(TOKEN_KEY);
export const saveAuthToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearAuthToken = () => localStorage.removeItem(TOKEN_KEY);
