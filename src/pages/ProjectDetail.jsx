import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { del, patch, post } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import { date, dateTime, money, STAGE_STATUS, TASK_STATUS } from '../lib/format.js';
import ProjectFields from '../components/ProjectFields.jsx';
import { FormError, Select, useAction } from '../components/Form.jsx';
import { ErrorState, Loading } from '../components/States.jsx';
import { InvoiceStatus, ProjectStatus, Progress } from '../components/Badges.jsx';
import NotFound from './NotFound.jsx';
import { AddInline, IconButton } from '../components/Inline.jsx';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: p, error, loading, reload } = useApi(`/admin/projects/${id}`);
  const [editing, setEditing] = useState(false);
  const [run, busy, actionError] = useAction();

  if (loading && !p) return <Loading />;
  if (error?.status === 404) return <NotFound message="This project doesn't exist." />;
  if (error) return <div className="page"><ErrorState error={error} onRetry={reload} /></div>;

  // Runs a change, then reloads the project.
  const act = (fn) => run(async () => { await fn(); reload(); });

  const allTasks = p.stages.flatMap((s) => s.tasks);
  const done = allTasks.filter((t) => t.status === 'done').length;

  const remove = () =>
    window.confirm(`Delete "${p.name}" with all its stages, tasks and messages?`) &&
    run(async () => {
      await del(`/projects/${id}`);
      navigate(`/clients/${p.client.id}`);
    });

  return (
    <div className="page">
      <Link to="/projects" className="back">← Projects</Link>
      <header className="page-head">
        <span className="eyebrow">{p.service.name} · <Link to={`/clients/${p.client.id}`}>{p.client.companyName}</Link></span>
        <div className="page-title-row">
          <h1>{p.name}</h1>
          <ProjectStatus status={p.status} />
          <button className="btn btn--ghost btn--sm" onClick={() => setEditing((e) => !e)}>
            {editing ? 'Close' : 'Edit details'}
          </button>
        </div>
        {p.summary && <p className="muted lead">{p.summary}</p>}
        <div className="meta-row">
          {p.startDate && <span>Started {date(p.startDate)}</span>}
          {p.dueDate && <span>Due {date(p.dueDate)}</span>}
          <span>Updated {dateTime(p.updatedAt)}</span>
        </div>
        <Progress done={done} total={allTasks.length} />
      </header>

      {editing && (
        <EditDetails project={p} onSaved={() => { setEditing(false); reload(); }} onDelete={remove} />
      )}
      <FormError error={actionError} />

      <div className="detail-grid">
        <section className="section section--first">
          <h2>Stages and tasks</h2>
          <p className="muted small">
            A stage’s status follows its tasks. Tasks marked hidden aren’t shown to the client.
          </p>
          <div className="stack">
            {p.stages.map((s, i) => (
              <StageCard key={s.id} stage={s} first={i === 0} last={i === p.stages.length - 1}
                act={act} busy={busy} />
            ))}
          </div>
          <AddInline placeholder="New stage name" label="Add stage"
            onAdd={(name) => act(() => post(`/projects/${id}/stages`, { name }))} />
        </section>

        <div>
          <section className="section section--first">
            <h2>Messages</h2>
            <Messages project={p} onChanged={reload} />
          </section>
          <section className="section">
            <div className="section-head">
              <h2>Invoices</h2>
              <Link to={`/invoices/new?client=${p.client.id}&project=${p.id}`} className="link">New invoice</Link>
            </div>
            {p.invoices.length ? (
              <ul className="feed">
                {p.invoices.map((i) => (
                  <li key={i.id} className="feed-item feed-item--row">
                    <Link to={`/invoices/${i.id}`} className="link">{i.number}</Link>
                    <span>{money(i.total, i.currency)}</span>
                    <InvoiceStatus invoice={i} />
                  </li>
                ))}
              </ul>
            ) : <p className="muted">No invoices for this project.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

function EditDetails({ project: p, onSaved, onDelete }) {
  const [fields, setFields] = useState({
    name: p.name, summary: p.summary, status: p.status, startDate: p.startDate || '', dueDate: p.dueDate || '',
  });
  const [run, busy, error] = useAction();
  const save = (e) => {
    e.preventDefault();
    run(async () => {
      await patch(`/projects/${p.id}`, fields);
      onSaved();
    });
  };
  return (
    <form onSubmit={save} className="card form section--first">
      <ProjectFields value={fields} onChange={setFields} />
      <FormError error={error} />
      <div className="actions">
        <button className="btn btn--brand" disabled={busy}>Save</button>
        <button type="button" className="btn btn--danger" onClick={onDelete}>Delete project</button>
      </div>
    </form>
  );
}

function StageCard({ stage: s, first, last, act, busy }) {
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(s.name);
  useEffect(() => setName(s.name), [s.name]);

  const saveStage = (changes) => act(() => patch(`/stages/${s.id}`, { name: s.name, status: s.status, ...changes }));

  return (
    <div className={`card stage-card stage-card--${s.status}`}>
      <div className="card-head">
        {renaming ? (
          <form className="inline-form" onSubmit={(e) => { e.preventDefault(); saveStage({ name }); setRenaming(false); }}>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
            <button className="btn btn--brand btn--sm">Save</button>
          </form>
        ) : (
          <h3 onDoubleClick={() => setRenaming(true)}>{s.name}</h3>
        )}
        <div className="row-tools">
          <Select value={s.status} onChange={(status) => saveStage({ status })} className="select--sm"
            options={Object.entries(STAGE_STATUS).map(([value, label]) => ({ value, label }))} />
          <IconButton title="Rename" onClick={() => setRenaming((r) => !r)}>✎</IconButton>
          <IconButton title="Move up" disabled={first || busy} onClick={() => act(() => post(`/stages/${s.id}/move`, { direction: 'up' }))}>↑</IconButton>
          <IconButton title="Move down" disabled={last || busy} onClick={() => act(() => post(`/stages/${s.id}/move`, { direction: 'down' }))}>↓</IconButton>
          <IconButton title="Delete stage" onClick={() =>
            window.confirm(`Delete the "${s.name}" stage and its ${s.tasks.length} task(s)?`) && act(() => del(`/stages/${s.id}`))}>✕</IconButton>
        </div>
      </div>
      <ul className="task-list">
        {s.tasks.map((t, i) => (
          <TaskRow key={t.id} task={t} first={i === 0} last={i === s.tasks.length - 1} act={act} busy={busy} />
        ))}
      </ul>
      <AddInline placeholder="New task" label="Add task" small
        onAdd={(title) => act(() => post(`/stages/${s.id}/tasks`, { title }))} />
    </div>
  );
}

function TaskRow({ task: t, first, last, act, busy }) {
  const [title, setTitle] = useState(t.title);
  useEffect(() => setTitle(t.title), [t.title]);
  const save = (changes) =>
    act(() => patch(`/tasks/${t.id}`, {
      title: t.title, status: t.status, dueDate: t.dueDate, clientVisible: t.clientVisible, ...changes,
    }));

  return (
    <li className={`task-row task-row--${t.status} ${t.clientVisible ? '' : 'task-row--hidden'}`}>
      <Select value={t.status} onChange={(status) => save({ status })} className="select--sm"
        options={Object.entries(TASK_STATUS).map(([value, label]) => ({ value, label }))} />
      <input className="task-title-input" value={title} onChange={(e) => setTitle(e.target.value)}
        onBlur={() => title.trim() && title !== t.title && save({ title: title.trim() })}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <input type="date" className="task-date" value={t.dueDate || ''} title="Due date"
        onChange={(e) => save({ dueDate: e.target.value || null })} />
      <IconButton title={t.clientVisible ? 'Visible to client (click to hide)' : 'Hidden from client (click to show)'}
        onClick={() => save({ clientVisible: !t.clientVisible })}>{t.clientVisible ? '👁' : '🚫'}</IconButton>
      <IconButton title="Move up" disabled={first || busy} onClick={() => act(() => post(`/tasks/${t.id}/move`, { direction: 'up' }))}>↑</IconButton>
      <IconButton title="Move down" disabled={last || busy} onClick={() => act(() => post(`/tasks/${t.id}/move`, { direction: 'down' }))}>↓</IconButton>
      <IconButton title="Delete task" onClick={() => window.confirm(`Delete "${t.title}"?`) && act(() => del(`/tasks/${t.id}`))}>✕</IconButton>
    </li>
  );
}

function Messages({ project, onChanged }) {
  const [body, setBody] = useState('');
  const [notify, setNotify] = useState(true);
  const [run, busy, error] = useAction();
  const endRef = useRef(null);
  useEffect(() => endRef.current?.scrollIntoView({ block: 'nearest' }), [project.updates.length]);

  const send = (e) => {
    e.preventDefault();
    run(async () => {
      await post(`/projects/${project.id}/updates`, { body, notifyClient: notify });
      setBody('');
      onChanged();
    });
  };
  const remove = (u) => window.confirm('Delete this message?') && run(async () => { await del(`/updates/${u.id}`); onChanged(); });

  return (
    <div className="thread">
      <ul className="thread-list">
        {project.updates.length === 0 && <li className="muted">No messages yet.</li>}
        {project.updates.map((u) => (
          <li key={u.id} className={u.author.fromStudio ? 'msg msg--studio' : 'msg msg--client'}>
            <div className="msg-meta">
              <strong>{u.author.fromStudio ? `${u.author.name} (studio)` : u.author.name}</strong>
              <span>
                {dateTime(u.createdAt)}{' '}
                <button className="icon-btn icon-btn--inline" title="Delete message" onClick={() => remove(u)}>✕</button>
              </span>
            </div>
            <p>{u.body}</p>
          </li>
        ))}
        <li ref={endRef} aria-hidden />
      </ul>
      <form onSubmit={send} className="thread-form">
        <textarea rows={3} placeholder="Write an update for the client…" value={body} maxLength={5000}
          onChange={(e) => setBody(e.target.value)} />
        <label className="check">
          <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} />
          Email the client about this message
        </label>
        <FormError error={error} />
        <button className="btn btn--brand" disabled={busy || !body.trim()}>{busy ? 'Posting…' : 'Post message'}</button>
      </form>
    </div>
  );
}
