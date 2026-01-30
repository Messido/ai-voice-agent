// Server-side logging utilities
import { db } from '@/firebase/admin';
import type { LogEntry, LogLevel } from './index';

class ServerLogger {
  private sessionId: string;

  constructor() {
    this.sessionId = `server-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private async logToFirestore(entry: LogEntry): Promise<void> {
    try {
      await db.collection('logs').doc(entry.id).set({
        ...entry,
        serverTimestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Failed to write log to Firestore:', error);
    }
  }

  private createLogEntry(
    level: LogLevel,
    message: string,
    category: LogEntry['category'],
    metadata?: Record<string, any>,
    component?: string,
    userId?: string
  ): LogEntry {
    return {
      id: `server-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      timestamp: new Date().toISOString(),
      level,
      message,
      component,
      userId,
      sessionId: this.sessionId,
      metadata,
      source: 'server',
      category,
      stack: level === 'error' || level === 'critical' ? new Error().stack : undefined,
    };
  }

  async debug(
    message: string, 
    category: LogEntry['category'], 
    metadata?: Record<string, any>, 
    component?: string,
    userId?: string
  ) {
    const entry = this.createLogEntry('debug', message, category, metadata, component, userId);
    
    if (process.env.NODE_ENV === 'development') {
      console.debug(`[SERVER][${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    }
    
    await this.logToFirestore(entry);
  }

  async info(
    message: string, 
    category: LogEntry['category'], 
    metadata?: Record<string, any>, 
    component?: string,
    userId?: string
  ) {
    const entry = this.createLogEntry('info', message, category, metadata, component, userId);
    
    if (process.env.NODE_ENV === 'development') {
      console.info(`[SERVER][${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    }
    
    await this.logToFirestore(entry);
  }

  async warn(
    message: string, 
    category: LogEntry['category'], 
    metadata?: Record<string, any>, 
    component?: string,
    userId?: string
  ) {
    const entry = this.createLogEntry('warn', message, category, metadata, component, userId);
    
    console.warn(`[SERVER][${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    
    await this.logToFirestore(entry);
  }

  async error(
    message: string, 
    category: LogEntry['category'], 
    metadata?: Record<string, any>, 
    component?: string,
    userId?: string
  ) {
    const entry = this.createLogEntry('error', message, category, metadata, component, userId);
    
    console.error(`[SERVER][${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    
    await this.logToFirestore(entry);
  }

  async critical(
    message: string, 
    category: LogEntry['category'], 
    metadata?: Record<string, any>, 
    component?: string,
    userId?: string
  ) {
    const entry = this.createLogEntry('critical', message, category, metadata, component, userId);
    
    console.error(`[SERVER][CRITICAL][${category}${component ? `:${component}` : ''}] ${message}`, metadata);
    
    await this.logToFirestore(entry);
  }

  // Specific logging methods for server actions
  async authAction(action: string, success: boolean, metadata?: Record<string, any>, userId?: string) {
    const level = success ? 'info' : 'error';
    const message = `Auth action: ${action} ${success ? 'succeeded' : 'failed'}`;
    
    const entry = this.createLogEntry(level, message, 'auth', metadata, 'ServerAction', userId);
    
    console.log(`[SERVER][AUTH] ${message}`, metadata);
    await this.logToFirestore(entry);
  }

  async apiCall(endpoint: string, method: string, statusCode: number, duration: number, metadata?: Record<string, any>) {
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
    const message = `${method} ${endpoint} - ${statusCode} (${duration}ms)`;
    
    const entry = this.createLogEntry(level, message, 'api', {
      endpoint,
      method,
      statusCode,
      duration,
      ...metadata,
    }, 'APIRoute');
    
    console.log(`[SERVER][API] ${message}`, metadata);
    await this.logToFirestore(entry);
  }

  async dbOperation(operation: string, collection: string, success: boolean, duration?: number, metadata?: Record<string, any>, userId?: string) {
    const level = success ? 'debug' : 'error';
    const message = `Firestore ${operation} on ${collection} ${success ? 'succeeded' : 'failed'}${duration ? ` (${duration}ms)` : ''}`;
    
    const entry = this.createLogEntry(level, message, 'database', {
      operation,
      collection,
      duration,
      ...metadata,
    }, 'FirestoreDB', userId);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`[SERVER][DB] ${message}`, metadata);
    }
    
    await this.logToFirestore(entry);
  }

  async geminiCall(operation: string, success: boolean, duration?: number, metadata?: Record<string, any>, userId?: string) {
    const level = success ? 'info' : 'error';
    const message = `Gemini ${operation} ${success ? 'succeeded' : 'failed'}${duration ? ` (${duration}ms)` : ''}`;
    
    const entry = this.createLogEntry(level, message, 'gemini', {
      operation,
      duration,
      ...metadata,
    }, 'GeminiService', userId);
    
    console.log(`[SERVER][GEMINI] ${message}`, metadata);
    await this.logToFirestore(entry);
  }

  // Performance timing wrapper
  async withTiming<T>(
    operation: string,
    category: LogEntry['category'],
    fn: () => Promise<T>,
    component?: string,
    userId?: string
  ): Promise<T> {
    const start = Date.now();
    let success = false;
    let error: any = null;

    try {
      const result = await fn();
      success = true;
      return result;
    } catch (err) {
      error = err;
      throw err;
    } finally {
      const duration = Date.now() - start;
      
      const level = success ? 'info' : 'error';
      const message = `Operation ${operation} ${success ? 'completed' : 'failed'} (${duration}ms)`;
      
      const entry = this.createLogEntry(level, message, category, {
        operation,
        duration,
        success,
        error: error?.message,
      }, component, userId);
      
      console.log(`[SERVER][TIMING] ${message}`);
      await this.logToFirestore(entry);
    }
  }
}

// Export singleton instance
export const serverLogger = new ServerLogger();