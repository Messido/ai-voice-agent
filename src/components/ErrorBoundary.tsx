"use client";

import React, { Component, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { logger } from '@/lib/logger';

interface ErrorBoundaryState {
  hasError: boolean;
  errorId?: string;
  errorMessage?: string;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  componentName?: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private errorId?: string;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Generate unique error ID for tracking
    this.errorId = `error-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
    
    // Log the error with full context
    logger.critical('React Error Boundary caught error', 'ui', {
      errorId: this.errorId,
      errorMessage: error.message,
      errorStack: error.stack,
      componentStack: errorInfo.componentStack,
      componentName: this.props.componentName || 'Unknown',
      userAgent: navigator.userAgent,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      props: this.props.componentName ? 'redacted' : 'none', // Don't log props for security
    }, this.props.componentName);

    // Update state with error ID
    this.setState({
      hasError: true,
      errorId: this.errorId,
      errorMessage: error.message,
    });

    // Also log to console for development
    if (process.env.NODE_ENV === 'development') {
      console.group(`🚨 Error Boundary Caught Error (${this.errorId})`);
      console.error('Error:', error);
      console.error('Error Info:', errorInfo);
      console.error('Component:', this.props.componentName);
      console.groupEnd();
    }
  }

  handleRetry = () => {
    logger.info('User clicked retry after error', 'ui', {
      errorId: this.errorId,
      componentName: this.props.componentName,
    }, this.props.componentName);

    this.setState({ hasError: false, errorId: undefined, errorMessage: undefined });
    this.errorId = undefined;
  };

  handleGoHome = () => {
    logger.info('User clicked go home after error', 'ui', {
      errorId: this.errorId,
      componentName: this.props.componentName,
    }, this.props.componentName);

    window.location.href = '/dashboard';
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default error UI
      return (
        <div className="min-h-[400px] flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <div className="mb-6">
              <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">
                Something went wrong
              </h2>
              <p className="text-gray-600 mb-4">
                {this.state.errorMessage || 'An unexpected error occurred in this component.'}
              </p>
              {this.errorId && (
                <p className="text-xs text-gray-400 font-mono bg-gray-100 p-2 rounded">
                  Error ID: {this.errorId}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <Button
                onClick={this.handleRetry}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              
              <Button
                onClick={this.handleGoHome}
                variant="outline"
                className="w-full"
              >
                <Home className="h-4 w-4 mr-2" />
                Go to Dashboard
              </Button>
            </div>

            {process.env.NODE_ENV === 'development' && (
              <details className="mt-4 text-left">
                <summary className="text-sm text-gray-500 cursor-pointer">
                  Development Details
                </summary>
                <pre className="text-xs bg-gray-100 p-2 rounded mt-2 overflow-auto max-h-40">
                  {this.state.errorMessage}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

// Higher-order component for easier usage
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  componentName?: string
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary componentName={componentName || Component.displayName || Component.name}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${componentName || Component.displayName || Component.name})`;
  
  return WrappedComponent;
}