// Services (with the stage/task templates new projects start from) and client types.
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { del, patch, post } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { Field, FormError, useAction } from '../components/Form.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { AddInline, IconButton } from '../components/Inline.jsx';

export default function Settings() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'services';
  return (
    <div className="page">
      <header className="page-head">
        <span className="eyebrow">Settings</span>
        <h1>Services &amp; client types</h1>
        <p className="muted lead">
          Each service’s stages and tasks are copied into new projects for it. A client’s type decides which
          services appear on their dashboard. Changes here don’t alter existing projects.
        </p>
      </header>
      <div className="tabs">
        <button className={tab === 'services' ? 'tab tab--active' : 'tab'} onClick={() => setParams({ tab: 'services' })}>Services</button>
        <button className={tab === 'types' ? 'tab tab--active' : 'tab'} onClick={() => setParams({ tab: 'types' })}>Client types</button>
      </div>
      {tab === 'services' ? <Services /> : <ClientTypes />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Services
// ---------------------------------------------------------------------------

function Services() {
  const { data, error, loading, reload } = useApi('/admin/services');
  const [selected, setSelected] = useState(null);
  const [run, busy, actionError] = useAction();
  const act = (fn) => run(async () => { await fn(); reload(); });

  useEffect(() => {
    if (data && !data.services.some((s) => s.id === selected)) setSelected(data.services[0]?.id ?? null);
  }, [data, selected]);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  const service = data.services.find((s) => s.id === selected);

  return (
    <div className="settings-grid">
      <nav className="side-list">
        {data.services.map((s, i) => (
          <div key={s.id} className={s.id === selected ? 'side-item side-item--active' : 'side-item'}>
            <button className="side-item-name" onClick={() => setSelected(s.id)}>
              {s.name}{!s.active && <span className="muted small"> (off)</span>}
            </button>
            <IconButton title="Move up" disabled={i === 0 || busy} onClick={() => act(() => post(`/services/${s.id}/move`, { direction: 'up' }))}>↑</IconButton>
            <IconButton title="Move down" disabled={i === data.services.length - 1 || busy} onClick={() => act(() => post(`/services/${s.id}/move`, { direction: 'down' }))}>↓</IconButton>
          </div>
        ))}
        <AddInline placeholder="New service" label="Add" small
          onAdd={(name) => run(async () => { const r = await post('/services', { name }); setSelected(r.id); reload(); })} />
      </nav>
      <div>
        <FormError error={actionError} />
        {service && <ServiceEditor key={service.id} service={service} act={act} busy={busy}
          onDeleted={() => { setSelected(null); reload(); }} />}
      </div>
    </div>
  );
}

function ServiceEditor({ service: s, act, busy, onDeleted }) {
  const [form, setForm] = useState({ name: s.name, description: s.description, active: s.active });
  const [run, saving, error] = useAction();
  const [saved, setSaved] = useState(false);

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await patch(`/services/${s.id}`, form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      act(async () => {});
    });
  };
  const remove = () =>
    window.confirm(`Delete the ${s.name} service and its templates?`) &&
    run(async () => { await del(`/services/${s.id}`); onDeleted(); });

  return (
    <div className="stack">
      <form onSubmit={save} className="card form">
        <div className="form-grid">
          <Field label="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Used by">
            <span className="muted">{s.projectCount} project(s)</span>
          </Field>
          <Field label="Description" wide>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>
        <label className="check">
          <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
          Offered (turn off to stop using it for new projects and hide it from dashboards)
        </label>
        <FormError error={error} />
        <div className="actions">
          <button className="btn btn--brand" disabled={saving}>{saved ? 'Saved' : 'Save'}</button>
          {s.projectCount === 0 && <button type="button" className="btn btn--danger" onClick={remove}>Delete service</button>}
        </div>
      </form>

      <h2>Project template</h2>
      {s.stages.map((st, i) => (
        <TemplateStage key={st.id} stage={st} first={i === 0} last={i === s.stages.length - 1} act={act} busy={busy} />
      ))}
      <AddInline placeholder="New stage name" label="Add stage"
        onAdd={(name) => act(() => post(`/services/${s.id}/stages`, { name }))} />
    </div>
  );
}

