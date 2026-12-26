import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function Login() {
  const { login } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@restrosoft.com');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      if (!err.response) setError('Backend se connect nahi ho paaya. Check VITE_API_URL / backend server.');
      else setError(err.response?.data?.message || `Login failed (${err.response.status})`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-hero">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="brand-mark">R</div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#FFFBE9' }}>Restrosoft</div>
            <div style={{ fontSize: 10, letterSpacing: 1.5, color: '#D2A97A' }}>AIVENSYS SOFTWARE SOLUTIONS</div>
          </div>
        </div>
        <div>
          <div style={{ display: 'inline-block', padding: '7px 14px', borderRadius: 999, background: 'rgba(210,169,122,0.14)', border: '1px solid rgba(210,169,122,0.28)', color: '#F2E4D6', fontSize: 11, fontWeight: 700, letterSpacing: 0.8, marginBottom: 18 }}>
            BUILT FOR RESTAURANTS Â· CAFÃ‰S Â· QSRs Â· BAKERIES Â· CLOUD KITCHENS Â· FOOD COURTS
          </div>
          <h1>One platform.<br />Every restaurant operation.</h1>
          <p>A unified operating system for front desk, service team, kitchen and management â€” designed to keep daily work organised and business information within reach.</p>
          <div className="login-features">
            <div className="login-feature">â‚¹ POS Billing &amp; Payments</div>
            <div className="login-feature">â–¦ Tables &amp; QR Management</div>
            <div className="login-feature">ðŸ³ Kitchen &amp; KOT</div>
            <div className="login-feature">ðŸ“¦ Inventory &amp; Purchase</div>
            <div className="login-feature">ðŸ‘¤ Customers &amp; Loyalty</div>
            <div className="login-feature">ðŸ“Š Reports &amp; Control</div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: '#D2A97A' }}>Innovate beyond limits Â· AIVENSYS</div>
      </div>
      <div className="login-panel">
        <div className="theme-toggle">
          <button className={'theme-btn' + (theme === 'light' ? ' active' : '')} onClick={() => setTheme('light')}>â˜€ Light</button>
          <button className={'theme-btn' + (theme === 'dark' ? ' active' : '')} onClick={() => setTheme('dark')}>â˜¾ Dark</button>
        </div>
        <div className="login-card">
          <h2>Welcome back</h2>
          <p className="sub">Sign in to your Restrosoft workspace</p>
          {error && <div className="error-msg">{error}</div>}
          <form onSubmit={submit}>
            <div className="field">
              <label>Email</label>
              <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label>Password</label>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button className="btn" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
          </form>
          <div className="hint">
            <strong>Demo logins</strong><br />
            Admin: admin@restrosoft.com / admin123<br />
            Waiter: waiter@restrosoft.com / waiter123<br />
            Live demo works without backend. Local setup: run <code>npm run seed</code> in backend first.
          </div>
        </div>
      </div>
    </div>
  );
}

