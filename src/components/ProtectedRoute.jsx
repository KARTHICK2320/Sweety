// This checks the demo session before showing a protected page.
import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children }) {
  return localStorage.getItem('sweety-demo-user') ? children : <Navigate to="/login" replace />;
}
