import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import { Brand } from '@/components/layout/Brand';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { ErrorNote, InfoNote } from '@/components/ui/Feedback';
import { MemberAvatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';

const DEMO_ACCOUNTS = [
  { id: 'u-ananya', label: 'Ananya Rao', role: 'Member / Provider (Math & Physics)' },
  { id: 'u-rahul', label: 'Rahul Mehta', role: 'Member / Receiver (CS Student)' },
  { id: 'u-meera', label: 'Meera Nair', role: 'Member / Provider (Design)' },
  { id: 'u-admin', label: 'Neha Verma', role: 'Community Admin (Oversight)' },
];

export function LoginPage() {
  const { currentUser, login, loginAsDemoUser } = useTimeBank();
  const navigate = useNavigate();
  const toast = useToast();

  const [email, setEmail] = useState('ananya@timebank.demo');
  const [password, setPassword] = useState('demo');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (currentUser) {
    return <Navigate to={currentUser.onboardingCompleted ? '/overview' : '/onboarding'} replace />;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    const res = login(email, password);
    if (!res.ok) {
      setError(res.error ?? 'Could not sign in.');
      return;
    }
    toast.success(`Welcome back, ${res.data?.name.split(' ')[0]}`);
    navigate(res.data?.onboardingCompleted ? '/overview' : '/onboarding');
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Brand to="/" />
          <Link to="/" className="text-xs font-medium text-ink-muted hover:text-ink">
            Back to home
          </Link>
        </div>

        <Card className="p-6">
          <h1 className="text-xl font-semibold text-ink">Sign in to TIME BANK</h1>
          <p className="mt-1 text-[13px] text-ink-muted">Prototype local authentication for demonstration.</p>

          {error && (
            <div className="mt-4">
              <ErrorNote message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@timebank.demo"
              autoComplete="email"
            />
            <div>
              <label htmlFor="login-password" className="field-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field-input pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink-muted hover:text-ink"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>
            </div>

            <Button type="submit" variant="primary" className="w-full">
              Sign In
            </Button>
          </form>

          <p className="mt-4 text-center text-[13px] text-ink-muted">
            New to TIME BANK?{' '}
            <Link to="/register" className="font-medium text-accent-600 hover:underline">
              Create a demo account
            </Link>
          </p>
        </Card>

        <Card className="mt-4 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-ink">Quick Demo Accounts</h2>
            <Badge tone="blue">Prototype Mode</Badge>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Select a seeded persona to demonstrate exchanges from different perspectives.
          </p>
          <div className="mt-3 space-y-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  const res = loginAsDemoUser(acc.id);
                  if (res.ok) {
                    toast.success(`Signed in as ${acc.label}`);
                    navigate('/overview');
                  } else if (res.error) {
                    setError(res.error);
                  }
                }}
                className="flex w-full items-center gap-3 rounded-lg border border-line bg-white px-3 py-2 text-left transition-colors hover:bg-gray-50"
              >
                <MemberAvatar name={acc.label} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium text-ink">{acc.label}</p>
                  <p className="truncate text-xs text-ink-muted">{acc.role}</p>
                </div>
                <ArrowRight className="size-4 text-ink-muted" aria-hidden />
              </button>
            ))}
          </div>
          <div className="mt-3">
            <InfoNote>Demo password for all seeded accounts is <code>demo</code>. Data is stored locally in your browser.</InfoNote>
          </div>
        </Card>
      </div>
    </div>
  );
}
