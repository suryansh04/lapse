import { afterEach, describe, expect, it, vi } from 'vitest';
import { saveAuthToken, clearAuthToken, readAuthToken } from '../authToken';
import { ApiRequestError, httpClient, SESSION_EXPIRED_EVENT } from '../httpClient';

// Replaces the network with a fixed response, so the interceptors run without a server.
function respondWith(status, data) {
  httpClient.defaults.adapter = async (config) => {
    const response = { status, data, headers: {}, config, statusText: '' };
    if (status >= 400) {
      const error = new Error('Request failed');
      error.response = response;
      error.config = config;
      throw error;
    }
    return response;
  };
}

afterEach(() => clearAuthToken());

describe('httpClient', () => {
  it('sends the saved token as a Bearer header', async () => {
    saveAuthToken('abc');
    let sentHeader;
    httpClient.defaults.adapter = async (config) => {
      sentHeader = config.headers.Authorization;
      return { status: 200, data: {}, headers: {}, config };
    };
    await httpClient.get('/items');
    expect(sentHeader).toBe('Bearer abc');
  });

  it('turns an API error into an ApiRequestError with the API code and details', async () => {
    respondWith(409, {
      error: { code: 'DUPLICATE_ITEM', message: 'Already tracked', details: [] },
    });
    const error = await httpClient.post('/items', {}).catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({
      status: 409,
      code: 'DUPLICATE_ITEM',
      message: 'Already tracked',
    });
  });

  it('logs the user out when the API answers 401', async () => {
    saveAuthToken('expired');
    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    respondWith(401, { error: { code: 'UNAUTHENTICATED', message: 'Log in again' } });

    await httpClient.get('/users/me').catch(() => {});

    expect(readAuthToken()).toBeNull();
    expect(onExpired).toHaveBeenCalledOnce();
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });
});
