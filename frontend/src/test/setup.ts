import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { vi } from 'vitest';
import { setToken } from '../lib/http';

afterEach(() => {
  cleanup();
  setToken(null);
  vi.unstubAllGlobals();
  window.history.replaceState({}, '', '/');
});
