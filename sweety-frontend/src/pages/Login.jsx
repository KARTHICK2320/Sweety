// This is the Login page backed by the Sweety API.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { loginUser, storeAuthSession } from '../services/api.js';
import usePageTitle from '../hooks/usePageTitle.js';

export default function Login() {
  usePageTitle('Login');
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    if (!email.trim()) return setErrorMessage('Please enter your email address.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErrorMessage('Please enter a valid email address.');
    if (!password) return setErrorMessage('Please enter your password.');
    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const response = await loginUser({ email: email.trim(), password, remember });
      storeAuthSession(response.token, response.user, remember);
      navigate(location.state?.from || '/', { replace: true, state: { notice: 'Login successful.' } });
    } catch (error) {
      setErrorMessage(error.message || 'We could not log in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      {/* This is the theme switch for the Login page. */}
      <ThemeToggle className="auth-theme-toggle" />
      <section className="auth-card">
        {/* This is the Sweety brand and Login heading. */}
        <Link className="brand auth-brand" to="/login"><span className="brand-mark"><Activity size={20} aria-hidden="true" /></span><span>Sweety</span></Link>
        <div className="auth-intro"><h1>Login</h1><p>View and manage your readings.</p></div>
        {location.state?.sessionError && !errorMessage && <p className="validation-error auth-error" role="alert">{location.state.sessionError}</p>}
        {/* This is the Login form with email, password, and validation feedback. */}
        <form className="auth-form" onSubmit={handleLogin} noValidate>
          <div className="form-field"><label htmlFor="login-email">Email address</label><div className="input-with-icon"><Mail size={18} aria-hidden="true" /><input id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setErrorMessage(''); }} placeholder="you@example.com" aria-invalid={Boolean(errorMessage)} /></div></div>
          <div className="form-field"><label htmlFor="login-password">Password</label><div className="input-with-icon"><LockKeyhole size={18} aria-hidden="true" /><input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setErrorMessage(''); }} placeholder="Enter your password" aria-invalid={Boolean(errorMessage)} aria-describedby={errorMessage ? 'login-error' : undefined} /></div></div>
          <label className="remember-me"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /><span>Remember me</span></label>
          {errorMessage && <p className="validation-error auth-error" id="login-error" role="alert">{errorMessage}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Logging in…' : 'Login'} <ArrowRight size={17} aria-hidden="true" /></button>
        </form>
        {/* This links new users to Register. */}
        <p className="auth-switch">New to Sweety? <Link to="/register">Register</Link></p>
      </section>
      <p className="auth-disclaimer">Your readings are saved to your Sweety account.</p>
    </main>
  );
}
