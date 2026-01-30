// Comprehensive logging system for AI Voice Interview Platform

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'critical';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  message: string;
  component?: string;
  userId?: string;
  sessionId: string;
  metadata?: Record<string, any>;
  stack?: string;
  userAgent?: string;
  url?: string;
  source: 'client' | 'server';
  category: 'auth' | 'resume' | 'gemini' | 'vapi' | 'ui' | 'api' | 'database' | 'system';
}

export interface PerformanceMetric {
  id: string;
  timestamp: string;
  name: string;
  duration: number;
  userId?: string;
  sessionId: string;
  metadata?: Record<string, any>;
}

class Logger {
  private sessionId: string;
  private isClient: boolean;
  private buffer: LogEntry[] = [];
  private performanceBuffer: PerformanceMetric[] = [];

  constructor() {
    this.sessionId = this.generateSessionId();
    this.isClient = typeof window !== 'undefined';
    
    if (this.isClient) {
      this.setupClientLogging();
    }
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private setupClientLogging() {
    // Global error handler
    window.addEventListener('error', (event) => {
      this.error('Uncaught JavaScript Error', 'system', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error?.toString(),
        stack: event.error?.stack,
      });
    });

    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      this.error('Unhandled Promise Rejection', 'system', {
        reason: event.reason?.toString(),
        stack: event.reason?.stack,
      });
    });

    // Performance observer for critical metrics
    if ('PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            if (entry.entryType === 'navigation') {
              this.performance('page-load', entry.duration, {
                loadType: entry.type,
                redirectCount: entry.redirectCount,
                transferSize: entry.transferSize,
              });
            }
          });
        });
        observer.observe({ entryTypes: ['navigation'] });
      } catch (e) {
        // Performance observer not supported
      }
    }

    // Periodically flush logs to server
    setInterval(() => {
      this.flushLogs();
    }, 10000); // Every 10 seconds

    // Flush on page unload
    window.addEventListener('beforeunload', () => {
      this.flushLogs(true);
    });
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    category: LogEntry['category'],
    metadata?: Record<string, any>,
    component?: string
  ): LogEntry {
    const entry: LogEntry = {
      id: `${this.sessionId}-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
      level,
      message,
      component,
      sessionId: this.sessionId,
      metadata,
      source: this.isClient ? 'client' : 'server',
      category,
    };

    if (this.isClient) {
      entry.userAgent = navigator.userAgent;
      entry.url = window.location.href;
    }

    // Add stack trace for errors
    if (level === 'error' || level === 'critical') {
      entry.stack = new Error().stack;
    }

    return entry;
  }

  // Public logging methods
  debug(message: string, category: LogEntry['category'], metadata?: Record<string, any>, component?: string) {
    const entry = this.createLogEntry('debug', message, category, metadata, component);
    this.addToBuffer(entry);
    
    if (process.env.NODE_ENV === 'development') {
      console.debug(`[${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    }
  }

  info(message: string, category: LogEntry['category'], metadata?: Record<string, any>, component?: string) {
    const entry = this.createLogEntry('info', message, category, metadata, component);
    this.addToBuffer(entry);
    
    if (process.env.NODE_ENV === 'development') {
      console.info(`[${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    }
  }

  warn(message: string, category: LogEntry['category'], metadata?: Record<string, any>, component?: string) {
    const entry = this.createLogEntry('warn', message, category, metadata, component);
    this.addToBuffer(entry);
    
    console.warn(`[${category}${component ? `:${component}` : ''}] ${message}`, metadata);
  }

  error(message: string, category: LogEntry['category'], metadata?: Record<string, any>, component?: string) {
    const entry = this.createLogEntry('error', message, category, metadata, component);
    this.addToBuffer(entry);
    
    console.error(`[${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    
    // Immediately flush critical errors
    this.flushLogs();
  }

  critical(message: string, category: LogEntry['category'], metadata?: Record<string, any>, component?: string) {
    const entry = this.createLogEntry('critical', message, category, metadata, component);
    this.addToBuffer(entry);
    
    console.error(`[CRITICAL][${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    
    // Immediately flush critical errors
    this.flushLogs();
  }

  // Performance logging
  performance(name: string, duration: number, metadata?: Record<string, any>) {
    const metric: PerformanceMetric = {
      id: `perf-${this.sessionId}-${Date.now()}`,
      timestamp: new Date().toISOString(),
      name,
      duration,
      sessionId: this.sessionId,
      metadata,
    };

    this.performanceBuffer.push(metric);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`[PERF] ${name}: ${duration}ms`, metadata);
    }
  }

  // Timer utility for measuring performance
  startTimer(name: string): () => void {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      this.performance(name, duration);
      return duration;
    };
  }

  // Authentication logging helpers
  authLogin(userId: string, metadata?: Record<string, any>) {
    this.info('User login successful', 'auth', { userId, ...metadata }, 'AuthForm');
  }

  authLogout(userId: string, metadata?: Record<string, any>) {
    this.info('User logout', 'auth', { userId, ...metadata }, 'AuthForm');
  }

  authError(error: string, metadata?: Record<string, any>) {
    this.error('Authentication error', 'auth', { error, ...metadata }, 'AuthForm');
  }

  // Resume logging helpers
  resumeParseStart(metadata?: Record<string, any>) {
    this.info('Resume parsing started', 'resume', metadata, 'ResumeUploader');
  }

  resumeParseSuccess(resumeData: any, duration: number) {
    this.info('Resume parsing successful', 'resume', {
      fullName: resumeData.fullName,
      skillsCount: resumeData.skills?.length || 0,
      experienceCount: resumeData.experience?.length || 0,
      projectsCount: resumeData.projects?.length || 0,
      processingTime: duration,
    }, 'ResumeUploader');
    this.performance('resume-parse', duration);
  }

  resumeParseError(error: string, metadata?: Record<string, any>) {
    this.error('Resume parsing failed', 'resume', { error, ...metadata }, 'ResumeUploader');
  }

  // Gemini AI logging helpers
  geminiRequest(prompt: string, metadata?: Record<string, any>) {
    this.debug('Gemini API request', 'gemini', {
      promptLength: prompt.length,
      ...metadata,
    }, 'GeminiService');
  }

  geminiResponse(responseLength: number, duration: number, metadata?: Record<string, any>) {
    this.info('Gemini API response', 'gemini', {
      responseLength,
      processingTime: duration,
      ...metadata,
    }, 'GeminiService');
    this.performance('gemini-api', duration);
  }

  geminiError(error: string, metadata?: Record<string, any>) {
    this.error('Gemini API error', 'gemini', { error, ...metadata }, 'GeminiService');
  }

  // Database logging helpers
  dbQuery(operation: string, collection: string, metadata?: Record<string, any>) {
    this.debug(`Database ${operation}`, 'database', { collection, ...metadata }, 'FirestoreService');
  }

  dbError(operation: string, collection: string, error: string, metadata?: Record<string, any>) {
    this.error(`Database ${operation} failed`, 'database', { collection, error, ...metadata }, 'FirestoreService');
  }

  private addToBuffer(entry: LogEntry) {
    // Add user ID if available
    if (this.isClient && window.__USER_ID__) {
      entry.userId = window.__USER_ID__;
    }

    this.buffer.push(entry);

    // Flush buffer if it gets too large
    if (this.buffer.length > 50) {
      this.flushLogs();
    }
  }

  private async flushLogs(isSync = false) {
    if (this.buffer.length === 0 && this.performanceBuffer.length === 0) {
      return;
    }

    const logs = [...this.buffer];
    const metrics = [...this.performanceBuffer];
    
    this.buffer = [];
    this.performanceBuffer = [];

    try {
      if (isSync && navigator.sendBeacon) {
        // Use sendBeacon for synchronous sending during page unload
        navigator.sendBeacon(
          '/api/logs',
          JSON.stringify({ logs, metrics })
        );
      } else {
        // Regular async fetch
        await fetch('/api/logs', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ logs, metrics }),
        });
      }
    } catch (error) {
      // If sending fails, put logs back in buffer
      this.buffer.unshift(...logs);
      this.performanceBuffer.unshift(...metrics);
      
      console.error('Failed to send logs to server:', error);
    }
  }

  // Get session info for debugging
  getSessionInfo() {
    return {
      sessionId: this.sessionId,
      isClient: this.isClient,
      bufferSize: this.buffer.length,
      performanceBufferSize: this.performanceBuffer.length,
    };
  }
}

// Export singleton instance
export const logger = new Logger();

// Add user ID to global scope for client-side logging
if (typeof window !== 'undefined') {
  (window as any).__setLoggerUserId__ = (userId: string) => {
    (window as any).__USER_ID__ = userId;
  };
}