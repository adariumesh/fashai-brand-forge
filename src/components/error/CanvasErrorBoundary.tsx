import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw, Upload } from 'lucide-react';

declare global {
  interface Window {
    fabric?: typeof fabric; // Fabric.js global object
  }
}

interface Props {
  children: ReactNode;
  fallbackComponent?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  resetOnPropsChange?: unknown[];
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
}

export class CanvasErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: ''
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error,
      errorId: `canvas-error-${Date.now()}`
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error details
    console.error('🚨 Canvas Error Boundary Caught Error:', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      errorId: this.state.errorId
    });

    this.setState({
      error,
      errorInfo
    });

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Report to error tracking service (e.g., Sentry)
    // reportErrorToService(error, errorInfo, this.state.errorId);
  }

  componentDidUpdate(prevProps: Props) {
    // Reset error boundary when props change (e.g., new design loaded)
    if (this.props.resetOnPropsChange && 
        prevProps.resetOnPropsChange !== this.props.resetOnPropsChange) {
      if (this.state.hasError) {
        this.setState({
          hasError: false,
          error: null,
          errorInfo: null,
          errorId: ''
        });
      }
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: ''
    });
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback component if provided
      if (this.props.fallbackComponent) {
        return this.props.fallbackComponent;
      }

      // Default fallback UI
      return (
        <Card className="marble-texture border-red-200 bg-red-50">
          <CardHeader>
            <CardTitle className="text-red-800 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Canvas Error Detected
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-red-700">
              <p className="font-medium mb-2">
                The visual canvas encountered an unexpected error and couldn't load properly.
              </p>
              <p className="text-sm">
                Don't worry - your work is safe! You can try the options below:
              </p>
            </div>

            <div className="bg-red-100 p-3 rounded border text-sm text-red-800">
              <strong>Error:</strong> {this.state.error?.message || 'Unknown canvas error'}
              <br />
              <strong>Error ID:</strong> {this.state.errorId}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                onClick={this.handleReset}
                variant="outline"
                className="flex-1 border-red-300 text-red-700 hover:bg-red-100"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Reset Canvas
              </Button>
              
              <Button 
                onClick={this.handleReload}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
              >
                <Upload className="h-4 w-4 mr-2" />
                Reload Page
              </Button>
            </div>

            <div className="text-xs text-red-600 bg-red-100 p-2 rounded">
              <strong>Alternative:</strong> You can still create designs using our AI Creative Brief tool, 
              which doesn't require the visual canvas. Your designs will be just as high-quality!
            </div>

            {/* Debug info in development */}
            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
              <details className="text-xs text-gray-600 bg-gray-100 p-2 rounded">
                <summary>Debug Information (Dev Only)</summary>
                <pre className="mt-2 overflow-auto">
                  {this.state.error?.stack}
                  {this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

/**
 * Simple hook to use with functional components
 * for basic error handling
 */
export function useCanvasErrorHandler() {
  const [error, setError] = React.useState<Error | null>(null);

  const resetError = () => setError(null);

  const handleError = React.useCallback((error: Error) => {
    console.error('Canvas operation failed:', error);
    setError(error);
  }, []);

  return { error, resetError, handleError };
}

/**
 * Higher-order component for wrapping canvas operations
 */
export function withCanvasErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  errorBoundaryProps?: Partial<Props>
) {
  const ComponentWithErrorBoundary = (props: P) => (
    <CanvasErrorBoundary {...errorBoundaryProps}>
      <WrappedComponent {...props} />
    </CanvasErrorBoundary>
  );

  ComponentWithErrorBoundary.displayName = 
    `withCanvasErrorBoundary(${WrappedComponent.displayName || WrappedComponent.name})`;

  return ComponentWithErrorBoundary;
}

/**
 * Specific error boundary for Fabric.js canvas operations
 */
export const FabricCanvasErrorBoundary: React.FC<{ children: ReactNode }> = ({ children }) => (
  <CanvasErrorBoundary
    onError={(error, errorInfo) => {
      // Specific handling for Fabric.js errors
      console.error('Fabric.js Canvas Error:', {
        message: error.message,
        stack: error.stack,
        fabricVersion: typeof window !== 'undefined' && window.fabric?.version
      });
    }}
    fallbackComponent={
      <Card className="marble-texture border-amber-200 bg-amber-50">
        <CardHeader>
          <CardTitle className="text-amber-800 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Canvas Temporarily Unavailable
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-amber-700 mb-4">
            The visual design canvas is experiencing technical difficulties. 
            Please use our AI Creative Brief instead, or try refreshing the page.
          </p>
          <Button 
            onClick={() => window.location.reload()}
            className="bg-amber-600 hover:bg-amber-700 text-white"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Page
          </Button>
        </CardContent>
      </Card>
    }
  >
    {children}
  </CanvasErrorBoundary>
);