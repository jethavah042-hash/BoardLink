const MONGOOSE_CONNECTED_STATE = 1;

/**
 * Evaluate whether a Mongoose connection readyState represents an active connection.
 *
 * State reference:
 * - 0: disconnected -> false
 * - 1: connected -> true
 * - 2: connecting -> false
 * - 3: disconnecting -> false
 * - any other / unknown value -> false
 *
 * @param {number} readyState
 * @returns {boolean}
 */
export function isDatabaseReady(readyState) {
  return readyState === MONGOOSE_CONNECTED_STATE;
}
