import { describe, expect, it, vi } from 'vitest';
import { sendError, sendSuccess } from '../../../src/utils/apiResponse.js';

function createMockRes() {
  const res = {
    status: vi.fn(),
    json: vi.fn(),
  };
  res.status.mockReturnValue(res);
  res.json.mockReturnValue(res);
  return res;
}

describe('apiResponse utility', () => {
  describe('sendSuccess', () => {
    it('sends default status 200 and message without data field when omitted', () => {
      const res = createMockRes();
      const returned = sendSuccess(res);

      expect(returned).toBe(res);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Request completed successfully',
      });
    });

    it('sends custom status, message, and optional data payload', () => {
      const res = createMockRes();
      sendSuccess(res, {
        statusCode: 201,
        message: 'Created',
        data: { id: 'abc', empty: {} },
      });

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Created',
        data: { id: 'abc', empty: {} },
      });
    });

    it('includes data when explicitly passed as null', () => {
      const res = createMockRes();
      sendSuccess(res, { data: null });

      expect(res.json).toHaveBeenCalledWith({
        success: true,
        message: 'Request completed successfully',
        data: null,
      });
    });
  });

  describe('sendError', () => {
    it('sends default status 500 and message without errors field when omitted', () => {
      const res = createMockRes();
      const returned = sendError(res);

      expect(returned).toBe(res);
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'An error occurred',
      });
    });

    it('sends custom error status, message, and optional safe error details', () => {
      const res = createMockRes();
      sendError(res, {
        statusCode: 400,
        message: 'Validation failed',
        errors: [{ field: 'port', issue: 'Invalid port' }],
      });

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        success: false,
        message: 'Validation failed',
        errors: [{ field: 'port', issue: 'Invalid port' }],
      });
    });
  });
});
