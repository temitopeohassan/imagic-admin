import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../lib/useApi.js';
import { date, PROJECT_STATUS } from '../lib/format.js';
import { Empty, ErrorState, Loading } from '../components/States.jsx';
import { ProjectStatus, Progress } from '../components/Badges.jsx';
import { Select } from '../components/Form.jsx';

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? 'open';
  const clientId = params.get('client') || '';
  const qs = new URLSearchParams();
  if (status) qs.set('status', status);
  if (clientId) qs.set('clientId', clientId);
  const { data, error, loading, reload } = useApi(`/admin/projects?${qs}`);
  const lookups = useApi('/admin/lookups');

  const setFilter = (k, v) => {
    const next = new URLSearchParams(params);
    next.set(k, v);
    setParams(next);
  };

  return (
    <div className="page">
      <header className="page-head page-head--row">
        <div>
          <span className="eyebrow">Projects</span>
          <h1>Projects</h1>
        </div>
        <Link to={`/projects/new${clientId ? `?client=${clientId}` : ''}`} className="btn btn--brand">New project</Link>
      </header>
      <div className="filters">
        <Select value={status} onChange={(v) => setFilter('status', v)}
          options={[{ value: 'open', label: 'Open (not finished)' }, { value: '', label: 'All statuses' },
            ...Object.entries(PROJECT_STATUS).map(([value, label]) => ({ value, label }))]} />
        <Select value={clientId} onChange={(v) => setFilter('client', v)} placeholder="All clients"
          options={(lookups.data?.clients || []).map((c) => ({ value: c.id, label: c.name }))} />
      </div>
      {loading && !data && <Loading />}
      {error && <ErrorState error={error} onRetry={reload} />}
      {data &&
        (data.projects.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Project</th><th>Client</th><th>Service</th><th>Stage</th><th>Progress</th><th>Due</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.projects.map((p) => (
                  <tr key={p.id}>
                    <td><Link to={`/projects/${p.id}`} className="link">{p.name}</Link></td>
                    <td><Link to={`/clients/${p.client.id}`}>{p.client.companyName}</Link></td>
                    <td>{p.serviceName}</td>
                    <td>{p.currentStage || '—'}</td>
                    <td style={{ minWidth: 140 }}><Progress {...p.progress} /></td>
                    <td>{p.dueDate ? date(p.dueDate) : '—'}</td>
                    <td><ProjectStatus status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No projects match.</Empty>
        ))}
    </div>
  );
}
