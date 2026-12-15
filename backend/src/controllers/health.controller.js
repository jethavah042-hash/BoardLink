import mongoose from 'mongoose';
import { isDatabaseReady } from '../utils/databaseReadiness.js';

/**
 * Verify that the Express API process is operational.
 */
export function getHealth(_req, res) {
  return res.status(200).json({
    success: true,
    message: 'BoardLink API is running',
    status: 'healthy',
  });
}

/**
 * Verify whether the Express API and MongoDB connection are ready.
 */
export function getReady(_req, res) {
  res.set('Cache-Control', 'no-store');

  if (!isDatabaseReady(mongoose.connection.readyState)) {
    return res.status(503).json({
      success: false,
      status: 'not_ready',
      database: 'disconnected',
    });
  }

  return res.status(200).json({
    success: true,
    status: 'ready',
    database: 'connected',
  });
}
