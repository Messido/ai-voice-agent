"use client";

import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { logger } from '@/lib/logger';
import type { LogLevel, LogEntry } from '@/lib/logger';

interface UseLoggerOptions {
  componentName?: string;
  category?: LogEntry['category'];
}

export function useLogger(options: UseLoggerOptions = {}) {
  const { user } = useAuth();
  const { componentName, category = 'ui' } = options;
  const mountedRef = useRef(false);

  // Set user ID for logging when user changes
  useEffect(() => {
    if (user?.id && typeof window !== 'undefined') {
      (window as any).__setLoggerUserId__?.(user.id);
    }
  }, [user?.id]);

  // Component lifecycle logging
  useEffect(() => {
    if (componentName && !mountedRef.current) {
      logger.debug(`Component ${componentName} mounted`, category, {
        userId: user?.id,
        timestamp: new Date().toISOString(),
      }, componentName);
      
      mountedRef.current = true;

      return () => {
        logger.debug(`Component ${componentName} unmounted`, category, {
          userId: user?.id,
          timestamp: new Date().toISOString(),
        }, componentName);
      };
    }
  }, [componentName, category, user?.id]);

  // Logging methods with component context
  const logMethods = {
    debug: useCallback((message: string, metadata?: Record<string, any>) => {
      logger.debug(message, category, {
        userId: user?.id,
        ...metadata,
      }, componentName);
    }, [category, componentName, user?.id]),

    info: useCallback((message: string, metadata?: Record<string, any>) => {
      logger.info(message, category, {
        userId: user?.id,
        ...metadata,
      }, componentName);
    }, [category, componentName, user?.id]),

    warn: useCallback((message: string, metadata?: Record<string, any>) => {
      logger.warn(message, category, {
        userId: user?.id,
        ...metadata,
      }, componentName);
    }, [category, componentName, user?.id]),

    error: useCallback((message: string, metadata?: Record<string, any>) => {
      logger.error(message, category, {
        userId: user?.id,
        ...metadata,
      }, componentName);
    }, [category, componentName, user?.id]),

    critical: useCallback((message: string, metadata?: Record<string, any>) => {
      logger.critical(message, category, {
        userId: user?.id,
        ...metadata,
      }, componentName);
    }, [category, componentName, user?.id]),
  };

  // Performance measurement
  const startTimer = useCallback((operationName: string) => {
    return logger.startTimer(`${componentName || 'Component'}: ${operationName}`);
  }, [componentName]);

  // User action logging helpers
  const logUserAction = useCallback((action: string, metadata?: Record<string, any>) => {
    logger.info(`User action: ${action}`, 'ui', {
      userId: user?.id,
      action,
      ...metadata,
    }, componentName);
  }, [componentName, user?.id]);

  // API call logging helpers
  const logApiCall = useCallback(async <T>(
    apiName: string,
    apiCall: () => Promise<T>
  ): Promise<T> => {
    const endTimer = startTimer(`API call: ${apiName}`);
    
    logMethods.debug(`Starting API call: ${apiName}`, { apiName });
    
    try {
      const result = await apiCall();
      const duration = endTimer();
      
      logMethods.info(`API call successful: ${apiName}`, { 
        apiName, 
        duration,
        success: true,
      });
      
      return result;
    } catch (error: any) {
      const duration = endTimer();
      
      logMethods.error(`API call failed: ${apiName}`, { 
        apiName, 
        duration,
        success: false,
        error: error.message,
        stack: error.stack,
      });
      
      throw error;
    }
  }, [logMethods, startTimer]);

  // Form submission logging
  const logFormSubmission = useCallback((formName: string, success: boolean, metadata?: Record<string, any>) => {
    const level: LogLevel = success ? 'info' : 'error';
    const message = `Form submission ${success ? 'successful' : 'failed'}: ${formName}`;
    
    logMethods[level](message, {
      formName,
      success,
      ...metadata,
    });
  }, [logMethods]);

  // Navigation logging
  const logNavigation = useCallback((from: string, to: string, metadata?: Record<string, any>) => {
    logger.info('User navigation', 'ui', {
      userId: user?.id,
      from,
      to,
      ...metadata,
    }, componentName);
  }, [componentName, user?.id]);

  // Error logging with automatic retry tracking
  const logErrorWithRetry = useCallback((error: Error, context: string, retryCount: number = 0) => {
    logMethods.error(`Error in ${context}${retryCount > 0 ? ` (retry ${retryCount})` : ''}`, {
      context,
      retryCount,
      errorMessage: error.message,
      errorStack: error.stack,
      timestamp: new Date().toISOString(),
    });
  }, [logMethods]);

  return {
    // Basic logging methods
    ...logMethods,
    
    // Performance measurement
    startTimer,
    
    // Specialized logging helpers
    logUserAction,
    logApiCall,
    logFormSubmission,
    logNavigation,
    logErrorWithRetry,
    
    // Session information
    getSessionInfo: logger.getSessionInfo.bind(logger),
  };
}