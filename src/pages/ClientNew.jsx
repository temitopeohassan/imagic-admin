import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { get, post } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import ClientForm from '../components/ClientForm.jsx';
import { Field, FormError, useAction } from '../components/Form.jsx';
import { Loading } from '../components/States.jsx';

export default function ClientNew() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const quoteId = params.get('quote');
  const lookups = useApi('/admin/lookups');
  const [client, setClient] = useState({ companyName: '', clientTypeId: null, country: '', phone: '', notes: '' });
  const [contact, setContact] = useState({ name: '', email: '' });
  const [sendInvite, setSendInvite] = useState(true);
  const [run, busy, error] = useAction();

  // Prefill from a website quote request.
  useEffect(() => {
    if (!quoteId) return;
    get(`/quotes/${quoteId}`).then((q) => {
      setClient((c) => ({
        ...c,
        companyName: q.company,
        country: q.country || '',
        phone: q.phone || '',
        notes: [q.serviceRequired && `Asked for: ${q.serviceRequired}`, q.budget && `Budget: ${q.budget}`, q.description]
          .filter(Boolean).join('\n'),
      }));
      setContact({ name: q.name, email: q.email });
    }).catch(() => {});
  }, [quoteId]);

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      const hasContact = contact.name.trim() || contact.email.trim();
      const { id } = await post('/clients', {
        ...client,
        contact: hasContact ? contact : null,
        sendInvite,
        quoteId: quoteId || null,
      });
      navigate(`/clients/${id}`);
    });
  };

  if (lookups.loading) return <Loading />;

  return (
    <div className="page page--narrow">
      <Link to="/clients" className="back">← Clients</Link>
      <header className="page-head">
        <span className="eyebrow">Clients</span>
        <h1>New client</h1>
        {quoteId && <p className="muted">Filled in from a quote request. It will be marked as won.</p>}
      </header>
      <form onSubmit={submit} className="form">
        <section className="card">
          <h2>Company</h2>
          <ClientForm value={client} onChange={setClient} clientTypes={lookups.data?.clientTypes || []} />
        </section>
        <section className="card">
          <h2>Main contact</h2>
          <p className="muted small">Gets a login to the client dashboard. You can add more people later.</p>
          <div className="form-grid">
            <Field label="Name">
              <input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
            </Field>
            <Field label="Email">
              <input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
            </Field>
          </div>
          <label className="check">
            <input type="checkbox" checked={sendInvite} onChange={(e) => setSendInvite(e.target.checked)} />
            Email them an invite to set a password now
          </label>
        </section>
        <FormError error={error} />
        <div className="actions">
          <button className="btn btn--brand" disabled={busy}>{busy ? 'Saving…' : 'Create client'}</button>
        </div>
      </form>
    </div>
  );
}
