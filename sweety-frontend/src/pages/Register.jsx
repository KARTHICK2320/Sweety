// This is the Register page backed by the Sweety API.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, LockKeyhole, Mail, UserRound } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { registerUser, storeAuthSession } from '../services/api.js';
import usePageTitle from '../hooks/usePageTitle.js';

export default function Register() {
  usePageTitle('Register');
  const navigate = useNavigate();
  const [formValues, setFormValues] = useState({ name: '', email: '', password: '' });
  const [formErrors, setFormErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleFieldChange(event) {
    setFormValues({ ...formValues, [event.target.name]: event.target.value });
    setFormErrors((currentErrors) => ({ ...currentErrors, [event.target.name]: '' }));
    setServerError('');
  }

  function validateRegistration() {
    const errors = {};
    if (!formValues.name.trim()) errors.name = 'Please enter your name.';
    if (!formValues.email.trim()) errors.email = 'Please enter your email address.';
    else if (!/^\S+@\S+\.\S+$/.test(formValues.email)) errors.email = 'Please enter a valid email address.';
    if (!formValues.password) errors.password = 'Please enter a password.';
    else if (formValues.password.length < 8) errors.password = 'Password must be at least 8 characters.';
    return errors;
  }

  async function handleRegister(event) {
    event.preventDefault();
    const errors = validateRegistration();
    if (Object.keys(errors).length) return setFormErrors(errors);
    setIsSubmitting(true);
    setServerError('');
    try {
      const response = await registerUser({ name: formValues.name.trim(), email: formValues.email.trim(), password: formValues.password });
      storeAuthSession(response.token, response.user);
      navigate('/', { replace: true, state: { notice: 'Registration successful.' } });
    } catch (error) {
      setServerError(error.message || 'We could not register. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      {/* This is the theme switch for the Register page. */}
      <ThemeToggle className="auth-theme-toggle" />
      <section className="auth-card">
        {/* This is the Sweety brand and Register heading. */}
        <Link className="brand auth-brand" to="/login"><span className="brand-mark"><Activity size={20} aria-hidden="true" /></span><span>Sweety</span></Link>
        <div className="auth-intro"><h1>Register</h1><p>Create an account to record your readings.</p></div>
        {/* This is the Register form with name, email, password, and validation. */}
        <form className="auth-form" onSubmit={handleRegister} noValidate>
          <div className="form-field"><label htmlFor="register-name">Name</label><div className="input-with-icon"><UserRound size={18} aria-hidden="true" /><input id="register-name" name="name" type="text" autoComplete="name" value={formValues.name} onChange={handleFieldChange} placeholder="Your name" aria-invalid={Boolean(formErrors.name)} aria-describedby={formErrors.name ? 'register-name-error' : undefined} /></div>{formErrors.name && <span className="validation-error" id="register-name-error" role="alert">{formErrors.name}</span>}</div>
          <div className="form-field"><label htmlFor="register-email">Email address</label><div className="input-with-icon"><Mail size={18} aria-hidden="true" /><input id="register-email" name="email" type="email" autoComplete="email" value={formValues.email} onChange={handleFieldChange} placeholder="you@example.com" aria-invalid={Boolean(formErrors.email)} aria-describedby={formErrors.email ? 'register-email-error' : undefined} /></div>{formErrors.email && <span className="validation-error" id="register-email-error" role="alert">{formErrors.email}</span>}</div>
          <div className="form-field"><label htmlFor="register-password">Password</label><div className="input-with-icon"><LockKeyhole size={18} aria-hidden="true" /><input id="register-password" name="password" type="password" autoComplete="new-password" value={formValues.password} onChange={handleFieldChange} placeholder="At least 8 characters" aria-invalid={Boolean(formErrors.password)} aria-describedby={formErrors.password ? 'register-password-error' : undefined} /></div>{formErrors.password && <span className="validation-error" id="register-password-error" role="alert">{formErrors.password}</span>}</div>
          {serverError && <p className="validation-error auth-error" role="alert">{serverError}</p>}
          <button className="primary-button auth-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Register'} <ArrowRight size={17} aria-hidden="true" /></button>
        </form>
        {/* This links existing users back to Login. */}
        <p className="auth-switch">Already have an account? <Link to="/login">Login</Link></p>
      </section>
    </main>
  );
}
