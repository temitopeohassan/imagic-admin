import { useState } from 'react';

export function IconButton({ children, ...rest }) {
  return <button type="button" className="icon-btn" aria-label={rest.title} {...rest}>{children}</button>;
}

export function AddInline({ placeholder, label, onAdd, small }) {
  const [value, setValue] = useState('');
  return (
    <form className={small ? 'inline-form inline-form--small' : 'inline-form inline-form--add'}
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        onAdd(value.trim());
        setValue('');
      }}>
      <input placeholder={placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
      <button className="btn btn--ghost btn--sm" disabled={!value.trim()}>{label}</button>
    </form>
  );
}
