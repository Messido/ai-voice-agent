"use client";

import { useEffect, useRef, useCallback } from 'react';
import { useLogger } from './useLogger';

interface UsePerformanceMonitorOptions {
  componentName: string;
  trackRenders?: boolean;
  trackNetworkRequests?: boolean;
}

export function usePerformanceMonitor(options: UsePerformanceMonitorOptions) {
  const { componentName, trackRenders = true, trackNetworkRequests = true } = options;
  const { startTimer, info } = useLogger({ 
    componentName, 
    category: 'ui' 
  });

  const renderCount = useRef(0);
  const mountTime = useRef<number>(0);
  const lastRenderTime = useRef<number>(0);

  // Helper function to get current time (with fallback for SSR)
  const getCurrentTime = useCallback(() => {
    if (typeof window !== 'undefined' && window.performance && window.performance.now) {
      return window.performance.now();
    }
    return Date.now();
  }, []);

  // Track component mount time
  useEffect(() => {
    mountTime.current = getCurrentTime();
    
    info(`Component ${componentName} mounted`, {
      mountTime: mountTime.current,
      timestamp: new Date().toISOString(),
    });

    return () => {
      const totalLifetime = getCurrentTime() - mountTime.current;
      info(`Component ${componentName} unmounted`, {
        totalLifetime,
        totalRenders: renderCount.current,
        timestamp: new Date().toISOString(),
      });
    };
  }, [componentName, info, getCurrentTime]);

  // Track renders
  useEffect(() => {
    if (trackRenders) {
      renderCount.current += 1;
      const now = getCurrentTime();
      const timeSinceLastRender = renderCount.current > 1 ? now - lastRenderTime.current : 0;
      lastRenderTime.current = now;

      if (renderCount.current === 1) {
        const timeToFirstRender = now - mountTime.current;
        info(`First render completed in ${timeToFirstRender}ms`, {
          renderCount: renderCount.current,
          timeToFirstRender,
          component: componentName,
        });
      } else if (timeSinceLastRender > 100) {
        // Log slow renders (> 100ms since last render)
        info(`Slow render detected in ${componentName}`, {
          renderCount: renderCount.current,
          timeSinceLastRender,
          timestamp: new Date().toISOString(),
        });
      }
    }
  });

  // Network request monitoring
  const trackApiCall = useCallback(<T>(
    apiName: string,
    request: () => Promise<T>
  ): Promise<T> => {
    const startTime = getCurrentTime();
    
    info(`Starting API call: ${apiName}`, {
      componentName,
      apiName,
      startTime,
    });

    return request()
      .then((result) => {
        const duration = getCurrentTime() - startTime;
        info(`API call completed: ${apiName} (${duration}ms)`, {
          componentName,
          success: true,
          responseReceived: true,
        });
        
        info(`API call successful: ${apiName}`, {
          componentName,
          apiName,
          duration,
          success: true,
        });
        
        return result;
      })
      .catch((error) => {
        const duration = getCurrentTime() - startTime;
        info(`API call completed: ${apiName} (${duration}ms)`, {
          componentName,
          success: false,
          error: error.message,
        });
        
        info(`API call failed: ${apiName}`, {
          componentName,
          apiName,
          duration,
          success: false,
          error: error.message,
        });
        
        throw error;
      });
  }, [componentName, info, getCurrentTime]);

  // Component interaction timing
  const trackInteraction = useCallback((interactionName: string) => {
    const startTime = getCurrentTime();
    
    return {
      end: (metadata?: Record<string, any>) => {
        const duration = getCurrentTime() - startTime;
        info(`Interaction completed: ${interactionName} (${duration}ms)`, {
          componentName,
          interactionName,
          ...metadata,
        });
        
        info(`User interaction: ${interactionName}`, {
          componentName,
          interactionName,
          duration,
          ...metadata,
        });
      }
    };
  }, [componentName, info, getCurrentTime]);

  // Memory usage monitoring (where supported)
  const checkMemoryUsage = useCallback(() => {
    if (typeof window !== 'undefined' && window.performance && 'memory' in window.performance) {
      const memory = (window.performance as any).memory;
      info(`Memory usage check for ${componentName}`, {
        componentName,
        usedJSHeapSize: memory.usedJSHeapSize,
        totalJSHeapSize: memory.totalJSHeapSize,
        jsHeapSizeLimit: memory.jsHeapSizeLimit,
        renderCount: renderCount.current,
      });
      
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit,
      };
    }
    return null;
  }, [componentName, info]);

  // Performance insights
  const getPerformanceInsights = useCallback(() => {
    const currentTime = getCurrentTime();
    const lifetime = currentTime - mountTime.current;
    const avgRenderTime = renderCount.current > 0 ? lifetime / renderCount.current : 0;

    return {
      componentName,
      lifetime,
      renderCount: renderCount.current,
      avgRenderTime,
      mountTime: mountTime.current,
      memoryUsage: checkMemoryUsage(),
    };
  }, [componentName, checkMemoryUsage, getCurrentTime]);

  // Long task detection
  useEffect(() => {
    if (typeof window !== 'undefined' && 'PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            if (entry.entryType === 'longtask') {
              info(`Long task detected`, {
                componentName,
                duration: entry.duration,
                startTime: entry.startTime,
                name: entry.name,
              });
            }
          });
        });

        observer.observe({ entryTypes: ['longtask'] });

        return () => {
          observer.disconnect();
        };
      } catch (e) {
        // Long task observer not supported
      }
    }
  }, [componentName, info]);

  return {
    // API monitoring
    trackApiCall,
    
    // Interaction monitoring
    trackInteraction,
    
    // Memory monitoring
    checkMemoryUsage,
    
    // Performance insights
    getPerformanceInsights,
    
    // Component metrics
    get renderCount() {
      return renderCount.current;
    },
    
    get lifetime() {
      return getCurrentTime() - mountTime.current;
    },
  };
}