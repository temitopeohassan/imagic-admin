// New invoice, or edit a draft. Amounts are typed in naira/dollars and sent in kobo/cents.
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { get, post, put } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { money, toMajorText, toMinor } from '../lib/format.js';
import { Field, FormError, Select, useAction } from '../components/Form.jsx';
import { ErrorState, Loading } from '../components/States.jsx';

const blankItem = () => ({ key: Math.random(), description: '', quantity: '1', unit: '' });

export default function InvoiceEditor() {
  const { id } = useParams(); // present when editing a draft
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const lookups = useApi('/admin/lookups');
  const [loadError, setLoadError] = useState(null);
  const [form, setForm] = useState(
    id ? null : {
      clientId: params.get('client') || '',
      projectId: params.get('project') || '',
      currency: 'NGN',
      dueDate: '',
      notes: '',
      items: [blankItem()],
    }
  );
  const [number, setNumber] = useState('');
  const [run, busy, error, setError] = useAction();

  useEffect(() => {
    if (!id) return;
    get(`/invoices/${id}`)
      .then((inv) => {
        if (inv.status !== 'draft') return navigate(`/invoices/${id}`, { replace: true });
        setNumber(inv.number);
        setForm({
          clientId: inv.client.id,
          projectId: inv.projectId || '',
          currency: inv.currency,
          dueDate: inv.dueDate || '',
          notes: inv.notes,
          items: inv.items.map((it) => ({
            key: it.id, description: it.description, quantity: String(it.quantity), unit: toMajorText(it.unitAmount),
          })),
        });
      })
      .catch(setLoadError);
  }, [id, navigate]);

  const lines = useMemo(
    () => (form?.items || []).map((it) => {
      const unitAmount = toMinor(it.unit);
      const quantity = Number(it.quantity);
      return { ...it, unitAmount, quantityNum: quantity, amount: Math.round(quantity * unitAmount) };
    }),
    [form]
  );
  const total = lines.reduce((s, l) => s + (Number.isFinite(l.amount) ? l.amount : 0), 0);

  if (loadError) return <div className="page"><ErrorState error={loadError} /></div>;
  if (!form || lookups.loading) return <Loading />;

  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v, ...(k === 'clientId' ? { projectId: '' } : {}) }));
  const setItem = (key, k, v) =>
    setForm((f) => ({ ...f, items: f.items.map((it) => (it.key === key ? { ...it, [k]: v } : it)) }));
  const projects = (lookups.data?.projects || []).filter((p) => p.clientId === form.clientId);

  const submit = (e) => {
    e.preventDefault();
    const bad = lines.find((l) => !l.description.trim() || !Number.isFinite(l.unitAmount) || !(l.quantityNum > 0));
    if (bad) return setError(new Error('Every line needs a description, a quantity above 0 and a price.'));
    run(async () => {
      const body = {
        projectId: form.projectId || null,
        currency: form.currency,
        dueDate: form.dueDate || null,
        notes: form.notes,
        items: lines.map((l) => ({ description: l.description.trim(), quantity: l.quantityNum, unitAmount: l.unitAmount })),
      };
      if (id) {
        await put(`/invoices/${id}`, body);
        navigate(`/invoices/${id}`);
      } else {
        const inv = await post('/invoices', { clientId: form.clientId, ...body });
        navigate(`/invoices/${inv.id}`);
      }
    });
  };

  return (
    <div className="page page--narrow">
      <Link to={id ? `/invoices/${id}` : '/invoices'} className="back">← {id ? number : 'Invoices'}</Link>
      <header className="page-head">
        <span className="eyebrow">Billing</span>
        <h1>{id ? `Edit draft ${number}` : 'New invoice'}</h1>
        <p className="muted">Saved as a draft. The client only sees it once you send it.</p>
      </header>
      <form onSubmit={submit} className="form">
        <section className="card">
          <div className="form-grid">
            <Field label="Client">
              <Select required disabled={Boolean(id)} value={form.clientId} onChange={set('clientId')} placeholder="Choose a client"
                options={(lookups.data?.clients || []).map((c) => ({ value: c.id, label: c.name }))} />
            </Field>
            <Field label="Project (optional)">
              <Select value={form.projectId} onChange={set('projectId')} placeholder="No project"
                options={projects.map((p) => ({ value: p.id, label: p.name }))} />
            </Field>
            <Field label="Currency" hint="USD needs your Paystack account approved for USD.">
              <Select value={form.currency} onChange={set('currency')}
                options={[{ value: 'NGN', label: 'NGN (naira)' }, { value: 'USD', label: 'USD (US dollars)' }]} />
            </Field>
            <Field label="Due date">
              <input type="date" value={form.dueDate} onChange={(e) => set('dueDate')(e.target.value)} />
            </Field>
          </div>
        </section>

        <section className="card">
          <h2>Line items</h2>
          <div className="items">
            <div className="items-head">
              <span>Description</span><span>Qty</span><span>Unit price ({form.currency})</span><span className="num">Amount</span><span />
            </div>
            {lines.map((l) => (
              <div key={l.key} className="items-row">
                <input placeholder="What this line is for" value={l.description}
                  onChange={(e) => setItem(l.key, 'description', e.target.value)} />
                <input inputMode="decimal" value={l.quantity} onChange={(e) => setItem(l.key, 'quantity', e.target.value)} />
                <input inputMode="decimal" placeholder="0.00" value={l.unit} onChange={(e) => setItem(l.key, 'unit', e.target.value)} />
                <span className="num">{Number.isFinite(l.amount) ? money(l.amount, form.currency) : '—'}</span>
                <button type="button" className="icon-btn" title="Remove line" disabled={form.items.length === 1}
                  onClick={() => setForm((f) => ({ ...f, items: f.items.filter((it) => it.key !== l.key) }))}>✕</button>
              </div>
            ))}
            <div className="items-foot">
              <button type="button" className="btn btn--ghost btn--sm"
                onClick={() => setForm((f) => ({ ...f, items: [...f.items, blankItem()] }))}>Add line</button>
              <strong>Total {money(total, form.currency)}</strong>
            </div>
          </div>
        </section>

        <section className="card">
          <Field label="Notes (shown on the invoice)">
            <textarea rows={3} value={form.notes} onChange={(e) => set('notes')(e.target.value)}
              placeholder="e.g. Second of three milestone payments. Bank details for transfers…" />
          </Field>
        </section>

        <FormError error={error} />
        <div className="actions">
          <button className="btn btn--brand" disabled={busy}>{busy ? 'Saving…' : 'Save draft'}</button>
        </div>
      </form>
    </div>
  );
}
