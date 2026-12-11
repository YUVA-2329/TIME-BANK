import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import { Brand } from '@/components/layout/Brand';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { ErrorNote, InfoNote } from '@/components/ui/Feedback';

export function RegisterPage() {
  const { currentUser, register } = useTimeBank();
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [community, setCommunity] = useState('North Campus & Local Hub');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (currentUser) {
    return <Navigate to={currentUser.onboardingCompleted ? '/overview' : '/onboarding'} replace />;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!agreed) {
      setError('Please agree to the TIME BANK Community Guidelines.');
      return;
    }

    const res = register({ name, email, password, community });
    if (!res.ok) {
      setError(res.error ?? 'Could not create account.');
      return;
    }
    toast.success('Account created! Complete your profile to start exchanging.');
    navigate('/onboarding');
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-10">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <Brand to="/" />
          <Link to="/login" className="text-xs font-medium text-ink-muted hover:text-ink">
            Sign in instead
          </Link>
        </div>

        <Card className="p-6">
          <h1 className="text-xl font-semibold text-ink">Create your TIME BANK account</h1>
          <p className="mt-1 text-[13px] text-ink-muted">
            New demo members receive 2.0 onboarding credits to try requesting a session.
          </p>

          {error && (
            <div className="mt-4">
              <ErrorNote message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <Input
              label="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Aarav Patel"
            />
            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@example.com"
            />
            <Select label="Community / Campus Hub" value={community} onChange={(e) => setCommunity(e.target.value)}>
              <option value="North Campus & Local Hub">North Campus &amp; Local Hub</option>
              <option value="Design & Creative Circle">Design &amp; Creative Circle</option>
              <option value="Career & Mentorship Network">Career &amp; Mentorship Network</option>
              <option value="Neighborhood Commons">Neighborhood Commons</option>
            </Select>
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              hint="Minimum 4 characters for prototype demo."
            />
            <Input
              label="Confirm password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />

            <label className="flex items-start gap-2.5 text-[13px] text-ink-soft">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="mt-0.5 rounded border-line text-accent-600 focus:ring-accent-500"
              />
              <span>
                I agree to uphold the{' '}
                <Link to="/about" className="font-medium text-accent-600 hover:underline">
                  Community Guidelines
                </Link>{' '}
                and understand that time credits are non-monetary.
              </span>
            </label>

            <Button type="submit" variant="primary" className="w-full">
              Create Account &amp; Continue
            </Button>
          </form>

          <div className="mt-4">
            <InfoNote>This is a local prototype. No personal data is sent to an external server.</InfoNote>
          </div>
        </Card>
      </div>
    </div>
  );
}
