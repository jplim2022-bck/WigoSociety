import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-2xl border border-blue-500/30 bg-slate-900/80 p-8">
          <h2 className="font-display text-2xl font-bold text-white">Restricted Access</h2>
          <p className="mt-2 text-sm text-slate-400">
            This section is restricted to authorized WIGO SOCIETY Officers and Administrators.
          </p>
        </div>
      </div>
    );
  }

  return children;
}

