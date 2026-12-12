import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { date, dateTime, money } from '../lib/format.js';
import { Empty, ErrorState, Loading } from '../components/States.jsx';

export default function Overview() {
  const { data, error, loading, reload } = useApi('/admin/overview');

  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">Overview</span>
        <h1>Studio at a glance</h1>
      </header>
      {loading && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <>
          <div className="stats">
            <Link to="/quotes?status=new" className="stat">
              <span className="stat-label">New quote requests</span>
              <span className="stat-value">{data.newQuoteCount}</span>
            </Link>
            <Link to="/projects?status=active" className="stat">
              <span className="stat-label">Active projects</span>
              <span className="stat-value">{data.projects.active}</span>
            </Link>
            <Link to="/invoices?status=sent" className="stat">
              <span className="stat-label">Outstanding</span>
              <span className="stat-value stat-value--sm">
                {data.money.filter((m) => m.outstanding).map((m) => money(m.outstanding, m.currency)).join(' + ') || 'Nothing'}
              </span>
            </Link>
            <Link to="/invoices?status=overdue" className="stat">
              <span className="stat-label">Overdue invoices</span>
              <span className="stat-value">{data.overdueInvoices}</span>
            </Link>
            <div className="stat">
              <span className="stat-label">Paid this month</span>
              <span className="stat-value stat-value--sm">
                {data.money.filter((m) => m.paidThisMonth).map((m) => money(m.paidThisMonth, m.currency)).join(' + ') || 'Nothing yet'}
              </span>
            </div>
          </div>

          <div className="detail-grid">
            <section className="section">
              <div className="section-head">
                <h2>Messages from clients</h2>
              </div>
              {data.clientMessages.length ? (
                <ul className="feed">
                  {data.clientMessages.map((m) => (
                    <li key={m.id} className="feed-item">
                      <div className="feed-meta">
                        <strong>{m.authorName}</strong> ({m.companyName}) on{' '}
                        <Link to={`/projects/${m.projectId}`} className="link">{m.projectName}</Link>
                        <span className="muted"> · {dateTime(m.createdAt)}</span>
                      </div>
                      <p className="clamp-3">{m.body}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No client messages yet.</Empty>
              )}
            </section>

            <section className="section">
              <div className="section-head">
                <h2>New quote requests</h2>
                <Link to="/quotes" className="link">All requests</Link>
              </div>
              {data.newQuotes.length ? (
                <ul className="feed">
                  {data.newQuotes.map((q) => (
                    <li key={q.id} className="feed-item">
                      <Link to={`/quotes?open=${q.id}`} className="link"><strong>{q.company}</strong></Link>
                      <div className="muted small">
                        {q.name} · {q.serviceRequired || 'No service chosen'} · {date(q.createdAt)}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <Empty>No new requests.</Empty>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
