// This is the Login page for the frontend demonstration.
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, LockKeyhole, Mail } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import usePageTitle from '../hooks/usePageTitle.js';

export default function Login() {
  usePageTitle('Login');
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  function handleLogin(event) {
    event.preventDefault();
    if (!email.trim()) return setErrorMessage('Please enter your email address.');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErrorMessage('Please enter a valid email address.');
    if (!password) return setErrorMessage('Please enter your password.');
    if (email.trim().toLowerCase() === 'demo@sweety.app' && password === 'sweety123') {
      localStorage.setItem('sweety-demo-user', JSON.stringify({ name: 'Demo user', email }));
    } else {
      return setErrorMessage('Email or password is incorrect. Try the demo account or Register.');
    }
    navigate(location.state?.from || '/', { replace: true, state: { notice: 'Login successful.' } });
  }

  return (
    <main className="auth-page">
      {/* This is the theme switch for the Login page. */}
      <ThemeToggle className="auth-theme-toggle" />
      <section className="auth-card">
        {/* This is the Sweety brand and Login heading. */}
        <Link className="brand auth-brand" to="/login"><span className="brand-mark"><Activity size={20} aria-hidden="true" /></span><span>Sweety</span></Link>
        <div className="auth-intro"><h1>Login</h1><p>View and manage your readings.</p></div>
        {location.state?.sessionError && <p className="validation-error auth-error" role="alert">{location.state.sessionError}</p>}
        {/* This is the Login form with email, password, and validation feedback. */}
        <form className="auth-form" onSubmit={handleLogin} noValidate>
          <div className="form-field"><label htmlFor="login-email">Email address</label><div className="input-with-icon"><Mail size={18} aria-hidden="true" /><input id="login-email" type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setErrorMessage(''); }} placeholder="you@example.com" aria-invalid={Boolean(errorMessage)} /></div></div>
          <div className="form-field"><label htmlFor="login-password">Password</label><div className="input-with-icon"><LockKeyhole size={18} aria-hidden="true" /><input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setErrorMessage(''); }} placeholder="Enter your password" aria-invalid={Boolean(errorMessage)} aria-describedby={errorMessage ? 'login-error' : undefined} /></div></div>
          {errorMessage && <p className="validation-error auth-error" id="login-error" role="alert">{errorMessage}</p>}
          <button className="primary-button auth-submit" type="submit">Login <ArrowRight size={17} aria-hidden="true" /></button>
        </form>
        {/* This links to Register and displays the demo credentials. */}
        <p className="auth-switch">New to Sweety? <Link to="/register">Register</Link></p>
        <div className="demo-note"><strong>Demo account</strong><span>demo@sweety.app · sweety123</span></div>
      </section>
      <p className="auth-disclaimer">This demo stores sample information in your browser only.</p>
    </main>
  );
}
