/**
 * AI-specific error boundary for handling AI generation failures
 * Provides graceful degradation and recovery options
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AlertTriangle, RefreshCw, ArrowLeft } from 'lucide-react';
import { logger } from '@/utils/logger';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  context?: 'conversation' | 'generation' | 'canvas' | 'general';
}

interface State {
  hasError: boolean;
  error?: Error;
  errorId: string;
  retryCount: number;
}

export class AIErrorBoundary extends Component<Props, State> {
  private maxRetries = 3;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      errorId: '',
      retryCount: 0
    };
  }

  static getDerivedStateFromError(error: Error): State {
    const errorId = `ai_error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      hasError: true,
      error,
      errorId,
      retryCount: 0
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const { context = 'general', onError } = this.props;
    
    // Log error with AI-specific context
    logger.error('AI system error caught by boundary', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      context,
      errorId: this.state.errorId,
      retryCount: this.state.retryCount
    });

    // Send to external error tracking if needed
    if (onError) {
      onError(error, errorInfo);
    }

    // Report critical AI failures
    if (this.isAICriticalError(error)) {
      logger.security('Critical AI system failure', 'high', {
        error: error.message,
        context,
        errorId: this.state.errorId
      });
    }
  }

  private isAICriticalError(error: Error): boolean {
    const criticalPatterns = [
      'api key',
      'authentication',
      'rate limit exceeded',
      'quota exceeded',
      'service unavailable',
      'network error'
    ];

    return criticalPatterns.some(pattern => 
      error.message.toLowerCase().includes(pattern)
    );
  }

  private getErrorSeverity(error: Error): 'low' | 'medium' | 'high' {
    if (this.isAICriticalError(error)) return 'high';
    if (error.message.includes('timeout') || error.message.includes('network')) return 'medium';
    return 'low';
  }

  private getRecoveryOptions(context: string, error: Error) {
    const severity = this.getErrorSeverity(error);
    
    switch (context) {
      case 'conversation':
        return {
          primary: 'Restart conversation',
          secondary: 'Try simple prompt',
          fallback: 'Use basic mode'
        };
      case 'generation':
        return {
          primary: 'Retry generation',
          secondary: 'Simplify prompt',
          fallback: 'Use fallback service'
        };
      case 'canvas':
        return {
          primary: 'Reload canvas',
          secondary: 'Clear and retry',
          fallback: 'Basic editor mode'
        };
      default:
        return {
          primary: 'Try again',
          secondary: 'Refresh page',
          fallback: 'Contact support'
        };
    }
  }

  private handleRetry = () => {
    if (this.state.retryCount < this.maxRetries) {
      logger.info('AI error boundary retry attempt', {
        errorId: this.state.errorId,
        retryCount: this.state.retryCount + 1,
        context: this.props.context
      });

      this.setState({
        hasError: false,
        error: undefined,
        retryCount: this.state.retryCount + 1
      });
    }
  };

  private handleReset = () => {
    logger.info('AI error boundary reset', {
      errorId: this.state.errorId,
      context: this.props.context
    });

    this.setState({
      hasError: false,
      error: undefined,
      errorId: '',
      retryCount: 0
    });
  };

  private handleFallback = () => {
    logger.business('AI error boundary fallback triggered', {
      errorId: this.state.errorId,
      context: this.props.context,
      retryCount: this.state.retryCount
    });

    // Trigger fallback mode - this could redirect to basic functionality
    window.location.href = '/design?mode=basic';
  };

  render() {
    if (this.state.hasError && this.state.error) {
      const { context = 'general' } = this.props;
      const { error, retryCount } = this.state;
      const recovery = this.getRecoveryOptions(context, error);
      const severity = this.getErrorSeverity(error);
      const canRetry = retryCount < this.maxRetries;

      // Use custom fallback if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="min-h-[400px] flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-6 border-red-200 bg-red-50">
            <div className="text-center space-y-4">
              {/* Error Icon */}
              <div className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
                severity === 'high' ? 'bg-red-100 text-red-600' :
                severity === 'medium' ? 'bg-orange-100 text-orange-600' :
                'bg-yellow-100 text-yellow-600'
              }`}>
                <AlertTriangle className="w-8 h-8" />
              </div>

              {/* Error Title */}
              <h3 className="text-lg font-semibold text-gray-900">
                {context === 'conversation' && 'AI Conversation Error'}
                {context === 'generation' && 'AI Generation Failed'}
                {context === 'canvas' && 'Canvas Error'}
                {context === 'general' && 'Something went wrong'}
              </h3>

              {/* Error Message */}
              <p className="text-sm text-gray-600">
                {severity === 'high' && 'We\'re experiencing issues with our AI service. Our team has been notified.'}
                {severity === 'medium' && 'There was a temporary issue. Please try again in a moment.'}
                {severity === 'low' && 'Something unexpected happened. You can try again or refresh the page.'}
              </p>

              {/* Technical Details (Development Only) */}
              {import.meta.env.DEV && (
                <details className="text-left">
                  <summary className="text-xs text-gray-500 cursor-pointer">Technical Details</summary>
                  <pre className="text-xs text-gray-400 mt-2 p-2 bg-gray-100 rounded overflow-auto">
                    {error.message}
                    {error.stack && `\n\n${error.stack.slice(0, 500)}...`}
                  </pre>
                </details>
              )}

              {/* Recovery Actions */}
              <div className="space-y-2">
                {canRetry && (
                  <Button 
                    onClick={this.handleRetry}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    {recovery.primary} ({this.maxRetries - retryCount} tries left)
                  </Button>
                )}

                <Button 
                  onClick={this.handleReset}
                  variant="outline"
                  className="w-full border-gray-300"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  {recovery.secondary}
                </Button>

                {!canRetry && (
                  <Button 
                    onClick={this.handleFallback}
                    variant="outline"
                    className="w-full border-orange-300 text-orange-600 hover:bg-orange-50"
                  >
                    {recovery.fallback}
                  </Button>
                )}
              </div>

              {/* Error ID for support */}
              <p className="text-xs text-gray-400">
                Error ID: {this.state.errorId}
              </p>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

// Convenience wrapper for OCIL-specific errors
export const OCILErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <AIErrorBoundary context="conversation">
    {children}
  </AIErrorBoundary>
);

// Convenience wrapper for generation-specific errors
export const GenerationErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <AIErrorBoundary context="generation">
    {children}
  </AIErrorBoundary>
);

// Convenience wrapper for canvas-specific errors
export const CanvasErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <AIErrorBoundary context="canvas">
    {children}
  </AIErrorBoundary>
);

export default AIErrorBoundary;