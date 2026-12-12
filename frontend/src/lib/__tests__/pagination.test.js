import { describe, expect, it } from 'vitest';
import { pageItemsFor } from '../pagination';

describe('pageItemsFor', () => {
  it('lists every page when there are 5 or fewer', () => {
    expect(pageItemsFor(1, 3)).toEqual([1, 2, 3]);
  });

  it('puts gaps around the current page in the middle', () => {
    expect(pageItemsFor(5, 10)).toEqual([1, 'gap', 5, 'gap', 10]);
  });

  it('shows both ends near the first or last page', () => {
    expect(pageItemsFor(1, 10)).toEqual([1, 2, 'gap', 9, 10]);
    expect(pageItemsFor(10, 10)).toEqual([1, 2, 'gap', 9, 10]);
  });
});
