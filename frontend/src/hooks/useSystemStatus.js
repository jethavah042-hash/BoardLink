import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getApiHealth,
  getDatabaseReadiness,
  SystemApiError,
} from '../services/systemApi.js';

const INITIAL_HEALTH = {
  state: 'loading',
  label: 'Checking',
  detail: 'Contacting the Express API',
};

const INITIAL_DATABASE = {
  state: 'loading',
  label: 'Checking',
  detail: 'Verifying MongoDB readiness',
};

function getErrorCode(error) {
  return error instanceof SystemApiError ? error.code : 'SYSTEM_API_ERROR';
}

export function useSystemStatus() {
  const [health, setHealth] = useState(INITIAL_HEALTH);
  const [database, setDatabase] = useState(INITIAL_DATABASE);
  const [isRefreshing, setIsRefreshing] = useState(true);
  const [lastVerified, setLastVerified] = useState(null);
  const [announcement, setAnnouncement] = useState('Checking system status');
  const abortRef = useRef(null);
  const requestIdRef = useRef(0);

  const refresh = useCallback(async () => {
    abortRef.current?.abort();

    const controller = new AbortController();
    const requestId = ++requestIdRef.current;
    abortRef.current = controller;

    setIsRefreshing(true);
    setAnnouncement('Refreshing system status');
    setHealth((current) => ({ ...current, state: 'loading', label: 'Checking' }));
    setDatabase((current) => ({ ...current, state: 'loading', label: 'Checking' }));

    const [healthResult, databaseResult] = await Promise.allSettled([
      getApiHealth({ signal: controller.signal }),
      getDatabaseReadiness({ signal: controller.signal }),
    ]);

    if (controller.signal.aborted || requestId !== requestIdRef.current) {
      return;
    }

    if (healthResult.status === 'fulfilled' && healthResult.value.healthy) {
      setHealth({
        state: 'healthy',
        label: 'Healthy',
        detail: 'Express API is responding',
      });
    } else {
      const error =
        healthResult.status === 'rejected' ? healthResult.reason : null;
      setHealth({
        state: 'error',
        label: 'Unavailable',
        detail:
          error && getErrorCode(error) === 'TIMEOUT_ERROR'
            ? 'The API request timed out'
            : 'Unable to reach the Express API',
      });
    }

    if (databaseResult.status === 'fulfilled') {
      if (databaseResult.value.ready) {
        setDatabase({
          state: 'healthy',
          label: 'Connected',
          detail: 'MongoDB is ready',
        });
      } else if (
        databaseResult.value.httpStatus === 503 &&
        databaseResult.value.database === 'disconnected'
      ) {
        setDatabase({
          state: 'warning',
          label: 'Not Ready',
          detail: 'MongoDB is disconnected',
        });
      } else {
        setDatabase({
          state: 'error',
          label: 'Unknown',
          detail: 'The readiness response was unexpected',
        });
      }
    } else {
      setDatabase({
        state: 'unknown',
        label: 'Unknown',
        detail: 'Backend status could not be verified',
      });
    }

    setLastVerified(new Date());
    setIsRefreshing(false);
    setAnnouncement('System status refresh complete');
  }, []);

  useEffect(() => {
    const initialRefreshId = window.setTimeout(() => {
      void refresh();
    }, 0);

    return () => {
      window.clearTimeout(initialRefreshId);
      requestIdRef.current += 1;
      abortRef.current?.abort();
    };
  }, [refresh]);

  return {
    health,
    database,
    isRefreshing,
    lastVerified,
    announcement,
    refresh,
  };
}
