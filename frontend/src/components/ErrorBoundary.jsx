import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // In a real deployment this is where you'd forward to an error-tracking
    // service (Sentry, etc). Logged here so it's still visible in dev tools.
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="max-w-lg mx-auto px-4 py-24 text-center">
          <h1 className="font-display text-3xl mb-3">Something went wrong</h1>
          <p className="text-taupe mb-6">
            This page hit an unexpected error. Reloading usually fixes it.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="bg-oxblood text-ivory px-6 py-2 tracking-wide hover:bg-oxbloodDark focus-ring"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
