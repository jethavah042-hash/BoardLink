import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_BACKEND_ENV_PATH = path.resolve(__dirname, '../../.env');

const VALID_NODE_ENVS = new Set(['development', 'test', 'production']);
const DEFAULT_NODE_ENV = 'development';
const DEFAULT_PORT = 5000;
const MONGO_SCHEMES = ['mongodb+srv://', 'mongodb://'];

/**
 * Load environment variables from a .env file without overriding pre-set process.env values.
 *
 * @param {object} [options]
 * @param {string} [options.envPath]
 */
export function loadEnvFile({ envPath = DEFAULT_BACKEND_ENV_PATH } = {}) {
  dotenv.config({ path: envPath, quiet: true });
}

function validateNodeEnv(rawNodeEnv, errors) {
  if (rawNodeEnv === undefined) {
    return DEFAULT_NODE_ENV;
  }

  const trimmed = String(rawNodeEnv).trim();
  if (trimmed.length === 0 || !VALID_NODE_ENVS.has(trimmed)) {
    errors.push(
      'NODE_ENV must be one of: development, test, production.',
    );
    return null;
  }

  return trimmed;
}

function validatePort(rawPort, errors) {
  if (rawPort === undefined) {
    return DEFAULT_PORT;
  }

  const trimmed = String(rawPort).trim();
  if (!/^\d+$/.test(trimmed)) {
    errors.push('PORT must be an integer between 1 and 65535.');
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    errors.push('PORT must be an integer between 1 and 65535.');
    return null;
  }

  return parsed;
}

function hasValidMongoAuthority(trimmedUri) {
  const lower = trimmedUri.toLowerCase();
  const matchedScheme = MONGO_SCHEMES.find((scheme) =>
    lower.startsWith(scheme),
  );
  if (!matchedScheme) {
    return false;
  }

  const afterScheme = trimmedUri.slice(matchedScheme.length);
  const delimiterIndex = afterScheme.search(/[/?#]/);
  const authority =
    delimiterIndex === -1 ? afterScheme : afterScheme.slice(0, delimiterIndex);

  if (authority.length === 0) {
    return false;
  }

  const atIndex = authority.lastIndexOf('@');
  if (atIndex === -1) {
    return true;
  }

  const userInfo = authority.slice(0, atIndex);
  const hostPart = authority.slice(atIndex + 1);
  return userInfo.length > 0 && hostPart.length > 0;
}

/**
 * Validate a MongoDB connection URI without exposing credentials in errors.
 *
 * @param {unknown} rawUri
 * @returns {string}
 */
export function validateMongoUri(rawUri) {
  if (typeof rawUri !== 'string' || rawUri.trim().length === 0) {
    throw new Error('MONGODB_URI is required.');
  }

  const trimmed = rawUri.trim();
  if (/\s/.test(trimmed) || !hasValidMongoAuthority(trimmed)) {
    throw new Error(
      'MONGODB_URI must be a valid mongodb:// or mongodb+srv:// connection string.',
    );
  }

  return trimmed;
}

function validateCorsOrigins(rawCorsOrigin, errors) {
  if (typeof rawCorsOrigin !== 'string' || rawCorsOrigin.trim().length === 0) {
    errors.push('CORS_ORIGIN is required.');
    return null;
  }

  const parts = rawCorsOrigin.split(',').map((item) => item.trim());
  if (parts.some((item) => item.length === 0)) {
    errors.push('CORS_ORIGIN must not contain empty origin entries.');
    return null;
  }

  const validOrigins = [];
  const seen = new Set();

  for (const origin of parts) {
    if (origin === '*') {
      errors.push(
        'CORS_ORIGIN must not use wildcard "*". Specify explicit http:// or https:// origins.',
      );
      return null;
    }

    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      errors.push(
        'CORS_ORIGIN contains an invalid URL. Each entry must be a valid http:// or https:// origin.',
      );
      return null;
    }

    const isSupportedProtocol =
      parsed.protocol === 'http:' || parsed.protocol === 'https:';
    if (!isSupportedProtocol || parsed.origin !== origin) {
      errors.push(
        'CORS_ORIGIN entries must be exact http:// or https:// origins without paths, queries, or trailing slashes.',
      );
      return null;
    }

    if (!seen.has(origin)) {
      seen.add(origin);
      validOrigins.push(origin);
    }
  }

  return Object.freeze(validOrigins);
}

/**
 * Validate raw environment variables and return a frozen normalized configuration object.
 *
 * @param {Record<string, string | undefined>} [rawEnv]
 */
export function validateEnv(rawEnv = process.env) {
  const errors = [];

  const nodeEnv = validateNodeEnv(rawEnv?.NODE_ENV, errors);
  const port = validatePort(rawEnv?.PORT, errors);

  let mongoUri = null;
  try {
    mongoUri = validateMongoUri(rawEnv?.MONGODB_URI);
  } catch (error) {
    errors.push(error.message);
  }

  const corsOrigins = validateCorsOrigins(rawEnv?.CORS_ORIGIN, errors);

  if (errors.length > 0) {
    const validationError = new Error(
      `Invalid environment configuration:\n- ${errors.join('\n- ')}`,
    );
    validationError.details = Object.freeze([...errors]);
    throw validationError;
  }

  return Object.freeze({
    nodeEnv,
    port,
    mongoUri,
    corsOrigin: corsOrigins.join(','),
    corsOrigins,
  });
}

/**
 * Load backend .env (optional) and validate environment configuration.
 *
 * @param {object} [options]
 * @param {boolean} [options.loadDotenv]
 * @param {string} [options.envPath]
 */
export function getEnvConfig({ loadDotenv = true, envPath } = {}) {
  if (loadDotenv) {
    loadEnvFile({ envPath });
  }

  return validateEnv(process.env);
}
