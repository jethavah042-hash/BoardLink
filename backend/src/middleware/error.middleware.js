import { sendError } from '../utils/apiResponse.js';
import { CORS_ERROR_CODE, CorsPolicyError } from '../config/cors.js';

function isValidHttpErrorStatus(status) {
  return Number.isInteger(status) && status >= 400 && status <= 599;
}

function resolveErrorDetails(err) {
  if (err instanceof CorsPolicyError || err?.code === CORS_ERROR_CODE) {
    return {
      statusCode: 403,
      message: 'Origin not allowed by CORS policy',
    };
  }

  if (
    err?.type === 'entity.too.large' ||
    err?.status === 413 ||
    err?.statusCode === 413
  ) {
    return { statusCode: 413, message: 'Request payload too large' };
  }

  if (
    err?.type === 'entity.parse.failed' ||
    (err instanceof SyntaxError && err?.status === 400 && 'body' in err)
  ) {
    return { statusCode: 400, message: 'Invalid JSON payload' };
  }

  const rawStatus = err?.statusCode ?? err?.status;
  const statusCode = isValidHttpErrorStatus(rawStatus) ? rawStatus : 500;

  if (statusCode >= 500) {
    return { statusCode, message: 'Internal server error' };
  }

  const message =
    typeof err?.message === 'string' && err.message.trim().length > 0
      ? err.message
      : 'Request failed';

  return { statusCode, message };
}

function logSafeError(err, req, statusCode) {
  const method = req?.method ?? 'UNKNOWN';
  const path = req?.originalUrl ?? 'UNKNOWN';
  const errorName = err?.name || 'Error';

  if (process.env.NODE_ENV === 'production') {
    console.error(`[Error] ${method} ${path} -> ${statusCode} (${errorName})`);
    return;
  }

  const rawMessage =
    typeof err?.message === 'string' ? err.message : 'Unexpected error';
  const sanitizedMessage = rawMessage.replace(
    /mongodb(\+srv)?:\/\/[^\s]+/gi,
    '[REDACTED_URI]',
  );
  console.error(
    `[Error] ${method} ${path} -> ${statusCode} (${errorName}): ${sanitizedMessage}`,
  );
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorMiddleware(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const { statusCode, message } = resolveErrorDetails(err);
  logSafeError(err, req, statusCode);

  return sendError(res, { statusCode, message });
}
