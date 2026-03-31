import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const FIREBASE_ERRORS = {
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/popup-closed-by-user': 'Sign-in popup was closed. Please try again.',
  'auth/cancelled-popup-request': '',
};

export default function LoginPage() {
  const { loginWithEmail, registerWithEmail, loginWithGoogle } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const navigate = useNavigate();

  const handle = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const getErrorMessage = (err) => {
    const code = err?.code;
    if (code && FIREBASE_ERRORS[code] !== undefined) return FIREBASE_ERRORS[code];
    return err?.message || 'Authentication failed. Please try again.';
  };

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(form.email, form.password);
      } else {
        if (!form.name.trim()) {
          toast.error('Please enter your full name.');
          return;
        }
        await registerWithEmail(form.email, form.password, form.name.trim());
      }
      toast.success(mode === 'login' ? 'Welcome back! 👋' : 'Account created! Welcome aboard 🎉');
      navigate('/dashboard');
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg) toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await loginWithGoogle();
      toast.success('Signed in with Google! 🎉');
      navigate('/dashboard');
    } catch (err) {
      const msg = getErrorMessage(err);
      if (msg) toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* ── HERO PANEL ── */}
      <div className="login-hero">
        <div className="hero-grid"></div>
        <div className="login-hero-content">
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>📊</div>
          <h1>Smart Weekly<br /><span>Report System</span></h1>
          <p>
            A real-time collaborative platform for educational institutions to manage,
            track, and generate weekly academic reports — all in one place.
          </p>
          <div className="hero-stats">
            <div className="hero-stat">
              <div className="num">17</div>
              <div className="lbl">Report Sections</div>
            </div>
            <div className="hero-stat">
              <div className="num">3</div>
              <div className="lbl">User Roles</div>
            </div>
            <div className="hero-stat">
              <div className="num">∞</div>
              <div className="lbl">Collaborators</div>
            </div>
            <div className="hero-stat">
              <div className="num">PDF</div>
              <div className="lbl">Auto Reports</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── FORM PANEL ── */}
      <div className="login-form-panel">
        <div style={{ marginBottom: 28 }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginBottom: 6 }}>
            {mode === 'login' ? 'Welcome Back 👋' : 'Create Account'}
          </h2>
          <p className="subtitle">
            {mode === 'login'
              ? 'Sign in to your institution account'
              : 'Register to start contributing to reports'}
          </p>
        </div>

        {/* Google Sign-In */}
        <button
          className="btn-google"
          onClick={handleGoogle}
          disabled={loading}
          style={{ marginBottom: 20 }}
        >
          <svg width="18" height="18" viewBox="0 0 18 18">
            <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4"/>
            <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853"/>
            <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05"/>
            <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335"/>
          </svg>
          Continue with Google
        </button>

        <div className="divider"><span>or</span></div>

        {/* Email/Password Form */}
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {mode === 'register' && (
            <div className="form-group">
              <label>Full Name</label>
              <input
                className="form-input"
                name="name"
                value={form.name}
                onChange={handle}
                placeholder="Dr. Firstname Lastname"
                required
                disabled={loading}
              />
            </div>
          )}

          <div className="form-group">
            <label>Email Address</label>
            <input
              className="form-input"
              type="email"
              name="email"
              value={form.email}
              onChange={handle}
              placeholder="you@institution.edu"
              autoComplete="email"
              required
              disabled={loading}
            />
          </div>

          <div className="form-group" style={{ position: 'relative' }}>
            <label>Password</label>
            <input
              className="form-input"
              type={showPass ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handle}
              placeholder="••••••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
              required
              disabled={loading}
              style={{ paddingRight: 44 }}
            />
            <button
              type="button"
              onClick={() => setShowPass(s => !s)}
              style={{
                position: 'absolute', right: 12, bottom: 10,
                background: 'none', border: 'none', cursor: 'pointer',
                color: '#94a3b8', fontSize: '1rem', padding: 0,
              }}
              tabIndex={-1}
            >
              {showPass ? '🙈' : '👁️'}
            </button>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ marginTop: 4 }}
          >
            {loading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <span style={{
                  width: 16, height: 16, borderRadius: '50%',
                  border: '2px solid rgba(255,255,255,0.3)',
                  borderTopColor: 'white',
                  animation: 'spin 0.7s linear infinite',
                  display: 'inline-block',
                }} />
                Please wait...
              </span>
            ) : mode === 'login' ? 'Sign In →' : 'Create Account →'}
          </button>
        </form>

        {/* Demo Access for Clients */}
        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ flex: 1, height: 1, background: '#334155' }} />
            <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '1.2px' }}>Demonstration Mode</span>
            <div style={{ flex: 1, height: 1, background: '#334155' }} />
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            style={{
              width: '100%',
              padding: '12px',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.02)',
              border: '1px solid rgba(255,255,255,0.08)',
              color: '#94a3b8',
              fontSize: '0.82rem',
              fontWeight: 700,
              transition: 'var(--t-spring)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10
            }}
            onMouseOver={(e) => { e.currentTarget.style.background = 'rgba(99,102,241,0.1)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = '#6366f1'; }}
            onMouseOut={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; e.currentTarget.style.color = '#94a3b8'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
          >
            <span>💎</span> Quick Launch Dashboard
          </button>
        </div>

        {/* Toggle login/register */}
        <div className="login-toggle" style={{ marginTop: 28 }}>
          {mode === 'login' ? (
            <span>
              Don't have an account?{' '}
              <button onClick={() => { setMode('register'); setForm(f => ({ ...f, password: '' })); }}>
                Register
              </button>
            </span>
          ) : (
            <span>
              Already have an account?{' '}
              <button onClick={() => { setMode('login'); setForm(f => ({ ...f, password: '' })); }}>
                Sign In
              </button>
            </span>
          )}
        </div>

        <p style={{ textAlign: 'center', fontSize: '0.72rem', color: '#94a3b8', marginTop: 24 }}>
          Powered by Firebase Authentication · Smart Report System
        </p>
      </div>
    </div>
  );
}
