import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { del, patch, post } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { date, dateTime, money } from '../lib/format.js';
import ClientForm from '../components/ClientForm.jsx';
import { Field, FormError, useAction } from '../components/Form.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { InvoiceStatus, ProjectStatus } from '../components/Badges.jsx';
import NotFound from './NotFound.jsx';

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: c, error, loading, reload } = useApi(`/admin/clients/${id}`);
  const lookups = useApi('/admin/lookups');
  const [form, setForm] = useState(null);
  const [run, busy, actionError] = useAction();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (c) setForm({ companyName: c.companyName, clientTypeId: c.clientTypeId, country: c.country, phone: c.phone, notes: c.notes });
  }, [c]);

  if (loading && !c) return <Loading />;
  if (error?.status === 404) return <NotFound message="This client doesn't exist." />;
  if (error) return <div className="page"><ErrorState error={error} onRetry={reload} /></div>;

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await patch(`/clients/${id}`, form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      reload();
    });
  };
  const remove = () =>
    window.confirm(`Delete ${c.companyName}, their logins and projects? This can't be undone.`) &&
    run(async () => {
      await del(`/clients/${id}`);
      navigate('/clients');
    });

  return (
    <div className="page">
      <Link to="/clients" className="back">← Clients</Link>
      <header className="page-head page-head--row">
        <div>
          <span className="eyebrow">{c.typeName || 'Client'}</span>
          <h1>{c.companyName}</h1>
          <p className="muted small">Client since {date(c.createdAt)}</p>
        </div>
        <div className="actions">
          <Link to={`/projects/new?client=${id}`} className="btn btn--ghost">New project</Link>
          <Link to={`/invoices/new?client=${id}`} className="btn btn--brand">New invoice</Link>
        </div>
      </header>

      <div className="detail-grid">
        <div>
          <section className="section section--first">
            <div className="section-head">
              <h2>Projects</h2>
            </div>
            {c.projects.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Project</th><th>Service</th><th>Due</th><th>Status</th></tr></thead>
                  <tbody>
                    {c.projects.map((p) => (
                      <tr key={p.id}>
                        <td><Link to={`/projects/${p.id}`} className="link">{p.name}</Link></td>
                        <td>{p.serviceName}</td>
                        <td>{p.dueDate ? date(p.dueDate) : '—'}</td>
                        <td><ProjectStatus status={p.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="muted">No projects yet.</p>}
          </section>

          <section className="section">
            <h2>Invoices</h2>
            {c.invoices.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead><tr><th>Invoice</th><th>Issued</th><th className="num">Amount</th><th>Status</th></tr></thead>
                  <tbody>
                    {c.invoices.map((i) => (
                      <tr key={i.id}>
                        <td><Link to={`/invoices/${i.id}`} className="link">{i.number}</Link></td>
                        <td>{date(i.issueDate)}</td>
                        <td className="num">{money(i.total, i.currency)}</td>
                        <td><InvoiceStatus invoice={i} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="muted">No invoices yet.</p>}
          </section>

          <section className="section">
            <h2>Details</h2>
            {form && (
              <form onSubmit={save} className="card form">
                <ClientForm value={form} onChange={setForm} clientTypes={lookups.data?.clientTypes || []} />
                <FormError error={actionError} />
                <div className="actions">
                  <button className="btn btn--brand" disabled={busy}>{saved ? 'Saved' : 'Save changes'}</button>
                  <button type="button" className="btn btn--danger" onClick={remove} disabled={busy}>Delete client</button>
                </div>
              </form>
            )}
          </section>
        </div>

        <section className="section section--first">
          <h2>Logins</h2>
          <Logins clientId={id} users={c.users} onChanged={reload} />
        </section>
      </div>
    </div>
  );
}

function Logins({ clientId, users, onChanged }) {
  const [adding, setAdding] = useState(users.length === 0);
  const [person, setPerson] = useState({ name: '', email: '' });
  const [run, busy, error] = useAction();
  const [notice, setNotice] = useState('');

  const add = (e) => {
    e.preventDefault();
    run(async () => {
      await post(`/clients/${clientId}/users`, { ...person, sendInvite: true });
      setPerson({ name: '', email: '' });
      setAdding(false);
      setNotice(`Invite sent to ${person.email}.`);
      onChanged();
    });
  };
  const resend = (u) =>
    run(async () => {
      await post(`/users/${u.id}/invite`);
      setNotice(`New invite sent to ${u.email}.`);
      onChanged();
    });
  const remove = (u) =>
    window.confirm(`Remove ${u.name}'s login?`) &&
    run(async () => {
      await del(`/users/${u.id}`);
      onChanged();
    });

  return (
    <div className="stack">
      {notice && <div className="notice notice--success">{notice}</div>}
      {users.map((u) => (
        <div key={u.id} className="card card--tight">
          <div className="card-head">
            <strong>{u.name}</strong>
            {u.active ? <span className="badge badge--completed">Active</span>
              : <span className="badge badge--on_hold">{u.invitePending ? 'Invited' : 'Invite expired'}</span>}
          </div>
          <a href={`mailto:${u.email}`} className="link small">{u.email}</a>
          <span className="muted small">
            {u.lastLoginAt ? `Last signed in ${dateTime(u.lastLoginAt)}` : 'Has not signed in yet'}
          </span>
          <div className="actions">
            {!u.active && <button className="btn btn--ghost btn--sm" onClick={() => resend(u)} disabled={busy}>Resend invite</button>}
            <button className="btn btn--ghost btn--sm" onClick={() => remove(u)} disabled={busy}>Remove</button>
          </div>
        </div>
      ))}
      {adding ? (
        <form onSubmit={add} className="card form">
          <Field label="Name"><input required value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} /></Field>
          <Field label="Email"><input required type="email" value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} /></Field>
          <div className="actions">
            <button className="btn btn--brand btn--sm" disabled={busy}>Add and send invite</button>
            {users.length > 0 && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setAdding(false)}>Cancel</button>}
          </div>
        </form>
      ) : (
        <button className="btn btn--ghost" onClick={() => setAdding(true)}>Add a login</button>
      )}
      <FormError error={error} />
    </div>
  );
}
