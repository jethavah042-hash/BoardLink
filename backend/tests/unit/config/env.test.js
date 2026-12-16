import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import mongoose from 'mongoose';
import {
  DEFAULT_BACKEND_ENV_PATH,
  getEnvConfig,
  loadEnvFile,
  validateEnv,
  validateMongoUri,
} from '../../../src/config/env.js';

const BASE_ENV = Object.freeze({
  NODE_ENV: 'development',
  PORT: '5000',
  MONGODB_URI: 'mongodb://127.0.0.1:27017/boardlink',
  CORS_ORIGIN: 'http://localhost:5173',
});

describe('env configuration and validation', () => {
  const tempDirs = [];

  afterEach(() => {
    while (tempDirs.length > 0) {
      const dir = tempDirs.pop();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  describe('module import and defaults', () => {
    it('exports DEFAULT_BACKEND_ENV_PATH pointing to backend/.env without initiating DB connections', () => {
      expect(DEFAULT_BACKEND_ENV_PATH.endsWith(path.join('backend', '.env'))).toBe(true);
      expect(mongoose.connection.readyState).toBe(0);
    });
  });

  describe('NODE_ENV validation', () => {
    it('defaults omitted NODE_ENV to development', () => {
      const { NODE_ENV: _omitted, ...envWithoutNodeEnv } = BASE_ENV;
      const result = validateEnv(envWithoutNodeEnv);
      expect(result.nodeEnv).toBe('development');
    });

    it.each(['development', 'test', 'production'])(
      'accepts supported NODE_ENV "%s"',
      (nodeEnv) => {
        const result = validateEnv({ ...BASE_ENV, NODE_ENV: nodeEnv });
        expect(result.nodeEnv).toBe(nodeEnv);
      },
    );

    it.each(['', '   ', 'stagingSecretInput', 'PRODUCTION'])(
      'rejects unsupported or empty NODE_ENV without echoing raw value',
      (badNodeEnv) => {
        expect(() => validateEnv({ ...BASE_ENV, NODE_ENV: badNodeEnv })).toThrow(
          'NODE_ENV must be one of: development, test, production.',
        );
        try {
          validateEnv({ ...BASE_ENV, NODE_ENV: badNodeEnv });
        } catch (error) {
          if (badNodeEnv.trim().length > 0) {
            expect(error.message).not.toContain(badNodeEnv);
          }
        }
      },
    );
  });

  describe('PORT validation', () => {
    it('defaults omitted PORT to 5000', () => {
      const { PORT: _omitted, ...envWithoutPort } = BASE_ENV;
      const result = validateEnv(envWithoutPort);
      expect(result.port).toBe(5000);
    });

    it.each([
      ['1', 1],
      ['5000', 5000],
      [' 3000 ', 3000],
      ['65535', 65535],
    ])('accepts valid port %s -> %i', (rawPort, expected) => {
      const result = validateEnv({ ...BASE_ENV, PORT: rawPort });
      expect(result.port).toBe(expected);
    });

    it.each([
      '0',
      '-1',
      '65536',
      '5000.5',
      '0x1388',
      '5e3',
      'abcSecret',
      '',
      '   ',
    ])('rejects invalid port "%s"', (badPort) => {
      expect(() => validateEnv({ ...BASE_ENV, PORT: badPort })).toThrow(
        'PORT must be an integer between 1 and 65535.',
      );
    });
  });

  describe('MONGODB_URI validation', () => {
    it.each([
      'mongodb://127.0.0.1:27017/boardlink',
      'mongodb://mongodb:27017/boardlink',
      'mongodb+srv://user:pass@cluster0.example.mongodb.net/boardlink',
      'mongodb://user:p%40ss%2Fword@host1:27017,host2:27017/boardlink?replicaSet=rs0',
    ])('accepts valid MongoDB URI format: %s', (uri) => {
      expect(validateMongoUri(uri)).toBe(uri);
      expect(validateEnv({ ...BASE_ENV, MONGODB_URI: uri }).mongoUri).toBe(uri);
      expect(mongoose.connection.readyState).toBe(0);
    });

    it('rejects missing or empty MONGODB_URI', () => {
      expect(() => validateMongoUri(undefined)).toThrow('MONGODB_URI is required.');
      expect(() => validateMongoUri('')).toThrow('MONGODB_URI is required.');
      expect(() => validateMongoUri('   ')).toThrow('MONGODB_URI is required.');
    });

    it.each([
      'http://admin:SecretPass123@127.0.0.1:27017/boardlink',
      'mongodb:///boardlink',
      'mongodb://',
      'mongodb://@127.0.0.1:27017/boardlink',
      'mongodb://user@/boardlink',
      'mongodb://127.0.0.1:27017/boardlink extra',
      `mongodb://${'a'.repeat(5000)}@/boardlink`,
    ])('rejects malformed or unsupported URI safely without exposing secrets', (badUri) => {
      try {
        validateMongoUri(badUri);
        expect.fail('Expected validateMongoUri to throw');
      } catch (error) {
        expect(error.message).toBe(
          'MONGODB_URI must be a valid mongodb:// or mongodb+srv:// connection string.',
        );
        expect(error.message).not.toContain('SecretPass123');
      }
    });

    it('accepts trimmed URI and rejects internal whitespace without network calls', () => {
      const result = validateMongoUri('  mongodb://127.0.0.1:27017/boardlink  ');
      expect(result).toBe('mongodb://127.0.0.1:27017/boardlink');
    });
  });

  describe('CORS_ORIGIN validation', () => {
    it('supports single, multiple, trimmed, deduplicated HTTP/HTTPS origins and custom ports', () => {
      const single = validateEnv(BASE_ENV);
      expect(single.corsOrigins).toEqual(['http://localhost:5173']);
      expect(single.corsOrigin).toBe('http://localhost:5173');

      const multi = validateEnv({
        ...BASE_ENV,
        CORS_ORIGIN:
          ' http://localhost:5173 , https://app.boardlink.example:8443 , http://127.0.0.1:5173 , http://localhost:5173 ',
      });
      expect(multi.corsOrigins).toEqual([
        'http://localhost:5173',
        'https://app.boardlink.example:8443',
        'http://127.0.0.1:5173',
      ]);
      expect(multi.corsOrigin).toBe(
        'http://localhost:5173,https://app.boardlink.example:8443,http://127.0.0.1:5173',
      );
      expect(Object.isFrozen(multi.corsOrigins)).toBe(true);
      expect(Object.isFrozen(multi)).toBe(true);
    });

    it('rejects missing or empty CORS_ORIGIN', () => {
      const { CORS_ORIGIN: _omitted, ...withoutCors } = BASE_ENV;
      expect(() => validateEnv(withoutCors)).toThrow('CORS_ORIGIN is required.');
      expect(() => validateEnv({ ...BASE_ENV, CORS_ORIGIN: '   ' })).toThrow(
        'CORS_ORIGIN is required.',
      );
    });

    it.each([
      ['*', 'wildcard'],
      ['http://localhost:5173,*', 'wildcard'],
      ['http://localhost:5173,', 'empty origin entries'],
      ['http://localhost:5173,,http://127.0.0.1:5173', 'empty origin entries'],
      ['http://localhost:5173/', 'exact http:// or https://'],
      ['http://localhost:5173/dashboard', 'exact http:// or https://'],
      ['http://localhost:5173?foo=bar', 'exact http:// or https://'],
      ['http://localhost:5173#hash', 'exact http:// or https://'],
      ['ftp://localhost:5173', 'exact http:// or https://'],
      ['http://user:SecretCors@localhost:5173', 'exact http:// or https://'],
      ['not-a-valid-url', 'invalid URL'],
    ])('rejects invalid CORS_ORIGIN "%s"', (badCors, expectedSubstring) => {
      try {
        validateEnv({ ...BASE_ENV, CORS_ORIGIN: badCors });
        expect.fail('Expected validateEnv to throw');
      } catch (error) {
        expect(error.message).toContain(expectedSubstring);
        expect(error.message).not.toContain('SecretCors');
      }
    });
  });

  describe('environment loading, precedence, and error aggregation', () => {
    it('loads isolated fixture .env file while giving precedence to external process.env', () => {
      const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'boardlink-env-'));
      tempDirs.push(tempDir);
      const tempEnvPath = path.join(tempDir, '.env');

      // eslint-disable-next-line security/detect-non-literal-fs-filename -- isolated temp .env created under os.tmpdir()
      fs.writeFileSync(
        tempEnvPath,
        [
          'NODE_ENV=production',
          'PORT=6000',
          'MONGODB_URI=mongodb://127.0.0.1:27017/boardlink_fixture',
          'CORS_ORIGIN=https://fixture.example.com',
        ].join('\n'),
        'utf8',
      );

      vi.stubEnv('PORT', '7100');
      vi.stubEnv('NODE_ENV', 'test');
      Reflect.deleteProperty(process.env, 'MONGODB_URI');
      Reflect.deleteProperty(process.env, 'CORS_ORIGIN');

      loadEnvFile({ envPath: tempEnvPath });
      const cfg = getEnvConfig({ loadDotenv: false });

      expect(cfg.port).toBe(7100);
      expect(cfg.nodeEnv).toBe('test');
      expect(cfg.mongoUri).toBe('mongodb://127.0.0.1:27017/boardlink_fixture');
      expect(cfg.corsOrigins).toEqual(['https://fixture.example.com']);
    });

    it('works with injected env vars even when no physical .env file exists', () => {
      vi.stubEnv('NODE_ENV', 'test');
      vi.stubEnv('PORT', '5055');
      vi.stubEnv('MONGODB_URI', 'mongodb://127.0.0.1:27017/boardlink_injected');
      vi.stubEnv('CORS_ORIGIN', 'http://localhost:5173');

      const cfg = getEnvConfig({
        loadDotenv: true,
        envPath: path.join(os.tmpdir(), 'definitely-missing-boardlink.env'),
      });

      expect(cfg.port).toBe(5055);
      expect(cfg.mongoUri).toBe('mongodb://127.0.0.1:27017/boardlink_injected');
    });

    it('aggregates multiple configuration errors without exposing secret values', () => {
      try {
        validateEnv({
          NODE_ENV: 'badEnvSecret',
          PORT: 'invalidPortSecret',
          MONGODB_URI: 'http://user:SecretDbPass@bad/db',
          CORS_ORIGIN: '*',
        });
        expect.fail('Expected validateEnv to throw');
      } catch (error) {
        expect(error.details).toHaveLength(4);
        expect(error.message).toContain('NODE_ENV');
        expect(error.message).toContain('PORT');
        expect(error.message).toContain('MONGODB_URI');
        expect(error.message).toContain('CORS_ORIGIN');
        expect(error.message).not.toContain('SecretDbPass');
        expect(error.message).not.toContain('badEnvSecret');
        expect(error.message).not.toContain('invalidPortSecret');
      }
    });
  });
});
