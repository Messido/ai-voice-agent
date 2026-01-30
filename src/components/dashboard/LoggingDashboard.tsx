"use client";

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useLogger } from '@/hooks/useLogger';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Search,
  Filter,
  RefreshCw,
  Download,
  Clock,
  User,
  Component,
  AlertTriangle,
  Info,
  AlertCircle,
  XCircle,
  Zap,
  ChevronDown,
  ChevronUp,
  Calendar,
  Eye,
  EyeOff,
} from 'lucide-react';
import type { 
  LogEntry, 
  PerformanceMetric,
  LogEntryWithPerformance,
  LogFilterState,
  PerformanceStats,
  LogsApiResponse 
} from '@/types';

const LOG_LEVEL_CONFIG = {
  debug: { 
    color: 'bg-gray-100 text-gray-800 border-gray-300',
    icon: Eye,
    priority: 0
  },
  info: { 
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: Info,
    priority: 1
  },
  warn: { 
    color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: AlertTriangle,
    priority: 2
  },
  error: { 
    color: 'bg-red-100 text-red-800 border-red-300',
    icon: AlertCircle,
    priority: 3
  },
  critical: { 
    color: 'bg-red-200 text-red-900 border-red-400 font-bold',
    icon: XCircle,
    priority: 4
  }
};

const CATEGORY_COLORS = {
  auth: 'bg-purple-100 text-purple-800',
  resume: 'bg-green-100 text-green-800',
  gemini: 'bg-indigo-100 text-indigo-800',
  vapi: 'bg-pink-100 text-pink-800',
  ui: 'bg-blue-100 text-blue-800',
  api: 'bg-orange-100 text-orange-800',
  database: 'bg-teal-100 text-teal-800',
  system: 'bg-gray-100 text-gray-800',
};

