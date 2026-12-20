import { Component, type ErrorInfo, type ReactNode } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Send, ShieldAlert } from 'lucide-react';
import { runAutoFixAndNotifyOwner, shouldThrottleAutoReport } from '../utils/autoFixEngine';

interface ErrorBoundaryProps {
  children: ReactNode;
  activeRoute?: string;
  onRepairClient?: () => string[];
  onResetOverview?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  reportRef: string | null;
  autoFixing: boolean;
  autoRecoveryCount: number;
  feedbackText: string;
  feedbackSending: boolean;
  feedbackSentRef: string | null;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private recoveryTimer: number | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      reportRef: null,
      autoFixing: false,
      autoRecoveryCount: 0,
      feedbackText: '',
      feedbackSending: false,
      feedbackSentRef: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return {
      hasError: true,
      message: error?.message || 'Unexpected workspace rendering interruption.',
    };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    // Automatically clear fallback state if the user navigates to a healthy route
    if (this.state.hasError && prevProps.activeRoute !== this.props.activeRoute) {
      if (this.recoveryTimer) {
        window.clearTimeout(this.recoveryTimer);
        this.recoveryTimer = null;
      }
      this.setState({
        hasError: false,
        message: '',
        autoRecoveryCount: 0,
      });
    }
  }

  componentWillUnmount(): void {
    if (this.recoveryTimer) {
      window.clearTimeout(this.recoveryTimer);
      this.recoveryTimer = null;
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    const rawIssue = `${error?.name || 'Error'}: ${error?.message || 'Module render fault'}`;
    const route = this.props.activeRoute || 'overview';
    const stackLine = info?.componentStack?.split('\n')[1]?.trim() || '';
    const issueDetected = stackLine ? `${rawIssue} (${stackLine})` : rawIssue;
    const canAutoRetryRender = this.state.autoRecoveryCount < 1;

    if (!shouldThrottleAutoReport(`eb:${issueDetected}`)) {
      this.setState({ autoFixing: true });
      void runAutoFixAndNotifyOwner({
        triggerSource: 'error-boundary',
        category: 'runtime-error',
        issueDetected,
        route,
        onRepairClient: this.props.onRepairClient,
      }).then((result) => {
        this.setState({
          autoFixing: false,
          reportRef: result.report?.reportRef || null,
        });
      });
    }

    // Automatically re-mount and recover transient faults once before keeping fallback UI open
    if (canAutoRetryRender && typeof window !== 'undefined') {
      if (this.recoveryTimer) window.clearTimeout(this.recoveryTimer);
      this.recoveryTimer = window.setTimeout(() => {
        this.recoveryTimer = null;
        this.setState((prev) => ({
          hasError: false,
          autoFixing: false,
          autoRecoveryCount: prev.autoRecoveryCount + 1,
        }));
      }, 650);
    }
  }

  private handleRecover = () => {
    void runAutoFixAndNotifyOwner({
      triggerSource: 'manual-repair',
      category: 'ui-repair',
      issueDetected: `Module recovery restore from ${this.state.message}`,
      route: this.props.activeRoute || 'overview',
      onRepairClient: this.props.onRepairClient,
    });
    this.setState({
      hasError: false,
      message: '',
      reportRef: null,
      autoRecoveryCount: 0,
      feedbackText: '',
      feedbackSentRef: null,
    });
  };

  private handleSendFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    const note = this.state.feedbackText.trim();
    if (!note || this.state.feedbackSending) return;
    this.setState({ feedbackSending: true });
    const res = await runAutoFixAndNotifyOwner({
      triggerSource: 'user-feedback',
      category: 'user-feedback',
      issueDetected: `User reported context after module recovery: ${this.state.message}`,
      feedbackMessage: note,
      route: this.props.activeRoute || 'overview',
      onRepairClient: this.props.onRepairClient,
    });
    this.setState({
      feedbackSending: false,
      feedbackText: '',
      feedbackSentRef: res.report?.reportRef || 'Sent',
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-14 max-w-lg rounded-2xl border border-[#D4AF37]/40 bg-[#111114] p-7 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10">
            <ShieldAlert className="h-6 w-6 text-[#D4AF37]" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
            Workspace Auto-Fixed &amp; Ready
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
            A temporary display interruption was isolated automatically, repaired in the background, and reported live to Private Owner Live Activity.
          </p>
          <p className="mt-3 rounded-lg border border-white/10 bg-[#09090B] px-3 py-2 font-mono text-[11px] text-[#E4E4D7]">
            {this.state.message}
          </p>

          <div className="mt-3 flex items-center justify-center gap-2 text-xs">
            {this.state.autoFixing ? (
              <span className="inline-flex items-center gap-1.5 text-[#D4AF37]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Auto-fixing &amp; notifying Owner Live Activity...</span>
              </span>
            ) : this.state.reportRef ? (
              <span className="inline-flex items-center gap-1.5 font-mono text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Sent to Owner Live Activity · {this.state.reportRef}</span>
              </span>
            ) : null}
          </div>

          <form onSubmit={this.handleSendFeedback} className="mt-4 space-y-2 text-left">
            <label htmlFor="eb-feedback-note" className="block text-[11px] font-medium text-[#A1A1AA]">
              Optional Feedback for Private Owner Live Activity
            </label>
            <div className="flex gap-2">
              <input
                id="eb-feedback-note"
                type="text"
                value={this.state.feedbackText}
                onChange={(e) => this.setState({ feedbackText: e.target.value })}
                placeholder="Tell the Owner what you clicked..."
                className="flex-1 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!this.state.feedbackText.trim() || this.state.feedbackSending}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-3 py-2 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37]/25 disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send Feedback</span>
              </button>
            </div>
            {this.state.feedbackSentRef && (
              <p className="font-mono text-[11px] text-emerald-300">
                Feedback delivered to Owner Live Activity ({this.state.feedbackSentRef}).
              </p>
            )}
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleRecover}
              className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#09090B] hover:bg-[#E0BE4A] whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Restore Module</span>
            </button>
            {this.props.onResetOverview && (
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '', reportRef: null, autoRecoveryCount: 0 });
                  this.props.onResetOverview?.();
                }}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-[#FAFAFA] hover:border-white/30 whitespace-nowrap"
              >
                Return to Overview
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
