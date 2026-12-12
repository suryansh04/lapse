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

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';

// 60 s, because the free Render instance needs up to ~50 s to wake up.
export const httpClient = axios.create({ baseURL: API_URL, timeout: 60_000 });

httpClient.interceptors.request.use((config) => {
  const token = readAuthToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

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

// Starts a sleeping API early, so it is awake by the time the user logs in.
export async function wakeUpApi() {
  try {
    await httpClient.get(new URL('/health', API_URL).href);
  } catch {
    // The real request shows any error.
  }
}

export const newIdempotencyKey = () => crypto.randomUUID();
