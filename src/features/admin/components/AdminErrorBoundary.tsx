import { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorState } from "./states";

interface Props {
  /** Changing this key (e.g. the pathname) clears a caught error. */
  resetKey: string;
  children: ReactNode;
}

interface State {
  error: Error | null;
  prevKey: string;
}

/** Catches render errors in one admin page so the shell (nav, breadcrumb) stays usable. */
export class AdminErrorBoundary extends Component<Props, State> {
  state: State = { error: null, prevKey: this.props.resetKey };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey !== state.prevKey ? { error: null, prevKey: props.resetKey } : null;
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error("Admin page crashed", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorState
          title="Halaman ini mengalami kesalahan"
          message="Terjadi kesalahan saat menampilkan halaman. Navigasi admin tetap dapat digunakan."
          onRetry={() => this.setState({ error: null })}
        />
      );
    }
    return this.props.children;
  }
}
