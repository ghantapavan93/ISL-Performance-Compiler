import { Component, type ReactNode } from "react";

// Catches render errors so one thrown component never white-screens the whole
// app — it shows a recoverable panel instead.
export default class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch(error: Error) {
    console.error("Render error caught by boundary:", error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="grid min-h-screen place-items-center bg-ink px-6">
          <div className="glass max-w-md p-8 text-center">
            <div className="label-caps mb-2 text-rose!">Something broke on this screen</div>
            <h1 className="font-display text-2xl text-white">The app caught the error instead of crashing.</h1>
            <p className="mt-3 text-[13px] leading-relaxed text-mist">
              {this.state.error.message || "An unexpected render error occurred."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                onClick={() => this.setState({ error: null })}
                className="rounded-lg bg-gold px-4 py-2 text-[13px] font-semibold text-ink hover:bg-gold-soft"
              >
                Try again
              </button>
              <a href="#/" onClick={() => this.setState({ error: null })} className="rounded-lg border border-white/15 px-4 py-2 text-[13px] text-fog hover:border-white/30">
                Back to landing
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
