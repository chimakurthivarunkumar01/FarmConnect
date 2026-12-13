import React from 'react';
import { AlertCircle, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    this.setState({
      error,
      errorInfo,
    });
    console.error('Error caught by ErrorBoundary:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-8">
            {/* Icon */}
            <div className="flex justify-center mb-4">
              <div className="bg-red-100 rounded-full p-3">
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>

            {/* Title */}
            <h1 className="text-2xl font-bold text-center text-gray-900 mb-2">
              Oops! Something went wrong
            </h1>

            {/* Description */}
            <p className="text-center text-gray-600 mb-6">
              We encountered an unexpected error. Please try again.
            </p>

            {/* Fallback Content */}
            {this.props.fallback && (
              <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                {this.props.fallback}
              </div>
            )}

            {/* Error Details (Development Mode) */}
            {true && this.state.error && (
              <details className="mb-6 text-sm">
                <summary className="cursor-pointer font-semibold text-gray-700 hover:text-gray-900 mb-2">
                  Error Details (Development)
                </summary>
                <div className="bg-gray-100 rounded p-3 overflow-auto max-h-48">
                  <div className="mb-3">
                    <p className="font-mono text-xs text-red-600 whitespace-pre-wrap break-words">
                      {this.state.error.toString()}
                    </p>
                  </div>
                  {this.state.errorInfo && (
                    <div>
                      <p className="font-semibold text-gray-700 mb-1">Component Stack:</p>
                      <p className="font-mono text-xs text-gray-600 whitespace-pre-wrap break-words">
                        {this.state.errorInfo.componentStack}
                      </p>
                    </div>
                  )}
                </div>
              </details>
            )}

            {/* Retry Button */}
            <button
              onClick={this.handleRetry}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200 ease-in-out"
            >
              <RotateCw className="w-5 h-5" />
              Try Again
            </button>

            {/* Additional Help */}
            <p className="text-center text-xs text-gray-500 mt-4">
              If the problem persists, please refresh the page or contact support.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;



