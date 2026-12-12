import { Link } from 'react-router-dom';

export default function NotFound({ message = "We couldn't find that page." }) {
  return (
    <div className="page">
      <h1>Not found</h1>
      <p className="muted">{message}</p>
      <p><Link to="/" className="link">Back to overview</Link></p>
    </div>
  );
}
