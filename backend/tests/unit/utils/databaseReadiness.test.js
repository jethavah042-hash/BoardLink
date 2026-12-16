import { describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { isDatabaseReady } from '../../../src/utils/databaseReadiness.js';

describe('databaseReadiness utility', () => {
  it.each([
    [0, false],
    [1, true],
    [2, false],
    [3, false],
    [99, false],
    [null, false],
    [undefined, false],
    ['1', false],
    [true, false],
  ])('evaluates readyState %s strictly as %s', (input, expected) => {
    const stateBefore = mongoose.connection.readyState;
    expect(isDatabaseReady(input)).toBe(expected);
    expect(mongoose.connection.readyState).toBe(stateBefore);
  });
});
