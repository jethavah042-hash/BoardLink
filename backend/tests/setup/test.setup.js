import { afterEach, beforeEach, vi } from 'vitest';

const BASELINE_ENV = { ...process.env };
const MANAGED_ENV_KEYS = [
  'NODE_ENV',
  'PORT',
  'MONGODB_URI',
  'CORS_ORIGIN',
];

function restoreManagedEnv() {
  for (const key of MANAGED_ENV_KEYS) {
    if (key === 'NODE_ENV') {
      process.env.NODE_ENV = 'test';
      continue;
    }

    if (Object.hasOwn(BASELINE_ENV, key)) {
      Reflect.set(process.env, key, Reflect.get(BASELINE_ENV, key));
    } else {
      Reflect.deleteProperty(process.env, key);
    }
  }
}

process.env.NODE_ENV = 'test';

beforeEach(() => {
  process.env.NODE_ENV = 'test';
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  restoreManagedEnv();
});
