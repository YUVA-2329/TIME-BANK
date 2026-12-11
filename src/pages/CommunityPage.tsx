import { useState } from 'react';
import { CheckCircle2, HeartHandshake, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import { calculateWalletSummary, computeProviderStats, formatCredits } from '@/domain/credits';
import { formatRelativeTime } from '@/utils/format';
import { Card, CardHeader, PageHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MemberAvatar } from '@/components/ui/Avatar';
import { Stars } from '@/components/ui/Stars';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { ConfirmDialog, ErrorNote, InfoNote } from '@/components/ui/Feedback';

export function CommunityPage() {
  const { state, currentUser, donateCredits } = useTimeBank();
  const toast = useToast();

  const [recipientId, setRecipientId] = useState('community_pool');
  const [amountText, setAmountText] = useState('0.5');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (!currentUser) return null;

  const wallet = calculateWalletSummary(currentUser.id, state.transactions);
  const otherMembers = state.users.filter((u) => u.id !== currentUser.id && u.role !== 'admin');
  const selectedRecipientName =
    recipientId === 'community_pool'
      ? 'Community Digital Literacy Pool'
      : otherMembers.find((m) => m.id === recipientId)?.name ?? 'Member';

  function handleDonateSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const num = Number(amountText);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a positive credit amount.');
      return;
    }
    if (num > wallet.available) {
      setError(`You only have ${formatCredits(wallet.available)} credits available.`);
      return;
    }
    setConfirmOpen(true);
  }

  function executeDonation() {
    const num = Number(amountText);
    const res = donateCredits(recipientId, selectedRecipientName, num, message);
    setConfirmOpen(false);
    if (!res.ok) {
      setError(res.error ?? 'Donation failed.');
      return;
    }
    toast.success(`Donated ${formatCredits(num)} credit(s) to ${selectedRecipientName}.`);
    setMessage('');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Community & Circular Exchanges"
        description="See how time credits circulate across members and support shared community initiatives."
      />

      {/* Circular Exchange + Donation */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <RefreshCw className="size-4 text-accent-600" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">How Circular Exchanges Work</h2>
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
            In direct barter, two people must need each other&apos;s skills at the same time. TIME BANK decouples
            helping from receiving so value flows across the entire community:
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { step: 'Step 1 · Math Help', from: 'Ananya', to: 'Rahul', color: '#2563eb', badge: '+1.0 cr', note: 'Ananya tutors Rahul for 1 hr and earns 1.0 credit.' },
              { step: 'Step 2 · Slide Polish', from: 'Meera', to: 'Ananya', color: '#7c3aed', badge: '+1.0 cr', note: 'Ananya spends 1.0 credit for Meera’s design review.' },
              { step: 'Step 3 · Python Debug', from: 'Dev', to: 'Meera', color: '#4f46e5', badge: '+1.0 cr', note: 'Meera uses earned credits to learn Python from Dev.' },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-line bg-canvas/80 p-3.5 transition-colors hover:border-gray-300">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-accent-700">{item.step}</span>
                  <Badge tone="green">{item.badge}</Badge>
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <MemberAvatar name={item.from} color={item.color} size="sm" />
                  <p className="text-[13px] font-semibold text-ink">
                    {item.from} → {item.to}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">{item.note}</p>
              </div>
            ))}
          </div>

          <h3 className="mt-6 text-[14px] font-semibold text-ink">Community Initiatives</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {state.initiatives.map((init) => {
              const pct = Math.min(100, Math.round((init.contributedHours / init.targetHours) * 100));
              return (
                <div key={init.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="green">{init.category}</Badge>
                    <span className="text-xs font-medium text-ink-muted tabular-nums">
                      {init.contributedHours}/{init.targetHours} hrs ({pct}%)
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-ink">{init.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">{init.description}</p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                    <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="mt-2 text-[11px] text-ink-muted">
                    Pool credits donated: <strong>{formatCredits(init.poolCreditsReceived)}</strong> · Coordinator:{' '}
                    {init.coordinatorName}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Donate Credits */}
        <Card className="p-5">
          <div className="flex items-center gap-2">
            <HeartHandshake className="size-4 text-accent-600" aria-hidden />
            <h2 className="text-[15px] font-semibold text-ink">Donate Time Credits</h2>
          </div>
          <p className="mt-1 text-xs text-ink-muted">
            Available balance: <strong className="text-ink">{formatCredits(wallet.available)} credits</strong>
          </p>

          <form onSubmit={handleDonateSubmit} className="mt-4 space-y-3.5">
            {error && <ErrorNote message={error} />}
            <Select label="Recipient" value={recipientId} onChange={(e) => setRecipientId(e.target.value)}>
              <option value="community_pool">Community Digital Literacy Pool</option>
              {otherMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.community})
                </option>
              ))}
            </Select>
            <Input
              label="Credits to donate"
              type="number"
              step="0.5"
              min="0.5"
              value={amountText}
              onChange={(e) => setAmountText(e.target.value)}
            />
            <Textarea
              label="Note"
              optional
              rows={2}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Optional encouragement message…"
            />
            <Button type="submit" variant="primary" className="w-full" disabled={wallet.available <= 0}>
              Review Donation
            </Button>
          </form>

          <div className="mt-4">
            <InfoNote>Donated credits support community sessions and cannot be converted to cash.</InfoNote>
          </div>

          {state.donations.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Recent Donations</p>
              <ul className="mt-2.5 space-y-2.5 text-xs">
                {state.donations.slice(0, 4).map((d) => {
                  const donor = state.users.find((u) => u.id === d.donorId);
                  return (
                    <li key={d.id} className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-ink">
                          {donor?.name ?? 'Member'} → {d.recipientName}
                        </p>
                        <p className="text-ink-muted">{formatRelativeTime(d.createdAt)}</p>
                      </div>
                      <Badge tone="green">{formatCredits(d.amount)} cr</Badge>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>
      </div>

      {/* Member Directory */}
      <Card>
        <CardHeader
          title="Community Member Directory"
          description="Sample member profiles, offered skills, and verified exchange history"
          action={
            <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
              <Users className="size-3.5" aria-hidden /> {state.users.filter((u) => u.role !== 'admin').length} members
            </span>
          }
        />
        <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-3">
          {state.users
            .filter((u) => u.role !== 'admin')
            .map((member) => {
              const stats = computeProviderStats(member.id, state.exchanges, state.reviews);
              return (
                <div key={member.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-center gap-3">
                    <MemberAvatar name={member.name} color={member.avatarColor} size="md" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="truncate text-sm font-semibold text-ink">{member.name}</p>
                        {member.verifiedSkills.length > 0 && (
                          <ShieldCheck className="size-3.5 shrink-0 text-accent-600" aria-label="Verified skills" />
                        )}
                      </div>
                      <p className="truncate text-xs text-ink-muted">{member.community}</p>
                    </div>
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-ink-soft">{member.bio}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {member.skillsOffered.slice(0, 3).map((skill) => (
                      <Badge key={skill} tone="blue">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-xs text-ink-muted">
                    <Stars rating={stats.averageRating} size={11} />
                    <span className="inline-flex items-center gap-1">
                      <CheckCircle2 className="size-3 text-emerald-600" aria-hidden />
                      {stats.completedCount} completed
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm Credit Donation"
        message={`Donate ${amountText} time credit(s) from your wallet to ${selectedRecipientName}?`}
        confirmLabel="Confirm Donation"
        variant="primary"
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeDonation}
      />
    </div>
  );
}
