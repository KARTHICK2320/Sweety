// This is the custom 404 page for unknown routes.
import { Link } from 'react-router-dom';
import { ArrowLeft, CircleHelp } from 'lucide-react';
import usePageTitle from '../hooks/usePageTitle.js';
import ThemeToggle from '../components/ThemeToggle.jsx';

export default function NotFound() {
  usePageTitle('Page not found');

  return (
    <main className="auth-page not-found-page">
      <ThemeToggle className="auth-theme-toggle" />
      <section className="auth-card not-found-card">
        <span className="brand-mark not-found-icon"><CircleHelp size={24} aria-hidden="true" /></span>
        <span className="not-found-watermark" aria-hidden="true">404</span>
        <p className="eyebrow not-found-label">ERROR 404</p>
        <h1>Oops! Page not found.</h1>
        <p className="not-found-copy">The page you're looking for doesn't exist or may have been moved. Let's get you back to tracking your glucose readings.</p>
        <Link className="primary-button not-found-link" to="/"><ArrowLeft size={18} aria-hidden="true" /> Back to Readings</Link>
      </section>
      <footer className="not-found-footer">Sweety · Blood Glucose Tracker</footer>
    </main>
  );
}
