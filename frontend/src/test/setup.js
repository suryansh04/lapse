import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest does not unmount rendered components by itself; this keeps tests independent.
afterEach(cleanup);
