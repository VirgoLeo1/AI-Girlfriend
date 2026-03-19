import React from 'react';
import { logger } from '../logger';

type Props = {
  name?: string;       // 组件名，用于日志标识
  fallback?: React.ReactNode; // 可选自定义 fallback UI
};

type State = {
  hasError: boolean;
  error: Error | null;
};

export class ErrorBoundary extends React.Component<React.PropsWithChildren<Props>, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    const tag = this.props.name || 'ErrorBoundary';
    logger.error(tag, error.message);
    if (info.componentStack) {
      logger.error(tag, info.componentStack.slice(0, 500));
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 32,
          gap: 12,
          minHeight: 120,
          color: 'var(--color-subtext)',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 28 }}>😵</div>
          <div style={{ fontWeight: 600, color: 'var(--color-text, #333)' }}>出错了</div>
          <div style={{ fontSize: 13, maxWidth: 320, wordBreak: 'break-all' }}>
            {this.state.error?.message || '未知错误'}
          </div>
          <button
            className="button-primary"
            onClick={this.handleRetry}
            style={{ marginTop: 8, padding: '6px 20px', fontSize: 13 }}
          >
            重试
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
