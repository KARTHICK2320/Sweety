import { useEffect } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import AppLayout from './layouts/AppLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Readings from './pages/Readings.jsx';
import Reports from './pages/Reports.jsx';
import NotFound from './pages/NotFound.jsx';
import { ThemeProvider } from './hooks/ThemeContext.jsx';
import { clearLegacyDemoData, expiredSessionMessage, sessionExpiredEventName } from './services/api.js';

function SessionExpiryRedirector() {
  const navigate = useNavigate();

  useEffect(() => {
    function handleExpiredSession() {
      navigate('/login', { replace: true, state: { sessionError: expiredSessionMessage } });
    }
    window.addEventListener(sessionExpiredEventName, handleExpiredSession);
    return () => window.removeEventListener(sessionExpiredEventName, handleExpiredSession);
  }, [navigate]);

  return null;
}

export default function App() {
  useEffect(() => {
    clearLegacyDemoData();
  }, []);

  return <ThemeProvider><SessionExpiryRedirector /><Routes><Route path="/login" element={<Login />} /><Route path="/register" element={<Register />} /><Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}><Route path="/" element={<Readings />} /><Route path="/reports" element={<Reports />} /></Route><Route path="*" element={<NotFound />} /></Routes></ThemeProvider>;
}
