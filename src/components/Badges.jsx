import { INVOICE_STATUS, PROJECT_STATUS, QUOTE_STATUS, isOverdue } from '../lib/format.js';

export function ProjectStatus({ status }) {
  return <span className={`badge badge--${status}`}>{PROJECT_STATUS[status] || status}</span>;
}

export function InvoiceStatus({ invoice }) {
  if (isOverdue(invoice)) return <span className="badge badge--overdue">Overdue</span>;
  return (
    <span className={`badge badge--inv-${invoice.status}`}>
      {INVOICE_STATUS[invoice.status] || invoice.status}
    </span>
  );
}

export function QuoteStatus({ status }) {
  return <span className={`badge badge--q-${status}`}>{QUOTE_STATUS[status] || status}</span>;
}

export function Progress({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="progress" title={`${done} of ${total} tasks done`}>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="progress-label">{pct}%</span>
    </div>
  );
}
