import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [verificationNotice, setVerificationNotice] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const result = await register({ fullName, email, password });
      if (result.requiresEmailVerification) {
        setVerificationNotice(true);
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Could not complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090B12] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md bg-[#171B29] border border-white/[0.08] rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#A78BFA] to-[#7C9EFF] flex items-center justify-center text-[#090B12]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-100">
              Student Registration
            </h1>
            <p className="text-xs text-[#7C9EFF]">
              REVA University Smart Campus
            </p>
          </div>
        </div>

        {verificationNotice ? (
          <div className="p-5 rounded-xl bg-[#75D6B0]/10 border border-[#75D6B0]/30 space-y-3 text-center">
            <CheckCircle2 className="h-8 w-8 text-[#75D6B0] mx-auto" />
            <h2 className="text-sm font-semibold text-slate-100">
              Verify your email to continue
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              We sent a confirmation link to <span className="font-semibold">{email}</span>.
              Once verified, sign in to access the AI FAQ Assistant.
            </p>
            <Link to="/login" className="inline-block pt-1">
              <Button variant="primary" size="sm">
                Go to Sign In
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                id="reg-name"
                label="Full Name"
                type="text"
                required
                placeholder="e.g., Ananya Verma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />

              <Input
                id="reg-email"
                label="University Email"
                type="email"
                required
                autoComplete="email"
                placeholder="ananya@reva.edu.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <Input
                id="reg-password"
                label="Password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <Input
                id="reg-confirm"
                label="Confirm Password"
                type="password"
                required
                autoComplete="new-password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                <UserPlus className="h-4 w-4" />
                <span>Create Student Account</span>
              </Button>
            </form>

            <p className="text-center text-xs text-slate-400">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-[#A78BFA] hover:text-[#B79FFF] font-semibold"
              >
                Sign in here
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