export const LoggingDashboard: React.FC = () => {
  const logger = useLogger({ componentName: 'LoggingDashboard', category: 'ui' });
  
  // State management
  const [logs, setLogs] = useState<LogEntryWithPerformance[]>([]);
  const [performanceStats, setPerformanceStats] = useState<PerformanceStats>({
    averageLoadTime: 0,
    totalRequests: 0,
    errorRate: 0,
    activeUsers: 0,
  });
  const [filters, setFilters] = useState<LogFilterState>({
    search: '',
    level: '',
    category: '',
    userId: '',
    component: '',
    dateFrom: '',
    dateTo: '',
    source: '',
  });
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isAutoRefresh, setIsAutoRefresh] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  // Fetch logs from API
  const fetchLogs = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams();
      
      if (filters.level) queryParams.append('level', filters.level);
      if (filters.category) queryParams.append('category', filters.category);
      if (filters.userId) queryParams.append('userId', filters.userId);
      if (filters.component) queryParams.append('component', filters.component);
      if (filters.source) queryParams.append('source', filters.source);
      if (filters.dateFrom) queryParams.append('dateFrom', filters.dateFrom);
      if (filters.dateTo) queryParams.append('dateTo', filters.dateTo);
      queryParams.append('limit', '500');

      const response = await fetch(`/api/logs?${queryParams}`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success) {
        setLogs(data.logs || []);
        // Use actual performance metrics from API if available
        if (data.metrics && data.metrics.length > 0) {
          calculatePerformanceStatsFromMetrics(data.metrics, data.logs || []);
        } else {
          calculatePerformanceStats(data.logs || []);
        }
        setLastRefresh(new Date());
        logger.info('Successfully fetched logs', { 
          logCount: data.logs?.length || 0,
          metricsCount: data.metrics?.length || 0
        });
      } else {
        throw new Error(data.message || 'Failed to fetch logs');
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to fetch logs';
      setError(errorMessage);
      logger.error('Error fetching logs', { error: errorMessage, stack: err.stack });
    } finally {
      setIsLoading(false);
    }
  }, [filters, logger]);

  // Calculate performance statistics from performance metrics
  const calculatePerformanceStatsFromMetrics = (metrics: PerformanceMetric[], logData: LogEntry[]) => {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    
    const recentMetrics = metrics.filter(metric => 
      new Date(metric.timestamp).getTime() > oneHourAgo
    );

    const recentLogs = logData.filter(log => 
      new Date(log.timestamp).getTime() > oneHourAgo
    );

    // Calculate average load time from performance metrics
    const averageLoadTime = recentMetrics.length > 0 
      ? recentMetrics.reduce((sum, metric) => sum + metric.duration, 0) / recentMetrics.length 
      : 0;

    const totalRequests = recentLogs.filter(log => 
      log.category === 'api' || log.category === 'database'
    ).length;

    const errors = recentLogs.filter(log => 
      log.level === 'error' || log.level === 'critical'
    ).length;

    const uniqueUsers = new Set(
      recentLogs.filter(log => log.userId).map(log => log.userId)
    ).size;

    setPerformanceStats({
      averageLoadTime: Math.round(averageLoadTime),
      totalRequests,
      errorRate: totalRequests > 0 ? (errors / totalRequests) * 100 : 0,
      activeUsers: uniqueUsers,
    });
  };

  // Calculate performance statistics from logs (fallback)
  const calculatePerformanceStats = (logData: LogEntry[]) => {
    const now = Date.now();
    const oneHourAgo = now - 60 * 60 * 1000;
    
    const recentLogs = logData.filter(log => 
      new Date(log.timestamp).getTime() > oneHourAgo
    );

    const totalRequests = recentLogs.filter(log => 
      log.category === 'api' || log.category === 'database'
    ).length;

    const errors = recentLogs.filter(log => 
      log.level === 'error' || log.level === 'critical'
    ).length;

    const uniqueUsers = new Set(
      recentLogs.filter(log => log.userId).map(log => log.userId)
    ).size;

    // Calculate average load time from performance metadata in logs
    const loadTimes = recentLogs
      .filter(log => log.metadata?.processingTime || log.metadata?.duration)
      .map(log => log.metadata?.processingTime || log.metadata?.duration)
      .filter(time => typeof time === 'number');

    const averageLoadTime = loadTimes.length > 0 
      ? loadTimes.reduce((sum, time) => sum + time, 0) / loadTimes.length 
      : 0;

    setPerformanceStats({
      averageLoadTime: Math.round(averageLoadTime),
      totalRequests,
      errorRate: totalRequests > 0 ? (errors / totalRequests) * 100 : 0,
      activeUsers: uniqueUsers,
    });
  };

  // Filter logs based on current filters
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = !filters.search || 
        log.message.toLowerCase().includes(filters.search.toLowerCase()) ||
        log.component?.toLowerCase().includes(filters.search.toLowerCase()) ||
        log.userId?.toLowerCase().includes(filters.search.toLowerCase()) ||
        JSON.stringify(log.metadata || {}).toLowerCase().includes(filters.search.toLowerCase());

      const matchesLevel = !filters.level || log.level === filters.level;
      const matchesCategory = !filters.category || log.category === filters.category;
      const matchesUserId = !filters.userId || log.userId === filters.userId;
      const matchesComponent = !filters.component || log.component === filters.component;
      const matchesSource = !filters.source || log.source === filters.source;

      const logDate = new Date(log.timestamp);
      const matchesDateFrom = !filters.dateFrom || logDate >= new Date(filters.dateFrom);
      const matchesDateTo = !filters.dateTo || logDate <= new Date(filters.dateTo + 'T23:59:59');

      return matchesSearch && matchesLevel && matchesCategory && matchesUserId && 
             matchesComponent && matchesSource && matchesDateFrom && matchesDateTo;
    }).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [logs, filters]);

  // Handle filter changes
  const handleFilterChange = (key: keyof LogFilterState, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  // Handle log expansion
  const toggleLogExpansion = (logId: string) => {
    setExpandedLogs(prev => {
      const newSet = new Set(prev);
      if (newSet.has(logId)) {
        newSet.delete(logId);
      } else {
        newSet.add(logId);
      }
      return newSet;
    });
  };

  // Export logs functionality
  const exportLogs = useCallback(() => {
    try {
      const dataStr = JSON.stringify(filteredLogs, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `logs-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      logger.info('Logs exported successfully', { count: filteredLogs.length });
    } catch (err: any) {
      logger.error('Error exporting logs', { error: err.message });
      setError('Failed to export logs');
    }
  }, [filteredLogs, logger]);

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      search: '',
      level: '',
      category: '',
      userId: '',
      component: '',
      dateFrom: '',
      dateTo: '',
      source: '',
    });
  };

  // Auto-refresh effect
  useEffect(() => {
    if (isAutoRefresh) {
      const interval = setInterval(fetchLogs, 10000); // Refresh every 10 seconds
      return () => clearInterval(interval);
    }
  }, [isAutoRefresh, fetchLogs]);

  // Initial fetch
  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  // Log component lifecycle
  useEffect(() => {
    logger.info('LoggingDashboard mounted');
    return () => {
      logger.info('LoggingDashboard unmounted');
    };
  }, [logger]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">System Logs Dashboard</h1>
        <p className="text-gray-600">
          Monitor application logs, performance metrics, and system health in real-time.
        </p>
      </div>

      {/* Performance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Load Time</p>
              <p className="text-2xl font-semibold text-gray-900">
                {performanceStats.averageLoadTime}ms
              </p>
            </div>
            <Clock className="h-8 w-8 text-blue-500" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Requests</p>
              <p className="text-2xl font-semibold text-gray-900">
                {performanceStats.totalRequests}
              </p>
            </div>
            <Zap className="h-8 w-8 text-green-500" />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Error Rate</p>
              <p className="text-2xl font-semibold text-gray-900">
                {performanceStats.errorRate.toFixed(1)}%
              </p>
            </div>
            <AlertTriangle className={`h-8 w-8 ${performanceStats.errorRate > 5 ? 'text-red-500' : 'text-yellow-500'}`} />
          </div>
        </div>
        
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Users</p>
              <p className="text-2xl font-semibold text-gray-900">
                {performanceStats.activeUsers}
              </p>
            </div>
            <User className="h-8 w-8 text-purple-500" />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white rounded-lg shadow mb-6 p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
          <div className="flex items-center space-x-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search logs..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center space-x-2"
            >
              <Filter className="h-4 w-4" />
              <span>Filters</span>
              {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="text-xs text-gray-500">
              Last updated: {lastRefresh.toLocaleTimeString()}
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAutoRefresh(!isAutoRefresh)}
              className={isAutoRefresh ? 'bg-green-50 text-green-700 border-green-300' : ''}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isAutoRefresh ? 'animate-spin' : ''}`} />
              Auto Refresh
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={fetchLogs}
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={exportLogs}
              disabled={filteredLogs.length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="border-t pt-4">
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
              <div>
                <Label htmlFor="level" className="text-sm font-medium">Log Level</Label>
                <select
                  id="level"
                  value={filters.level}
                  onChange={(e) => handleFilterChange('level', e.target.value)}
                  className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">All Levels</option>
                  <option value="debug">Debug</option>
                  <option value="info">Info</option>
                  <option value="warn">Warning</option>
                  <option value="error">Error</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              
              <div>
                <Label htmlFor="category" className="text-sm font-medium">Category</Label>
                <select
                  id="category"
                  value={filters.category}
                  onChange={(e) => handleFilterChange('category', e.target.value)}
                  className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">All Categories</option>
                  <option value="auth">Auth</option>
                  <option value="resume">Resume</option>
                  <option value="gemini">Gemini</option>
                  <option value="vapi">VAPI</option>
                  <option value="ui">UI</option>
                  <option value="api">API</option>
                  <option value="database">Database</option>
                  <option value="system">System</option>
                </select>
              </div>
              
              <div>
                <Label htmlFor="source" className="text-sm font-medium">Source</Label>
                <select
                  id="source"
                  value={filters.source}
                  onChange={(e) => handleFilterChange('source', e.target.value)}
                  className="mt-1 block w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  <option value="">All Sources</option>
                  <option value="client">Client</option>
                  <option value="server">Server</option>
                </select>
              </div>
              
              <div>
                <Label htmlFor="component" className="text-sm font-medium">Component</Label>
                <Input
                  id="component"
                  placeholder="Component name..."
                  value={filters.component}
                  onChange={(e) => handleFilterChange('component', e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="userId" className="text-sm font-medium">User ID</Label>
                <Input
                  id="userId"
                  placeholder="User ID..."
                  value={filters.userId}
                  onChange={(e) => handleFilterChange('userId', e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="dateFrom" className="text-sm font-medium">Date From</Label>
                <Input
                  id="dateFrom"
                  type="date"
                  value={filters.dateFrom}
                  onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div>
                <Label htmlFor="dateTo" className="text-sm font-medium">Date To</Label>
                <Input
                  id="dateTo"
                  type="date"
                  value={filters.dateTo}
                  onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                  className="mt-1"
                />
              </div>
              
              <div className="flex items-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  className="w-full"
                >
                  Clear Filters
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-300 rounded-lg p-4 mb-6">
          <div className="flex items-center">
            <XCircle className="h-5 w-5 text-red-500 mr-2" />
            <span className="text-red-700">{error}</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setError(null)}
              className="ml-auto"
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}

      {/* Results Summary */}
      <div className="flex items-center justify-between mb-4">
        <div className="text-sm text-gray-600">
          Showing {filteredLogs.length} of {logs.length} logs
        </div>
        {filteredLogs.length > logs.length * 0.8 && (
          <div className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
            Large result set may impact performance
          </div>
        )}
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
            <span className="ml-3 text-gray-600">Loading logs...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <EyeOff className="h-8 w-8 text-gray-400" />
            <span className="ml-3 text-gray-600">No logs found matching the current filters</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            {filteredLogs.map((log) => {
              const isExpanded = expandedLogs.has(log.id);
              const levelConfig = LOG_LEVEL_CONFIG[log.level];
              const LevelIcon = levelConfig.icon;

              return (
                <div
                  key={log.id}
                  className="border-b border-gray-200 last:border-b-0"
                >
                  {/* Main log row */}
                  <div 
                    className="p-4 hover:bg-gray-50 cursor-pointer"
                    onClick={() => toggleLogExpansion(log.id)}
                  >
                    <div className="flex items-start space-x-4">
                      {/* Level Badge */}
                      <div className="flex-shrink-0">
                        <Badge className={`${levelConfig.color} border`}>
                          <LevelIcon className="h-3 w-3 mr-1" />
                          {log.level.toUpperCase()}
                        </Badge>
                      </div>
                      
                      {/* Main Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {log.message}
                          </p>
                          <div className="flex items-center space-x-2 ml-4">
                            {isExpanded ? 
                              <ChevronUp className="h-4 w-4 text-gray-400" /> : 
                              <ChevronDown className="h-4 w-4 text-gray-400" />
                            }
                          </div>
                        </div>
                        
                        <div className="mt-1 flex items-center space-x-4 text-xs text-gray-500">
                          <span className="flex items-center">
                            <Clock className="h-3 w-3 mr-1" />
                            {new Date(log.timestamp).toLocaleString()}
                          </span>
                          
                          {log.category && (
                            <Badge className={`${CATEGORY_COLORS[log.category]} text-xs`}>
                              {log.category}
                            </Badge>
                          )}
                          
                          {log.component && (
                            <span className="flex items-center">
                              <Component className="h-3 w-3 mr-1" />
                              {log.component}
                            </span>
                          )}
                          
                          {log.userId && (
                            <span className="flex items-center">
                              <User className="h-3 w-3 mr-1" />
                              {log.userId.slice(-8)}
                            </span>
                          )}
                          
                          <Badge variant="outline" className="text-xs">
                            {log.source}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="bg-gray-50 px-4 py-3 border-t">
                      <div className="space-y-3">
                        {/* Basic Info */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                          <div>
                            <strong>Session ID:</strong>
                            <div className="font-mono text-xs text-gray-600">{log.sessionId}</div>
                          </div>
                          <div>
                            <strong>Log ID:</strong>
                            <div className="font-mono text-xs text-gray-600">{log.id}</div>
                          </div>
                          {log.url && (
                            <div>
                              <strong>URL:</strong>
                              <div className="font-mono text-xs text-gray-600 truncate">{log.url}</div>
                            </div>
                          )}
                        </div>
                        
                        {/* Metadata */}
                        {log.metadata && Object.keys(log.metadata).length > 0 && (
                          <div>
                            <strong className="text-sm">Metadata:</strong>
                            <pre className="mt-1 bg-white p-2 rounded border text-xs overflow-x-auto">
                              {JSON.stringify(log.metadata, null, 2)}
                            </pre>
                          </div>
                        )}
                        
                        {/* Stack Trace */}
                        {log.stack && (
                          <div>
                            <strong className="text-sm">Stack Trace:</strong>
                            <pre className="mt-1 bg-white p-2 rounded border text-xs overflow-x-auto text-red-600">
                              {log.stack}
                            </pre>
                          </div>
                        )}
                        
                        {/* User Agent */}
                        {log.userAgent && (
                          <div>
                            <strong className="text-sm">User Agent:</strong>
                            <div className="mt-1 text-xs text-gray-600 break-words">{log.userAgent}</div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};