function TemplateStage({ stage: st, first, last, act, busy }) {
  const [name, setName] = useState(st.name);
  useEffect(() => setName(st.name), [st.name]);
  return (
    <div className="card">
      <div className="card-head">
        <input className="title-input" value={name} onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== st.name && act(() => patch(`/stage-templates/${st.id}`, { name: name.trim() }))}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        <div className="row-tools">
          <IconButton title="Move up" disabled={first || busy} onClick={() => act(() => post(`/stage-templates/${st.id}/move`, { direction: 'up' }))}>↑</IconButton>
          <IconButton title="Move down" disabled={last || busy} onClick={() => act(() => post(`/stage-templates/${st.id}/move`, { direction: 'down' }))}>↓</IconButton>
          <IconButton title="Delete stage" onClick={() => window.confirm(`Delete the "${st.name}" stage from the template?`) && act(() => del(`/stage-templates/${st.id}`))}>✕</IconButton>
        </div>
      </div>
      <ul className="task-list">
        {st.tasks.map((t, i) => (
          <TemplateTask key={t.id} task={t} first={i === 0} last={i === st.tasks.length - 1} act={act} busy={busy} />
        ))}
      </ul>
      <AddInline placeholder="New task" label="Add task" small
        onAdd={(title) => act(() => post(`/stage-templates/${st.id}/tasks`, { title }))} />
    </div>
  );
}

function TemplateTask({ task: t, first, last, act, busy }) {
  const [title, setTitle] = useState(t.title);
  useEffect(() => setTitle(t.title), [t.title]);
  return (
    <li className="task-row">
      <input className="task-title-input" value={title} onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() && title !== t.title && act(() => patch(`/task-templates/${t.id}`, { title: title.trim() }))}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <IconButton title="Move up" disabled={first || busy} onClick={() => act(() => post(`/task-templates/${t.id}/move`, { direction: 'up' }))}>↑</IconButton>
      <IconButton title="Move down" disabled={last || busy} onClick={() => act(() => post(`/task-templates/${t.id}/move`, { direction: 'down' }))}>↓</IconButton>
      <IconButton title="Delete task" onClick={() => act(() => del(`/task-templates/${t.id}`))}>✕</IconButton>
    </li>
  );
}

// ---------------------------------------------------------------------------
// Client types
// ---------------------------------------------------------------------------

function ClientTypes() {
  const types = useApi('/admin/client-types');
  const services = useApi('/admin/services');
  const [adding, setAdding] = useState(false);

  if ((types.loading && !types.data) || (services.loading && !services.data)) return <Loading />;
  if (types.error) return <ErrorState error={types.error} onRetry={types.reload} />;
  const svc = services.data?.services || [];

  return (
    <div className="stack">
      {types.data.clientTypes.map((t) => (
        <TypeEditor key={t.id} type={t} services={svc} onChanged={types.reload} />
      ))}
      {adding ? (
        <TypeEditor type={{ name: '', description: '', serviceIds: [], clientCount: 0 }} services={svc} isNew
          onChanged={() => { setAdding(false); types.reload(); }} onCancel={() => setAdding(false)} />
      ) : (
        <div><button className="btn btn--ghost" onClick={() => setAdding(true)}>Add client type</button></div>
      )}
    </div>
  );
}

function TypeEditor({ type: t, services, onChanged, isNew, onCancel }) {
  const [form, setForm] = useState({ name: t.name, description: t.description, serviceIds: t.serviceIds });
  const [run, busy, error] = useAction();
  const [saved, setSaved] = useState(false);
  const toggle = (id) =>
    setForm((f) => ({
      ...f,
      serviceIds: f.serviceIds.includes(id) ? f.serviceIds.filter((x) => x !== id) : [...f.serviceIds, id],
    }));

  const save = (e) => {
    e.preventDefault();
    run(async () => {
      if (isNew) await post('/client-types', form);
      else await patch(`/client-types/${t.id}`, form);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      onChanged();
    });
  };
  const remove = () =>
    window.confirm(`Delete the "${t.name}" type? ${t.clientCount} client(s) will be left without a type.`) &&
    run(async () => { await del(`/client-types/${t.id}`); onChanged(); });

  return (
    <form onSubmit={save} className="card form">
      <div className="form-grid">
        <Field label="Name"><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Clients">
          <span className="muted">{isNew ? '—' : `${t.clientCount} client(s)`}</span>
        </Field>
        <Field label="Description" wide>
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
      </div>
      <fieldset className="checks">
        <legend>Services on their dashboard</legend>
        {services.map((s) => (
          <label key={s.id} className="check">
            <input type="checkbox" checked={form.serviceIds.includes(s.id)} onChange={() => toggle(s.id)} />
            {s.name}{!s.active && <span className="muted small"> (off)</span>}
          </label>
        ))}
      </fieldset>
      <FormError error={error} />
      <div className="actions">
        <button className="btn btn--brand" disabled={busy}>{isNew ? 'Create type' : saved ? 'Saved' : 'Save'}</button>
        {isNew ? (
          <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        ) : (
          <button type="button" className="btn btn--danger" onClick={remove} disabled={busy}>Delete</button>
        )}
      </div>
    </form>
  );
}
