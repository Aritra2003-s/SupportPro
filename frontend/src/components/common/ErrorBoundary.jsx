import React from 'react';
import { AlertTriangle, RotateCcw, LayoutDashboard } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught:', error, errorInfo);
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    this.props.onRetry?.();
  };

  handleBackToDashboard = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = this.props.fallbackPath || '/dashboard';
  };

  render() {
    if (this.state.hasError) {
      const isDev = import.meta.env.DEV;
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-xl bg-background p-6 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#FB7185]/30 bg-[#FB7185]/15 text-[#FB7185]">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {isDev && this.state.error?.message
              ? this.state.error.message
              : 'An unexpected error occurred while rendering this view. You can retry or return to your dashboard.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button onClick={this.handleRetry}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Retry
            </Button>
            <Button variant="outline" onClick={this.handleBackToDashboard}>
              <LayoutDashboard className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
