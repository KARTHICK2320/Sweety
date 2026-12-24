// This checks the stored auth token before showing a protected page.
import { Navigate } from 'react-router-dom';
import { getStoredToken } from '../services/api.js';

export default function ProtectedRoute({ children }) {
  return getStoredToken() ? children : <Navigate to="/login" replace />;
}
