import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RotateCcw, Save } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import type { ExchangeMode } from '@/types/domain';
import { Card, CardHeader, PageHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { ConfirmDialog, InfoNote } from '@/components/ui/Feedback';

export function SettingsPage() {
  const { currentUser, updateProfile, resetDemoData, logout } = useTimeBank();
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState(currentUser?.name ?? '');
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [community, setCommunity] = useState(currentUser?.community ?? '');
  const [preferredMode, setPreferredMode] = useState<ExchangeMode>(currentUser?.preferredMode ?? 'either');
  const [skillsOffered, setSkillsOffered] = useState((currentUser?.skillsOffered ?? []).join(', '));
  const [skillsWanted, setSkillsWanted] = useState((currentUser?.skillsWanted ?? []).join(', '));
  const [availability, setAvailability] = useState((currentUser?.availability ?? []).join(', '));
  const [resetConfirm, setResetConfirm] = useState(false);

  if (!currentUser) return null;

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Name cannot be empty.');
      return;
    }
    const splitCsv = (v: string) =>
      v
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    updateProfile({
      name: name.trim(),
      bio: bio.trim(),
      community: community.trim(),
      preferredMode,
      skillsOffered: splitCsv(skillsOffered),
      skillsWanted: splitCsv(skillsWanted),
      availability: splitCsv(availability),
    });
    toast.success('Profile settings saved.');
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" description="Manage your profile, skills, availability, and demo environment." />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-ink">Member Profile</h2>
          <form onSubmit={handleSave} className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Community / Hub" value={community} onChange={(e) => setCommunity(e.target.value)} />
            </div>
            <Textarea label="Bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
            <Select
              label="Preferred exchange mode"
              value={preferredMode}
              onChange={(e) => setPreferredMode(e.target.value as ExchangeMode)}
            >
              <option value="either">Either Online or In-person</option>
              <option value="online">Online</option>
              <option value="in_person">In-person</option>
            </Select>
            <Input
              label="Skills offered"
              value={skillsOffered}
              onChange={(e) => setSkillsOffered(e.target.value)}
              hint="Comma-separated"
            />
            <Input
              label="Skills wanted"
              value={skillsWanted}
              onChange={(e) => setSkillsWanted(e.target.value)}
              hint="Comma-separated (used for marketplace recommendations)"
            />
            <Input
              label="Availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              hint="Comma-separated time windows"
            />
            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" icon={<Save className="size-4" aria-hidden />}>
                Save Profile
              </Button>
            </div>
          </form>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Demo Controls" description="Restore the original seeded walkthrough state." />
            <div className="space-y-3 px-5 pb-5">
              <InfoNote>
                All changes are saved locally in <code>localStorage</code>. Resetting restores the original 10 members,
                14 listings, and reconciled ledger.
              </InfoNote>
              <Button
                variant="danger"
                className="w-full"
                icon={<RotateCcw className="size-4" aria-hidden />}
                onClick={() => setResetConfirm(true)}
              >
                Reset Demo Data
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-[15px] font-semibold text-ink">Project &amp; Guidelines</h2>
            <p className="mt-1 text-[13px] text-ink-soft">
              Read the TIME BANK fairness policy, TrustScore explanation, and IDT Design Thinking documentation.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Link to="/about">
                <Button variant="secondary" size="sm" className="w-full">
                  Open About &amp; IDT Guide
                </Button>
              </Link>
              <Button
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
              >
                Sign Out
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetConfirm}
        title="Reset all demo data?"
        message="This will clear your local prototype edits and restore the original seeded TIME BANK dataset."
        confirmLabel="Reset Demo Data"
        onClose={() => setResetConfirm(false)}
        onConfirm={() => {
          resetDemoData();
          setResetConfirm(false);
          toast.info('Demo dataset restored to initial state.');
          navigate('/login');
        }}
      />
    </div>
  );
}
