import logo from '../logo.png';

export default function AuthCard({ title, children }) {
  return (
    <div className="auth">
      <div className="auth-card">
        <img src={logo} alt="iMagic Studio" className="auth-logo" />
        <span className="eyebrow">Studio admin</span>
        <h1>{title}</h1>
        {children}
      </div>
    </div>
  );
}
