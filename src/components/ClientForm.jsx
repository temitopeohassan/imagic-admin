import { Field, Select } from './Form.jsx';

// Company fields shared by "new client" and "edit client".
// value: { companyName, clientTypeId, country, phone, notes }
export default function ClientForm({ value, onChange, clientTypes }) {
  const set = (k) => (v) => onChange({ ...value, [k]: v });
  return (
    <div className="form-grid">
      <Field label="Company name">
        <input required value={value.companyName} onChange={(e) => set('companyName')(e.target.value)} />
      </Field>
      <Field label="Client type" hint="Decides which services show on their dashboard.">
        <Select value={value.clientTypeId ?? ''} placeholder="No type"
          onChange={(v) => set('clientTypeId')(v ? Number(v) : null)}
          options={clientTypes.map((t) => ({ value: t.id, label: t.name }))} />
      </Field>
      <Field label="Country">
        <input value={value.country || ''} onChange={(e) => set('country')(e.target.value)} />
      </Field>
      <Field label="Phone">
        <input value={value.phone || ''} onChange={(e) => set('phone')(e.target.value)} />
      </Field>
      <Field label="Notes (only you see these)" wide>
        <textarea rows={3} value={value.notes || ''} onChange={(e) => set('notes')(e.target.value)} />
      </Field>
    </div>
  );
}
