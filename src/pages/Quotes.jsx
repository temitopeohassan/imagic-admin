import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { del, patch } from '../lib/api.js';
import { dateTime, QUOTE_STATUS } from '../lib/format.js';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { QuoteStatus } from '../components/Badges.jsx';
import { Field, FormError, Select, useAction } from '../components/Form.jsx';

const FILTERS = ['new', 'contacted', 'won', 'archived'];

export default function Quotes() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const openId = params.get('open');
  const { data, error, loading, reload } = useApi(`/admin/quotes${status ? `?status=${status}` : ''}`);

  const setOpen = (id) => {
    const next = new URLSearchParams(params);
    if (id) next.set('open', id);
    else next.delete('open');
    setParams(next);
  };
  const open = data?.quotes.find((q) => q.id === openId);

  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">Website</span>
        <h1>Quote requests</h1>
      </header>

      <div className="tabs">
        <button className={!status ? 'tab tab--active' : 'tab'} onClick={() => setParams({})}>All</button>
        {FILTERS.map((s) => (
          <button key={s} className={status === s ? 'tab tab--active' : 'tab'} onClick={() => setParams({ status: s })}>
            {QUOTE_STATUS[s]} <span className="tab-count">{data?.counts?.[s] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data && (
        <div className={open ? 'split' : ''}>
          {data.quotes.length ? (
            <div className="table-wrap">
              <table className="table table--clickable">
                <thead>
                  <tr><th>Company</th><th>Contact</th><th>Service</th><th>Received</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {data.quotes.map((q) => (
                    <tr key={q.id} onClick={() => setOpen(q.id)} className={q.id === openId ? 'row--active' : ''}>
                      <td><strong>{q.company}</strong></td>
                      <td>{q.name}</td>
                      <td>{q.serviceRequired || '—'}</td>
                      <td>{dateTime(q.createdAt)}</td>
                      <td><QuoteStatus status={q.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No quote requests here.</Empty>
          )}
          {open && <QuotePanel key={open.id} quote={open} onClose={() => setOpen(null)} onChanged={reload} />}
        </div>
      )}
    </div>
  );
}

function QuotePanel({ quote: q, onClose, onChanged }) {
  const navigate = useNavigate();
  const [status, setStatus] = useState(q.status);
  const [notes, setNotes] = useState(q.adminNotes);
  const [run, busy, error] = useAction();
  const [saved, setSaved] = useState(false);
  useEffect(() => setSaved(false), [status, notes]);

  const rows = [
    ['Email', q.email && <a href={`mailto:${q.email}`} className="link">{q.email}</a>],
    ['Phone', q.phone],
    ['Country', q.country],
    ['Industry', q.industry],
    ['Service', q.serviceRequired],
    ['Turnaround', q.estimatedTurnaround],
    ['Budget', q.budget],
  ];

  const save = () =>
    run(async () => {
      await patch(`/quotes/${q.id}`, { status, adminNotes: notes });
      setSaved(true);
      onChanged();
    });
  const remove = () =>
    window.confirm(`Delete the request from ${q.company}?`) &&
    run(async () => {
      await del(`/quotes/${q.id}`);
      onClose();
      onChanged();
    });

  return (
    <aside className="panel">
      <div className="panel-head">
        <div>
          <h2>{q.company}</h2>
          <p className="muted">{q.name} · {dateTime(q.createdAt)}</p>
        </div>
        <button className="btn btn--ghost btn--sm" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <dl className="dl">
        {rows.filter(([, v]) => v).map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
      </dl>
      {q.description && <p className="prewrap">{q.description}</p>}
      {!q.emailSent && <p className="muted small">The notification email for this request didn’t send.</p>}

      <div className="form">
        <Field label="Status">
          <Select value={status} onChange={setStatus}
            options={Object.entries(QUOTE_STATUS).map(([value, label]) => ({ value, label }))} />
        </Field>
        <Field label="Notes (only you see these)">
          <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <FormError error={error} />
        <div className="actions">
          <button className="btn btn--brand" onClick={save} disabled={busy}>{saved ? 'Saved' : 'Save'}</button>
          {q.clientId ? (
            <Link to={`/clients/${q.clientId}`} className="btn btn--ghost">Open client</Link>
          ) : (
            <button className="btn btn--ghost" onClick={() => navigate(`/clients/new?quote=${q.id}`)}>
              Make client
            </button>
          )}
          <button className="btn btn--danger" onClick={remove} disabled={busy}>Delete</button>
        </div>
      </div>
    </aside>
  );
}
