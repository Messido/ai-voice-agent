import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/firebase/admin';
import type { LogEntry, PerformanceMetric } from '@/lib/logger';

export async function POST(request: NextRequest) {
  try {
    const { logs, metrics }: { logs: LogEntry[]; metrics: PerformanceMetric[] } = await request.json();

    if (!Array.isArray(logs) && !Array.isArray(metrics)) {
      return NextResponse.json(
        { success: false, message: 'Invalid payload format' },
        { status: 400 }
      );
    }

    const batch = db.batch();
    let batchOperations = 0;

    // Process log entries
    if (Array.isArray(logs)) {
      for (const log of logs) {
        // Validate log entry structure
        if (!log.id || !log.timestamp || !log.level || !log.message) {
          continue; // Skip invalid entries
        }

        // Add IP and additional server-side metadata
        const enhancedLog: LogEntry & { ip?: string; serverTimestamp: string } = {
          ...log,
          ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
          serverTimestamp: new Date().toISOString(),
        };

        const logRef = db.collection('logs').doc(log.id);
        batch.set(logRef, enhancedLog);
        batchOperations++;

        // Firestore batch limit is 500 operations
        if (batchOperations >= 450) {
          await batch.commit();
          const newBatch = db.batch();
          batchOperations = 0;
        }
      }
    }

    // Process performance metrics
    if (Array.isArray(metrics)) {
      for (const metric of metrics) {
        if (!metric.id || !metric.timestamp || !metric.name) {
          continue; // Skip invalid entries
        }

        const enhancedMetric: PerformanceMetric & { serverTimestamp: string } = {
          ...metric,
          serverTimestamp: new Date().toISOString(),
        };

        const metricRef = db.collection('performance_metrics').doc(metric.id);
        batch.set(metricRef, enhancedMetric);
        batchOperations++;

        if (batchOperations >= 450) {
          await batch.commit();
          const newBatch = db.batch();
          batchOperations = 0;
        }
      }
    }

    // Commit remaining operations
    if (batchOperations > 0) {
      await batch.commit();
    }

    // Log the logging operation itself (meta!)
    if (logs.length > 0 || metrics.length > 0) {
      const metaLogRef = db.collection('logs').doc();
      await metaLogRef.set({
        id: metaLogRef.id,
        timestamp: new Date().toISOString(),
        level: 'debug',
        message: `Processed ${logs.length} logs and ${metrics.length} metrics`,
        category: 'system',
        source: 'server',
        sessionId: logs[0]?.sessionId || metrics[0]?.sessionId || 'unknown',
        metadata: {
          logCount: logs.length,
          metricCount: metrics.length,
          ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
        },
        component: 'LoggingAPI',
        serverTimestamp: new Date().toISOString(),
      });
    }

    return NextResponse.json({
      success: true,
      processed: {
        logs: logs.length,
        metrics: metrics.length,
      },
    });

  } catch (error: any) {
    console.error('Logging API error:', error);

    // Try to log this error to Firestore
    try {
      await db.collection('logs').add({
        id: `logging-error-${Date.now()}`,
        timestamp: new Date().toISOString(),
        level: 'critical',
        message: 'Logging API encountered an error',
        category: 'system',
        source: 'server',
        sessionId: 'logging-api',
        metadata: {
          error: error.message,
          stack: error.stack,
        },
        component: 'LoggingAPI',
        serverTimestamp: new Date().toISOString(),
      });
    } catch (metaError) {
      console.error('Failed to log logging error:', metaError);
    }

    return NextResponse.json(
      { success: false, message: 'Failed to process logs' },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve logs for dashboard
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const level = searchParams.get('level');
    const category = searchParams.get('category');
    const limit = parseInt(searchParams.get('limit') || '500');
    const userId = searchParams.get('userId');
    const sessionId = searchParams.get('sessionId');
    const component = searchParams.get('component');
    const source = searchParams.get('source');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    // Build query with proper ordering for dashboard
    let query = db.collection('logs').orderBy('serverTimestamp', 'desc');

    // Apply filters
    if (level) {
      query = query.where('level', '==', level);
    }
    if (category) {
      query = query.where('category', '==', category);
    }
    if (userId) {
      query = query.where('userId', '==', userId);
    }
    if (sessionId) {
      query = query.where('sessionId', '==', sessionId);
    }
    if (component) {
      query = query.where('component', '==', component);
    }
    if (source) {
      query = query.where('source', '==', source);
    }
    
    // Date range filtering
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      query = query.where('serverTimestamp', '>=', fromDate.toISOString());
    }
    if (dateTo) {
      const toDate = new Date(dateTo + 'T23:59:59');
      query = query.where('serverTimestamp', '<=', toDate.toISOString());
    }

    // Apply limit with safety bounds
    const safeLimit = Math.min(Math.max(limit, 1), 1000);
    query = query.limit(safeLimit);

    const snapshot = await query.get();
    const logs = snapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id, // Ensure ID is included
    }));

    // Also fetch performance metrics for dashboard stats
    const metricsQuery = db.collection('performance_metrics')
      .orderBy('serverTimestamp', 'desc')
      .limit(100);
    
    const metricsSnapshot = await metricsQuery.get();
    const metrics = metricsSnapshot.docs.map(doc => doc.data());

    return NextResponse.json({
      success: true,
      logs,
      metrics,
      count: logs.length,
      totalAvailable: snapshot.size,
      filters: {
        level,
        category,
        userId,
        sessionId,
        component,
        source,
        dateFrom,
        dateTo,
      },
    });

  } catch (error: any) {
    console.error('Failed to retrieve logs:', error);
    
    // Log this error for monitoring
    try {
      await db.collection('logs').add({
        id: `logs-api-error-${Date.now()}`,
        timestamp: new Date().toISOString(),
        serverTimestamp: new Date().toISOString(),
        level: 'error',
        message: 'Logs API GET endpoint error',
        category: 'system',
        source: 'server',
        sessionId: 'logs-api',
        metadata: {
          error: error.message,
          stack: error.stack,
          url: request.url,
          userAgent: request.headers.get('user-agent') || 'unknown',
        },
        component: 'LogsAPI',
      });
    } catch (logError) {
      console.error('Failed to log logs API error:', logError);
    }

    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to retrieve logs',
        error: error.message 
      },
      { status: 500 }
    );
  }
}