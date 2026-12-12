import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { del, post } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { date, dateTime, money } from '../lib/format.js';
import { Field, FormError, useAction } from '../components/Form.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { InvoiceStatus } from '../components/Badges.jsx';
import NotFound from './NotFound.jsx';

const PAYMENT_STATUS = { pending: 'Started', success: 'Paid', failed: 'Failed', abandoned: 'Abandoned' };

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: inv, error, loading, reload } = useApi(`/admin/invoices/${id}`);
  const [run, busy, actionError] = useAction();
  const [notice, setNotice] = useState('');
  const [markingPaid, setMarkingPaid] = useState(false);

  if (loading && !inv) return <Loading />;
  if (error?.status === 404) return <NotFound message="This invoice doesn't exist." />;
  if (error) return <div className="page"><ErrorState error={error} onRetry={reload} /></div>;

  const active = inv.contacts.filter((c) => c.active).length;

  const send = () => {
    const reminder = inv.status === 'sent';
    const msg = reminder
      ? `Email a reminder for ${inv.number} to ${inv.contacts.length} contact(s)?`
      : `Send ${inv.number} for ${money(inv.total, inv.currency)} to ${inv.client.companyName}? It can't be edited afterwards.`;
    if (!window.confirm(msg)) return;
    run(async () => {
      const r = await post(`/invoices/${id}/send`);
      setNotice(r.recipients
        ? `${reminder ? 'Reminder' : 'Invoice'} emailed to ${r.emailed} of ${r.recipients} contact(s).`
        : 'Marked as sent, but this client has no logins to email. Add one on the client page.');
      reload();
    });
  };
  const voidIt = () =>
    window.confirm(`Void ${inv.number}? The client will no longer be able to pay it.`) &&
    run(async () => { await post(`/invoices/${id}/void`); reload(); });
  const remove = () =>
    window.confirm(`Delete draft ${inv.number}?`) &&
    run(async () => { await del(`/invoices/${id}`); navigate('/invoices'); });

  return (
    <div className="page">
      <Link to="/invoices" className="back">← Invoices</Link>
      {notice && <div className="notice notice--success">{notice}</div>}

      <div className="detail-grid">
        <article className="invoice">
          <header className="invoice-head">
            <div>
              <span className="eyebrow">Invoice</span>
              <h1>{inv.number}</h1>
              {inv.projectName && <p className="muted">{inv.projectName}</p>}
            </div>
            <InvoiceStatus invoice={inv} />
          </header>
          <div className="invoice-parties">
            <div>
              <span className="label">Billed to</span>
              <Link to={`/clients/${inv.client.id}`} className="link"><strong>{inv.client.companyName}</strong></Link>
            </div>
            <div>
              <span className="label">Issued</span>
              <span>{inv.status === 'draft' ? 'Not sent yet' : date(inv.issueDate)}</span>
              {inv.dueDate && (<><span className="label">Due</span><span>{date(inv.dueDate)}</span></>)}
              {inv.paidAt && (<><span className="label">Paid</span><span>{date(inv.paidAt)}</span></>)}
            </div>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Description</th><th className="num">Qty</th><th className="num">Unit price</th><th className="num">Amount</th></tr></thead>
              <tbody>
                {inv.items.map((it) => (
                  <tr key={it.id}>
                    <td>{it.description}</td>
                    <td className="num">{it.quantity}</td>
                    <td className="num">{money(it.unitAmount, inv.currency)}</td>
                    <td className="num">{money(it.amount, inv.currency)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><td colSpan={3} className="num"><strong>Total ({inv.currency})</strong></td><td className="num"><strong>{money(inv.total, inv.currency)}</strong></td></tr>
              </tfoot>
            </table>
          </div>
          {inv.notes && <p className="invoice-notes">{inv.notes}</p>}
        </article>

        <aside className="stack">
          <section className="card">
            <h2>Actions</h2>
            {inv.status === 'draft' && (
              <>
                <p className="muted small">
                  Sending emails {inv.contacts.length ? `${inv.contacts.length} contact(s)` : 'nobody yet (no logins)'} and lets them pay online.
                </p>
                <div className="actions">
                  <button className="btn btn--brand" onClick={send} disabled={busy}>Send invoice</button>
                  <Link to={`/invoices/${id}/edit`} className="btn btn--ghost">Edit</Link>
                  <button className="btn btn--danger" onClick={remove} disabled={busy}>Delete</button>
                </div>
              </>
            )}
            {inv.status === 'sent' && (
              <>
                {active === 0 && <p className="muted small">No contact has set a password yet, so nobody can pay online.</p>}
                <div className="actions">
                  <button className="btn btn--ghost" onClick={send} disabled={busy}>Send reminder</button>
                  <button className="btn btn--brand" onClick={() => setMarkingPaid(true)} disabled={busy}>Mark as paid</button>
                  <button className="btn btn--danger" onClick={voidIt} disabled={busy}>Void</button>
                </div>
                {inv.sentAt && <p className="muted small">Last emailed {dateTime(inv.sentAt)}</p>}
              </>
            )}
            {inv.status === 'paid' && <p>Paid on {date(inv.paidAt)}.</p>}
            {inv.status === 'void' && <p className="muted">This invoice was voided.</p>}
            <FormError error={actionError} />
            {inv.status !== 'draft' && (
              <p className="small">
                Client link: <a href={inv.clientLink} target="_blank" rel="noreferrer" className="link">open in dashboard</a>
              </p>
            )}
          </section>

          {markingPaid && (
            <MarkPaid invoice={inv} onDone={() => { setMarkingPaid(false); reload(); }} onCancel={() => setMarkingPaid(false)} />
          )}

          <section className="card">
            <h2>Payments</h2>
            {inv.payments.length ? (
              <ul className="payments">
                {inv.payments.map((p) => (
                  <li key={p.id}>
                    <div className="card-head">
                      <strong>{money(p.amount, p.currency)}</strong>
                      <span className={`badge ${p.status === 'success' ? 'badge--inv-paid' : ''}`}>{PAYMENT_STATUS[p.status]}</span>
                    </div>
                    <span className="muted small">
                      {p.provider === 'manual' ? 'Recorded by hand' : 'Paystack'} · {dateTime(p.paidAt || p.createdAt)}
                    </span>
                    {p.note && <span className="small">{p.note}</span>}
                    {p.provider !== 'manual' && <code className="small">{p.reference}</code>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small">No payment attempts yet.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function MarkPaid({ invoice, onDone, onCancel }) {
  const [note, setNote] = useState('');
  const [paidOn, setPaidOn] = useState(new Date().toISOString().slice(0, 10));
  const [notify, setNotify] = useState(true);
  const [run, busy, error] = useAction();
  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      await post(`/invoices/${invoice.id}/mark-paid`, { note, paidOn, notifyClient: notify });
      onDone();
    });
  };
  return (
    <form onSubmit={submit} className="card form">
      <h2>Record a payment</h2>
      <p className="muted small">For payments made outside Paystack, such as a bank transfer.</p>
      <Field label="Paid on"><input type="date" required value={paidOn} onChange={(e) => setPaidOn(e.target.value)} /></Field>
      <Field label="Note"><input value={note} placeholder="e.g. Bank transfer, ref 12345" onChange={(e) => setNote(e.target.value)} /></Field>
      <label className="check">
        <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email the client a receipt
      </label>
      <FormError error={error} />
      <div className="actions">
        <button className="btn btn--brand" disabled={busy}>Mark {money(invoice.total, invoice.currency)} as paid</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
