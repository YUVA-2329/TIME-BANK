import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check } from 'lucide-react';
import clsx from 'clsx';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import type { ExchangeMode } from '@/types/domain';
import { Brand } from '@/components/layout/Brand';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';

const SUGGESTED_SKILLS = [
  'Mathematics Tutoring',
  'Python Programming',
  'Web Development',
  'Graphic Design',
  'Resume Review',
  'English Conversation',
  'Spreadsheet Help',
  'Photography',
  'Presentation Skills',
  'Everyday Assistance',
];

const AVAILABILITY_SLOTS = [
  'Weekday mornings',
  'Weekday afternoons',
  'Weekday evenings',
  'Saturday mornings',
  'Saturday afternoons',
  'Sundays',
];

export function OnboardingPage() {
  const { currentUser, completeOnboarding } = useTimeBank();
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1);
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [preferredMode, setPreferredMode] = useState<ExchangeMode>(currentUser?.preferredMode ?? 'either');
  const [languages, setLanguages] = useState((currentUser?.languages ?? ['English']).join(', '));
  const [community, setCommunity] = useState(currentUser?.community ?? 'North Campus & Local Hub');
  const [skillsOffered, setSkillsOffered] = useState<string[]>(currentUser?.skillsOffered ?? []);
  const [customOffer, setCustomOffer] = useState('');
  const [skillsWanted, setSkillsWanted] = useState<string[]>(currentUser?.skillsWanted ?? []);
  const [customWant, setCustomWant] = useState('');
  const [availability, setAvailability] = useState<string[]>(currentUser?.availability ?? ['Weekday evenings']);

  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.onboardingCompleted) return <Navigate to="/overview" replace />;

  function toggleItem(list: string[], setList: (v: string[]) => void, item: string) {
    setList(list.includes(item) ? list.filter((i) => i !== item) : [...list, item]);
  }

  function finish() {
    completeOnboarding({
      bio,
      preferredMode,
      languages: languages
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      community,
      skillsOffered,
      skillsWanted,
      availability,
    });
    toast.success('Profile setup complete! Welcome to TIME BANK.');
    navigate('/overview');
  }

  return (
    <div className="min-h-screen bg-canvas px-4 py-10">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <Brand to="/" />
          <span className="text-xs font-medium text-ink-muted">Step {step} of 3</span>
        </div>

        {/* Progress bar */}
        <div className="mb-5 h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
          <div className="h-full rounded-full bg-accent-600 transition-all" style={{ width: `${(step / 3) * 100}%` }} />
        </div>

        <Card className="p-6">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-semibold text-ink">Tell the community about yourself</h1>
                <p className="mt-1 text-[13px] text-ink-muted">
                  This helps members understand how you prefer to collaborate.
                </p>
              </div>
              <Textarea
                label="Short introduction"
                optional
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g., Engineering student happy to help with math and eager to learn design."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Preferred exchange mode"
                  value={preferredMode}
                  onChange={(e) => setPreferredMode(e.target.value as ExchangeMode)}
                >
                  <option value="either">Either Online or In-person</option>
                  <option value="online">Online only</option>
                  <option value="in_person">In-person only</option>
                </Select>
                <Input
                  label="Languages"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="English, Hindi"
                />
              </div>
              <Input label="Community / Hub" value={community} onChange={(e) => setCommunity(e.target.value)} />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="primary" onClick={() => setStep(2)}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-semibold text-ink">Skills you can offer &amp; want to learn</h1>
                <p className="mt-1 text-[13px] text-ink-muted">
                  Used for rule-based marketplace recommendations. You can change these anytime in Settings.
                </p>
              </div>

              <div>
                <p className="field-label">Skills I can offer</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.map((s) => {
                    const active = skillsOffered.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleItem(skillsOffered, setSkillsOffered, s)}
                        className={clsx(
                          'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                          active
                            ? 'border-accent-500 bg-accent-50 text-accent-700'
                            : 'border-line bg-white text-ink-soft hover:bg-gray-50',
                        )}
                      >
                        {active && <Check className="size-3" aria-hidden />}
                        {s}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={customOffer}
                    onChange={(e) => setCustomOffer(e.target.value)}
                    placeholder="Add another skill you offer…"
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      if (customOffer.trim()) {
                        toggleItem(skillsOffered, setSkillsOffered, customOffer.trim());
                        setCustomOffer('');
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>

              <div>
                <p className="field-label">Skills I want to receive</p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_SKILLS.map((s) => {
                    const active = skillsWanted.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleItem(skillsWanted, setSkillsWanted, s)}
                        className={clsx(
                          'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                          active
                            ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                            : 'border-line bg-white text-ink-soft hover:bg-gray-50',
                        )}
                      >
                        {active && <Check className="size-3" aria-hidden />}
                        {s}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-2 flex gap-2">
                  <Input
                    value={customWant}
                    onChange={(e) => setCustomWant(e.target.value)}
                    placeholder="Add another skill you want…"
                    className="flex-1"
                  />
                  <Button
                    size="sm"
                    onClick={() => {
                      if (customWant.trim()) {
                        toggleItem(skillsWanted, setSkillsWanted, customWant.trim());
                        setCustomWant('');
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  Back
                </Button>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => setStep(3)}>
                    Skip
                  </Button>
                  <Button variant="primary" onClick={() => setStep(3)}>
                    Continue
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-semibold text-ink">General availability</h1>
                <p className="mt-1 text-[13px] text-ink-muted">Select when you are usually available for sessions.</p>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {AVAILABILITY_SLOTS.map((slot) => {
                  const active = availability.includes(slot);
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => toggleItem(availability, setAvailability, slot)}
                      className={clsx(
                        'flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-[13px] font-medium transition-colors',
                        active
                          ? 'border-accent-500 bg-accent-50 text-accent-700'
                          : 'border-line bg-white text-ink-soft hover:bg-gray-50',
                      )}
                    >
                      <span>{slot}</span>
                      {active && <Check className="size-4" aria-hidden />}
                    </button>
                  );
                })}
              </div>
              <div className="flex justify-between pt-2">
                <Button variant="ghost" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button variant="primary" onClick={finish}>
                  Finish &amp; Go to Dashboard
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
