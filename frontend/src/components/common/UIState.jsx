import { AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw } from 'lucide-react';

export function Skeleton({ height = 20, width = '100%', radius = 10, style = {} }) {
  return <div className="skeleton" style={{ height, width, borderRadius: radius, ...style }} />;
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      {Icon && (
        <div className="empty-state-icon">
          <Icon size={26} />
        </div>
      )}
      <h3 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: 6 }}>{title}</h3>
      <p className="text-sm text-muted" style={{ maxWidth: 420, margin: '0 auto 18px' }}>
        {description}
      </p>
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert" style={{ alignItems: 'center' }}>
      <AlertCircle size={18} style={{ flexShrink: 0 }} />
      <span style={{ flex: 1 }}>{message}</span>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </button>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = (status || 'empty').toLowerCase();
  if (s === 'ready') {
    return (
      <span className="badge badge-success">
        <CheckCircle2 size={12} /> Ready
      </span>
    );
  }
  if (s === 'processing' || s === 'pending') {
    return (
      <span className="badge badge-indigo">
        <Loader2 size={12} className="spin" /> Processing
      </span>
    );
  }
  if (s === 'failed') {
    return (
      <span className="badge badge-danger">
        <AlertCircle size={12} /> Failed
      </span>
    );
  }
  return (
    <span className="badge badge-neutral">
      <Clock size={12} /> Setup Needed
    </span>
  );
}
