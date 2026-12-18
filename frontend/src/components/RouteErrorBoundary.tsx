import React from 'react';
import { RotateCw } from 'lucide-react';
import { ForkcastLogoMark } from './ui/Logo';
import { isChunkLoadError, reloadOnce } from '../chunkReload';

interface Props {
  children: React.ReactNode;
  /** Clears the error when it changes (pass the route path, so navigating away recovers). */
  resetKey?: string;
  /** Where "Go back" points: the dashboard inside the app, the home page outside it. */
  homeHref?: string;
}

interface State {
  error: Error | null;
  reloading: boolean;
  resetKey?: string;
}

/**
 * Catches errors while loading or rendering a page, so the user sees a message
 * and a way out instead of a blank screen. A page whose code failed to download
 * is reloaded once automatically.
 */
export class RouteErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null, reloading: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  // Navigating to another page clears the error, so the sidebar links work.
  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    if (props.resetKey !== state.resetKey) return { resetKey: props.resetKey, error: null, reloading: false };
    return null;
  }

  componentDidCatch(error: Error) {
    if (isChunkLoadError(error) && reloadOnce()) {
      this.setState({ reloading: true });
      return;
    }
    console.error('Page failed to load:', error);
  }

  render() {
    const { error, reloading } = this.state;
    if (!error) return this.props.children;

    if (reloading) {
      return (
        <div role="status" className="flex flex-col items-center justify-center min-h-[60vh] gap-4 text-sm text-[#5E5040]">
          <ForkcastLogoMark size={40} />
          <span>Loading the latest version…</span>
        </div>
      );
    }

    const chunk = isChunkLoadError(error);
    return (
      <div role="alert" className="flex items-center justify-center min-h-[60vh] px-6">
        <div className="max-w-md text-center flex flex-col items-center gap-4">
          <ForkcastLogoMark size={44} />
          <h1 className="text-2xl text-[#221A13]">{chunk ? 'This page didn’t load' : 'Something went wrong on this page'}</h1>
          <p className="text-[15px] leading-relaxed text-[#5E5040]">
            {chunk
              ? 'Your connection may have dropped, or Forkcast was updated while this tab was open. Reloading usually fixes it.'
              : 'Your data is safe. Reload the page to try again, and if it keeps happening, tell your administrator what you were doing.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button type="button" className="btn-primary inline-flex items-center gap-2" onClick={() => window.location.reload()}>
              <RotateCw size={16} aria-hidden="true" />
              Reload page
            </button>
            <a href={this.props.homeHref ?? '/'} className="btn-secondary inline-flex items-center">
              Go back
            </a>
          </div>
        </div>
      </div>
    );
  }
}
