import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { Link } from 'react-router-dom';

export function ProtectedRoute({ children, requireAdmin = false }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#090B12] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300 text-sm">
          <Loader2 className="h-5 w-5 animate-spin text-[#A78BFA]" />
          <span>Loading Smart Campus workspace...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#090B12] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#171B29] border border-white/[0.08] rounded-2xl p-6 text-center space-y-4">
          <div className="mx-auto h-12 w-12 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-300">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-100">
              Admin Access Required
            </h1>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              This section is reserved for REVA University knowledge base administrators.
              Permissions are enforced by backend database policies.
            </p>
          </div>
          <Link to="/dashboard" className="inline-block">
            <Button variant="primary" size="md">
              Return to Student Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
