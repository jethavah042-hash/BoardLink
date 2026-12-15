/**
 * Build a standardized JSON response payload.
 *
 * @param {object} options
 * @param {boolean} options.success
 * @param {string} options.message
 * @param {unknown} [options.data]
 * @param {unknown} [options.errors]
 * @returns {object}
 */
function buildPayload({ success, message, data, errors }) {
  const payload = {
    success,
    message,
  };

  if (data !== undefined) {
    payload.data = data;
  }

  if (errors !== undefined) {
    payload.errors = errors;
  }

  return payload;
}

/**
 * Send a standardized success JSON response.
 */
export function sendSuccess(
  res,
  { statusCode = 200, message = 'Request completed successfully', data } = {},
) {
  return res
    .status(statusCode)
    .json(buildPayload({ success: true, message, data }));
}

/**
 * Send a standardized error JSON response.
 */
export function sendError(
  res,
  { statusCode = 500, message = 'An error occurred', errors } = {},
) {
  return res
    .status(statusCode)
    .json(buildPayload({ success: false, message, errors }));
}
