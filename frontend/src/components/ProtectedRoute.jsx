import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Guard routes that require authentication and optionally a specific role
export default function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (requiredRole && role !== requiredRole) {
    return <Navigate to="/my-parcels" replace />;
  }

  return children;
}
