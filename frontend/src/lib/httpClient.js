import axios from 'axios';
import { clearAuthToken, readAuthToken } from './authToken';

export class ApiRequestError extends Error {
  constructor({ status, code, message, details }) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.details = details ?? [];
  }
}

export const SESSION_EXPIRED_EVENT = 'lapse:session-expired';

export const httpClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1',
  timeout: 15_000,
});

httpClient.interceptors.request.use((config) => {
  const token = readAuthToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Every failed request becomes one ApiRequestError in the API's { code, message, details } format,
// so components never need to know about axios.
httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? 0;
    const apiError = error.response?.data?.error;

    if (status === 401 && readAuthToken()) {
      clearAuthToken();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }

    return Promise.reject(
      new ApiRequestError({
        status,
        code: apiError?.code ?? (status === 0 ? 'NETWORK_ERROR' : 'UNKNOWN_ERROR'),
        message:
          apiError?.message ??
          (status === 0
            ? 'Cannot reach the server. Check your connection.'
            : 'Something went wrong.'),
        details: apiError?.details,
      }),
    );
  },
);

// A new key for each user action: a retry of the same action can reuse it, a new action cannot.
export const newIdempotencyKey = () => crypto.randomUUID();
