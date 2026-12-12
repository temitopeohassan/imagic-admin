import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { date, money } from '../lib/format.js';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { InvoiceStatus } from '../components/Badges.jsx';
import { Select } from '../components/Form.jsx';

const STATUSES = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'sent', label: 'Unpaid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'paid', label: 'Paid' },
  { value: 'void', label: 'Void' },
];

export default function Invoices() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const clientId = params.get('client') || '';
  const qs = new URLSearchParams();
  if (status) qs.set('status', status);
  if (clientId) qs.set('clientId', clientId);
  const { data, error, loading, reload } = useApi(`/admin/invoices?${qs}`);
  const lookups = useApi('/admin/lookups');

  const setFilter = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next);
  };

  return (
    <div className="page">
      <header className="page-head page-head--row">
        <div>
          <span className="eyebrow">Billing</span>
          <h1>Invoices</h1>
        </div>
        <Link to={`/invoices/new${clientId ? `?client=${clientId}` : ''}`} className="btn btn--brand">New invoice</Link>
      </header>
      <div className="tabs">
        {STATUSES.map((s) => (
          <button key={s.value} className={status === s.value ? 'tab tab--active' : 'tab'} onClick={() => setFilter('status', s.value)}>
            {s.label}
          </button>
        ))}
        <Select value={clientId} onChange={(v) => setFilter('client', v)} placeholder="All clients" className="select--sm"
          options={(lookups.data?.clients || []).map((c) => ({ value: c.id, label: c.name }))} />
      </div>
      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data &&
        (data.invoices.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Invoice</th><th>Client</th><th>Project</th><th>Issued</th><th>Due</th><th className="num">Amount</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.invoices.map((i) => (
                  <tr key={i.id}>
                    <td><Link to={`/invoices/${i.id}`} className="link">{i.number}</Link></td>
                    <td><Link to={`/clients/${i.client.id}`}>{i.client.companyName}</Link></td>
                    <td>{i.projectName || '—'}</td>
                    <td>{i.status === 'draft' ? '—' : date(i.issueDate)}</td>
                    <td>{i.dueDate ? date(i.dueDate) : '—'}</td>
                    <td className="num">{money(i.total, i.currency)}</td>
                    <td><InvoiceStatus invoice={i} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No invoices match.</Empty>
        ))}
    </div>
  );
}
