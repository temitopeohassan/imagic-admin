import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { post } from '../lib/api.js';
import { useApi } from '../lib/useApi.js';
import ProjectFields from '../components/ProjectFields.jsx';
import { Field, FormError, Select, useAction } from '../components/Form.jsx';
import { Loading } from '../components/States.jsx';

export default function ProjectNew() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const lookups = useApi('/admin/lookups');
  const [clientId, setClientId] = useState(params.get('client') || '');
  const [serviceId, setServiceId] = useState('');
  const [fields, setFields] = useState({
    name: '', summary: '', status: 'planning', startDate: new Date().toISOString().slice(0, 10), dueDate: '',
  });
  const [run, busy, error] = useAction();

  if (lookups.loading) return <Loading />;
  const services = (lookups.data?.services || []).filter((s) => s.active);

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      const { id } = await post('/projects', { clientId, serviceId: Number(serviceId), ...fields });
      navigate(`/projects/${id}`);
    });
  };

  return (
    <div className="page page--narrow">
      <Link to="/projects" className="back">← Projects</Link>
      <header className="page-head">
        <span className="eyebrow">Projects</span>
        <h1>New project</h1>
        <p className="muted">The project starts with the service’s stages and tasks. You can change them afterwards.</p>
      </header>
      <form onSubmit={submit} className="card form">
        <div className="form-grid">
          <Field label="Client">
            <Select required value={clientId} onChange={setClientId} placeholder="Choose a client"
              options={(lookups.data?.clients || []).map((c) => ({ value: c.id, label: c.name }))} />
          </Field>
          <Field label="Service">
            <Select required value={serviceId} onChange={setServiceId} placeholder="Choose a service"
              options={services.map((s) => ({ value: s.id, label: s.name }))} />
          </Field>
        </div>
        <ProjectFields value={fields} onChange={setFields} />
        <FormError error={error} />
        <div className="actions">
          <button className="btn btn--brand" disabled={busy}>{busy ? 'Creating…' : 'Create project'}</button>
        </div>
      </form>
    </div>
  );
}
