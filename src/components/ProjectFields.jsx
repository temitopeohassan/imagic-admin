import { PROJECT_STATUS } from '../lib/format.js';
import { Field, Select } from './Form.jsx';

// value: { name, summary, status, startDate, dueDate }
export default function ProjectFields({ value, onChange }) {
  const set = (k) => (v) => onChange({ ...value, [k]: v });
  return (
    <div className="form-grid">
      <Field label="Project name" wide>
        <input required value={value.name} onChange={(e) => set('name')(e.target.value)} />
      </Field>
      <Field label="Summary (the client sees this)" wide>
        <textarea rows={2} value={value.summary} onChange={(e) => set('summary')(e.target.value)} />
      </Field>
      <Field label="Status">
        <Select value={value.status} onChange={set('status')}
          options={Object.entries(PROJECT_STATUS).map(([v, label]) => ({ value: v, label }))} />
      </Field>
      <span />
      <Field label="Start date">
        <input type="date" value={value.startDate || ''} onChange={(e) => set('startDate')(e.target.value)} />
      </Field>
      <Field label="Due date">
        <input type="date" value={value.dueDate || ''} onChange={(e) => set('dueDate')(e.target.value)} />
      </Field>
    </div>
  );
}
