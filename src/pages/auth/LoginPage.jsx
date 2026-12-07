import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';

export function LoginPage() {
  const { login, isMockMode } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setSubmitting(true);
      const result = await login(email, password);
      if (result?.profile?.role === 'admin' && redirectTo === '/dashboard') {
        navigate('/admin', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = (role) => {
    if (role === 'admin') {
      setEmail('kavitha.rao.admin@reva.edu.in');
      setPassword('demo-admin-pass');
    } else {
      setEmail('aarav.sharma@reva.edu.in');
      setPassword('demo-student-pass');
    }
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#090B12] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-2 bg-[#171B29] border border-white/[0.08] rounded-2xl overflow-hidden shadow-2xl">
        {/* Left Brand Panel */}
        <div className="p-8 sm:p-10 bg-[#10131E] border-b lg:border-b-0 lg:border-r border-white/[0.07] flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#A78BFA] to-[#7C9EFF] flex items-center justify-center text-[#090B12]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-100">
                  REVA University FAQ Assistant
                </h1>
                <p className="text-xs text-[#7C9EFF] font-medium">
                  AI for Smart Campus
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <Badge tone="primary">Verified Campus Knowledge</Badge>
              <h2 className="text-2xl font-bold text-slate-100 leading-snug">
                Instant, grounded answers for REVA students.
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Ask questions about admissions, semester schedules, library hours,
                scholarships, and campus facilities — backed strictly by approved
                university records.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#171B29] border border-white/[0.06] space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#75D6B0]">
              <ShieldCheck className="h-4 w-4" />
              <span>Citation-Backed AI Responses</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every supported answer includes verified reference links, while
              unverified queries are clearly flagged instead of guessed.
            </p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-100">Sign in</h2>
            <p className="text-xs text-slate-400 mt-1">
              Access your Smart Campus student or administrator portal.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="login-email"
              label="University Email"
              type="email"
              required
              autoComplete="email"
              placeholder="student@reva.edu.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              id="login-password"
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              className="w-full mt-2"
            >
              <span>Sign In to Portal</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {isMockMode && (
            <div className="mt-6 p-3.5 rounded-xl bg-[#090B12]/70 border border-[#7C9EFF]/25 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7C9EFF]">
                Demo Preview Fill (Mock Mode)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fillDemoCredentials('student')}
                >
                  Demo Student
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fillDemoCredentials('admin')}
                >
                  Demo Admin
                </Button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-slate-400">
            New to REVA Smart Campus?{' '}
            <Link
              to="/register"
              className="text-[#A78BFA] hover:text-[#B79FFF] font-semibold"
            >
              Create a student account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
