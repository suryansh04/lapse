import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom has no ResizeObserver; Radix checkboxes and menus need one to measure themselves.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// jsdom does no layout, so it has no scrollIntoView either.
Element.prototype.scrollIntoView ??= function scrollIntoView() {};

afterEach(cleanup);
