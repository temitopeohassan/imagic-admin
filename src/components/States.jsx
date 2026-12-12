export function Loading({ full }) {
  return <div className={full ? 'state state--full' : 'state'}>Loading…</div>;
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state state--error">
      <p>{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button className="btn btn--ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ children }) {
  return <div className="state state--empty">{children}</div>;
}
