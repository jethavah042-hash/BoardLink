import mongoose from 'mongoose';

const CONNECTION_OPTIONS = {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 10000,
};

const MONGO_URI_PATTERN = /^mongodb(\+srv)?:\/\/.+/i;

let connectionPromise = null;
let disconnectPromise = null;
let listenersRegistered = false;
let hasLoggedInitialConnection = false;

function sanitizeMongoMessage(message) {
  if (typeof message !== 'string' || message.trim().length === 0) {
    return 'Unknown database error';
  }
  return message.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, '[REDACTED_URI]');
}

function registerConnectionListeners() {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    if (!hasLoggedInitialConnection) {
      hasLoggedInitialConnection = true;
      const dbName =
        mongoose.connection.name ||
        mongoose.connection.db?.databaseName ||
        'unknown';
      console.log('MongoDB connected successfully');
      console.log(`Database: ${dbName}`);
    }
  });

  mongoose.connection.on('disconnected', () => {
    hasLoggedInitialConnection = false;
    console.log('MongoDB disconnected');
  });

  mongoose.connection.on('reconnected', () => {
    hasLoggedInitialConnection = true;
    console.log('MongoDB reconnected');
  });

  mongoose.connection.on('error', (error) => {
    console.error(
      `MongoDB connection error (${error?.name || 'Error'}): ${sanitizeMongoMessage(error?.message)}`,
    );
  });
}

function validateMongoUri(uri) {
  if (typeof uri !== 'string' || uri.trim().length === 0) {
    throw new Error('MONGODB_URI is missing or empty.');
  }

  const trimmed = uri.trim();
  if (!MONGO_URI_PATTERN.test(trimmed)) {
    throw new Error(
      'Invalid MONGODB_URI format. Expected a mongodb:// or mongodb+srv:// URI.',
    );
  }

  return trimmed;
}

/**
 * Establish a reusable Mongoose connection to MongoDB.
 *
 * @param {string} [uri]
 * @returns {Promise<import('mongoose').Connection>}
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  const validatedUri = validateMongoUri(uri);
  registerConnectionListeners();

  connectionPromise = mongoose
    .connect(validatedUri, CONNECTION_OPTIONS)
    .then(() => mongoose.connection)
    .catch((error) => {
      throw new Error(
        `Failed to connect to MongoDB: ${sanitizeMongoMessage(error?.message)}`,
      );
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
}

/**
 * Gracefully close the active Mongoose connection.
 *
 * @returns {Promise<{ disconnected: boolean, alreadyDisconnected: boolean }>}
 */
export async function disconnectDB() {
  if (disconnectPromise) {
    return disconnectPromise;
  }

  if (mongoose.connection.readyState === 0) {
    return { disconnected: true, alreadyDisconnected: true };
  }

  disconnectPromise = mongoose
    .disconnect()
    .then(() => ({ disconnected: true, alreadyDisconnected: false }))
    .catch((error) => {
      throw new Error(
        `Failed to disconnect from MongoDB: ${sanitizeMongoMessage(error?.message)}`,
      );
    })
    .finally(() => {
      disconnectPromise = null;
    });

  return disconnectPromise;
}
