import { describe, expect, it } from 'vitest';
import { describeNotification } from '../notifications';

const NOW = new Date('2026-12-12T10:00:00Z');

describe('describeNotification', () => {
  it('names the alert level and the expiry date the alert was made for', () => {
    const text = describeNotification(
      { item: { name: 'API cert' }, threshold: 7, itemExpiresAt: '2026-12-14T23:59:59.999Z' },
      NOW,
    );

    expect(text.title).toBe('API cert expires within 7 days');
    expect(text.description).toBe('Expires on 14 Dec 2026.');
  });

  it('says when an item has expired', () => {
    const text = describeNotification(
      { item: null, threshold: 0, itemExpiresAt: '2026-12-11T23:59:59.999Z' },
      NOW,
    );

    expect(text.title).toBe('An archived item has expired');
    expect(text.description).toBe('It expired on 11 Dec 2026.');
  });
});
