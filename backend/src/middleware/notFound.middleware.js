import { sendError } from '../utils/apiResponse.js';

/**
 * Handle requests that do not match any registered route.
 */
export function notFoundMiddleware(_req, res) {
  return sendError(res, {
    statusCode: 404,
    message: 'Route not found',
  });
}
