import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { moneyList } from '../lib/format.js';
import { Empty, ErrorState, Loading } from '../components/States.jsx';

export default function Clients() {
  const { data, error, loading, reload } = useApi('/admin/clients');
  const [q, setQ] = useState('');
  const term = q.trim().toLowerCase();
  const clients = (data?.clients || []).filter(
    (c) =>
      !term ||
      c.companyName.toLowerCase().includes(term) ||
      c.contacts.some((p) => p.name.toLowerCase().includes(term) || p.email.toLowerCase().includes(term))
  );

  return (
    <div className="page">
      <header className="page-head page-head--row">
        <div>
          <span className="eyebrow">Clients</span>
          <h1>Clients</h1>
        </div>
        <Link to="/clients/new" className="btn btn--brand">New client</Link>
      </header>
      <input className="search" placeholder="Search company, name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      {loading && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data &&
        (clients.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Company</th><th>Type</th><th>Contacts</th><th className="num">Open projects</th><th className="num">Outstanding</th></tr>
              </thead>
              <tbody>
                {clients.map((c) => (
                  <tr key={c.id}>
                    <td><Link to={`/clients/${c.id}`} className="link">{c.companyName}</Link></td>
                    <td>{c.type?.name || '—'}</td>
                    <td>{c.contacts.map((p) => p.name).join(', ') || '—'}</td>
                    <td className="num">{c.activeProjects}</td>
                    <td className="num">{moneyList(c.outstanding)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>{term ? 'No clients match.' : 'No clients yet.'}</Empty>
        ))}
    </div>
  );
}
