import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';

async function loadIsolatedDbModule({
  initialReadyState = 0,
  dbName = 'boardlink',
} = {}) {
  vi.resetModules();

  const connection = new EventEmitter();
  connection.readyState = initialReadyState;
  connection.name = dbName;
  connection.db = { databaseName: dbName };

  const connectMock = vi.fn(async () => {
    connection.readyState = 1;
    connection.emit('connected');
    return { connection };
  });

  const disconnectMock = vi.fn(async () => {
    connection.readyState = 0;
    connection.emit('disconnected');
  });

  vi.doMock('mongoose', () => ({
    default: {
      connection,
      connect: connectMock,
      disconnect: disconnectMock,
    },
  }));

  const dbModule = await import('../../../src/config/db.js');
  return {
    ...dbModule,
    connection,
    connectMock,
    disconnectMock,
  };
}

describe('db connection lifecycle (mocked mongoose)', () => {
  afterEach(() => {
    vi.doUnmock('mongoose');
    vi.resetModules();
  });

  it('connects with expected timeouts and logs safe database metadata', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { connectDB, connectMock, connection } = await loadIsolatedDbModule();

    const result = await connectDB('mongodb://127.0.0.1:27017/boardlink');

    expect(result).toBe(connection);
    expect(connectMock).toHaveBeenCalledTimes(1);
    expect(connectMock).toHaveBeenCalledWith(
      'mongodb://127.0.0.1:27017/boardlink',
      {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
      },
    );
    expect(logSpy).toHaveBeenCalledWith('MongoDB connected successfully');
    expect(logSpy).toHaveBeenCalledWith('Database: boardlink');
  });

  it('rejects missing or invalid MongoDB URIs without calling mongoose.connect', async () => {
    const { connectDB, connectMock } = await loadIsolatedDbModule();
    Reflect.deleteProperty(process.env, 'MONGODB_URI');

    await expect(connectDB()).rejects.toThrow('MONGODB_URI is required.');
    await expect(connectDB('http://invalid-uri')).rejects.toThrow(
      'MONGODB_URI must be a valid mongodb:// or mongodb+srv:// connection string.',
    );
    expect(connectMock).not.toHaveBeenCalled();
  });

  it('redacts credentials in connection errors and clears in-flight state for retries', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {});
    const { connectDB, connectMock, connection } = await loadIsolatedDbModule();

    connectMock.mockRejectedValueOnce(
      new Error('Failed auth at mongodb+srv://admin:SuperSecret99@cluster.example/boardlink'),
    );

    await expect(
      connectDB('mongodb+srv://admin:SuperSecret99@cluster.example/boardlink'),
    ).rejects.toThrow('Failed to connect to MongoDB: Failed auth at [REDACTED_URI]');

    expect(exitSpy).not.toHaveBeenCalled();

    connectMock.mockImplementationOnce(async () => {
      connection.readyState = 1;
      connection.emit('connected');
      return { connection };
    });

    const retried = await connectDB('mongodb://127.0.0.1:27017/boardlink');
    expect(retried).toBe(connection);
    expect(connectMock).toHaveBeenCalledTimes(2);
  });

  it('returns active connection when already connected without duplicate logs or connect calls', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { connectDB, connectMock, connection } = await loadIsolatedDbModule({
      initialReadyState: 1,
    });

    const conn = await connectDB('mongodb://127.0.0.1:27017/boardlink');
    expect(conn).toBe(connection);
    expect(connectMock).not.toHaveBeenCalled();
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('deduplicates concurrent connectDB calls and registers listeners only once', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { connectDB, connectMock, connection } = await loadIsolatedDbModule();

    let resolveConnect;
    connectMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveConnect = () => {
            connection.readyState = 1;
            connection.emit('connected');
            resolve({ connection });
          };
        }),
    );

    const p1 = connectDB('mongodb://127.0.0.1:27017/boardlink');
    const p2 = connectDB('mongodb://127.0.0.1:27017/boardlink');
    resolveConnect();

    const [c1, c2] = await Promise.all([p1, p2]);
    expect(c1).toBe(c2);
    expect(connectMock).toHaveBeenCalledTimes(1);
    expect(connection.listenerCount('connected')).toBe(1);
    expect(connection.listenerCount('disconnected')).toBe(1);
    expect(connection.listenerCount('reconnected')).toBe(1);
    expect(connection.listenerCount('error')).toBe(1);

    connection.emit('reconnected');
    expect(logSpy).toHaveBeenCalledWith('MongoDB reconnected');

    connection.emit('error', new Error('Lost link mongodb://user:SecretPw@host/db'));
    expect(errorSpy).toHaveBeenCalledWith(
      'MongoDB connection error (Error): Lost link [REDACTED_URI]',
    );
  });

  it('disconnects cleanly, handles already-disconnected state, and deduplicates concurrent disconnects', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const { disconnectDB, disconnectMock, connection } = await loadIsolatedDbModule({
      initialReadyState: 0,
    });

    const already = await disconnectDB();
    expect(already).toEqual({ disconnected: true, alreadyDisconnected: true });
    expect(disconnectMock).not.toHaveBeenCalled();

    connection.readyState = 1;
    let resolveDisconnect;
    disconnectMock.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveDisconnect = () => {
            connection.readyState = 0;
            connection.emit('disconnected');
            resolve();
          };
        }),
    );

    const d1 = disconnectDB();
    const d2 = disconnectDB();
    resolveDisconnect();

    const [res1, res2] = await Promise.all([d1, d2]);
    expect(res1).toEqual({ disconnected: true, alreadyDisconnected: false });
    expect(res2).toEqual({ disconnected: true, alreadyDisconnected: false });
    expect(disconnectMock).toHaveBeenCalledTimes(1);
  });

  it('propagates redacted disconnection errors without calling process.exit()', async () => {
    const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => {});
    const { disconnectDB, disconnectMock } = await loadIsolatedDbModule({
      initialReadyState: 1,
    });

    disconnectMock.mockRejectedValueOnce(
      new Error('Close error on mongodb://admin:Secret99@host/db'),
    );

    await expect(disconnectDB()).rejects.toThrow(
      'Failed to disconnect from MongoDB: Close error on [REDACTED_URI]',
    );
    expect(exitSpy).not.toHaveBeenCalled();
  });
});
