import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, Globe, MapPin, ShieldCheck } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import {
  calculateWalletSummary,
  computeProviderStats,
  formatCredits,
  formatDuration,
  minutesToCredits,
} from '@/domain/credits';
import { formatDate } from '@/utils/format';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MemberAvatar } from '@/components/ui/Avatar';
import { Stars } from '@/components/ui/Stars';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { ErrorNote, InfoNote } from '@/components/ui/Feedback';

export function ServiceDetailPage() {
  const { listingId } = useParams();
  const { state, currentUser, requestExchange } = useTimeBank();
  const navigate = useNavigate();
  const toast = useToast();

  const listing = state.listings.find((l) => l.id === listingId);
  const provider = listing ? state.users.find((u) => u.id === listing.providerId) : undefined;

  const [duration, setDuration] = useState<number>(listing?.durationOptions[0] ?? 60);
  const [scheduledAt, setScheduledAt] = useState('2026-12-15T16:00');
  const [mode, setMode] = useState<'online' | 'in_person'>(
    listing?.mode === 'in_person' ? 'in_person' : 'online',
  );
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (!listing || !provider || !currentUser) {
    return (
      <Card className="p-8 text-center">
        <h1 className="text-lg font-semibold text-ink">Service not found</h1>
        <p className="mt-1 text-sm text-ink-muted">This service listing may have been removed.</p>
        <div className="mt-4">
          <Link to="/marketplace">
            <Button variant="primary" size="sm">
              Back to Marketplace
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const stats = computeProviderStats(provider.id, state.exchanges, state.reviews);
  const providerReviews = state.reviews.filter((r) => r.revieweeId === provider.id);
  const wallet = calculateWalletSummary(currentUser.id, state.transactions);
  const creditCost = minutesToCredits(duration);
  const isOwn = currentUser.id === provider.id;
  const canAfford = wallet.available >= creditCost;

  function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!message.trim()) {
      setFormError('Please include a short note describing what you need help with.');
      return;
    }
    const res = requestExchange({
      listingId: listing!.id,
      requestedMinutes: duration,
      scheduledAt,
      mode,
      message,
    });
    if (!res.ok) {
      setFormError(res.error ?? 'Could not submit request.');
      return;
    }
    toast.success('Exchange request sent! No credits are deducted until both parties confirm completion.');
    navigate('/exchanges');
  }

  return (
    <div className="space-y-5">
      <div>
        <Link to="/marketplace" className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink">
          <ArrowLeft className="size-3.5" aria-hidden />
          Back to Marketplace
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Service + Provider + Reviews */}
        <div className="space-y-5 lg:col-span-2">
          <Card className="p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{listing.category}</Badge>
              <Badge tone={listing.status === 'active' ? 'green' : 'neutral'} dot>
                {listing.status === 'active' ? 'Active' : 'Paused'}
              </Badge>
              <span className="inline-flex items-center gap-1 text-xs text-ink-muted">
                {listing.mode === 'online' ? (
                  <>
                    <Globe className="size-3.5" aria-hidden /> Online
                  </>
                ) : listing.mode === 'in_person' ? (
                  <>
                    <MapPin className="size-3.5" aria-hidden /> In-person
                  </>
                ) : (
                  <>
                    <Globe className="size-3.5" aria-hidden /> Online or In-person
                  </>
                )}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-semibold text-ink">{listing.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{listing.description}</p>

            <div className="mt-5 grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Duration Options</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {listing.durationOptions.map((mins) => (
                    <span key={mins} className="rounded-md border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink">
                      {formatDuration(mins)} · {minutesToCredits(mins)} cr
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Typical Availability</p>
                <p className="mt-2 text-[13px] text-ink-soft">{listing.availability.join(' · ')}</p>
              </div>
              {listing.location && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Location / Channel</p>
                  <p className="mt-2 text-[13px] text-ink-soft">{listing.location}</p>
                </div>
              )}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">What to Prepare</p>
                <p className="mt-2 text-[13px] text-ink-soft">{listing.requirements || 'No special preparation required.'}</p>
              </div>
            </div>
          </Card>

          {/* Provider Profile */}
          <Card className="p-6">
            <div className="flex flex-wrap items-start gap-4">
              <MemberAvatar name={provider.name} color={provider.avatarColor} size="lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-ink">{provider.name}</h2>
                  {provider.verifiedSkills.length > 0 && (
                    <Badge tone="blue">
                      <ShieldCheck className="size-3" aria-hidden /> Verified Skills
                    </Badge>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {provider.community} · Languages: {provider.languages.join(', ')}
                </p>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{provider.bio}</p>

                <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-3 text-xs text-ink-soft">
                  <span className="inline-flex items-center gap-1.5">
                    <Stars rating={stats.averageRating} size={13} />
                    <strong className="text-ink">{stats.averageRating ?? '—'}</strong> ({stats.reviewCount} reviews)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="size-3.5 text-emerald-600" aria-hidden />
                    <strong className="text-ink">{stats.completedCount}</strong> completed exchanges
                  </span>
                  {stats.reliabilityPercent != null && (
                    <span>
                      Reliability: <strong className="text-ink">{stats.reliabilityPercent}%</strong>
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Provider Reviews */}
          <Card>
            <CardHeader title={`Reviews for ${provider.name.split(' ')[0]}`} description="Feedback from completed exchanges" />
            <div className="divide-y divide-line px-5 pb-4">
              {providerReviews.length === 0 ? (
                <p className="py-4 text-[13px] text-ink-muted">No reviews yet.</p>
              ) : (
                providerReviews.map((rev) => {
                  const reviewer = state.users.find((u) => u.id === rev.reviewerId);
                  return (
                    <div key={rev.id} className="py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-ink">{reviewer?.name ?? 'Member'}</span>
                          <Stars rating={rev.rating} size={12} />
                        </div>
                        <span className="text-xs text-ink-muted">{formatDate(rev.createdAt)}</span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{rev.comment}</p>
                      {rev.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {rev.tags.map((tag) => (
                            <Badge key={tag} tone="neutral">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>

        {/* Right column: Request Exchange Form */}
        <div>
          <Card className="sticky top-20 p-5">
            <h2 className="text-base font-semibold text-ink">Request Exchange</h2>
            <p className="mt-1 text-xs text-ink-muted">
              Your available balance: <strong className="text-ink">{formatCredits(wallet.available)} credits</strong>
            </p>

            {isOwn ? (
              <div className="mt-4 space-y-3">
                <InfoNote>This is your own service listing. You can edit or pause it from My Services.</InfoNote>
                <Link to="/services">
                  <Button variant="secondary" className="w-full">
                    Manage in My Services
                  </Button>
                </Link>
              </div>
            ) : listing.status === 'paused' ? (
              <div className="mt-4">
                <InfoNote tone="amber">This service is currently paused by the provider or moderator.</InfoNote>
              </div>
            ) : (
              <form onSubmit={handleRequest} className="mt-4 space-y-3.5">
                {formError && <ErrorNote message={formError} />}

                <Select
                  label="Duration"
                  value={String(duration)}
                  onChange={(e) => setDuration(Number(e.target.value))}
                >
                  {listing.durationOptions.map((mins) => (
                    <option key={mins} value={mins}>
                      {formatDuration(mins)} — {minutesToCredits(mins)} time credit{minutesToCredits(mins) === 1 ? '' : 's'}
                    </option>
                  ))}
                </Select>

                <Input
                  label="Preferred date & time"
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                />

                <Select
                  label="Session mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as 'online' | 'in_person')}
                >
                  {(listing.mode === 'online' || listing.mode === 'either') && <option value="online">Online</option>}
                  {(listing.mode === 'in_person' || listing.mode === 'either') && (
                    <option value="in_person">In-person</option>
                  )}
                </Select>

                <Textarea
                  label="Message to provider"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share what you'd like to learn or work on…"
                />

                <div className="rounded-lg border border-line bg-canvas p-3 text-xs text-ink-soft">
                  <div className="flex items-center justify-between font-medium text-ink">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5 text-accent-600" aria-hidden /> Credit cost
                    </span>
                    <span>{formatCredits(creditCost)} credit(s)</span>
                  </div>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Credits are transferred only after both members confirm completion.
                  </p>
                </div>

                {!canAfford && (
                  <ErrorNote
                    message={`Insufficient credits (${formatCredits(wallet.available)} available, ${formatCredits(creditCost)} needed). Offer a skill to earn more credits.`}
                  />
                )}

                <Button type="submit" variant="primary" className="w-full" disabled={!canAfford}>
                  Send Exchange Request
                </Button>

                <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
                  <Calendar className="size-3.5 shrink-0" aria-hidden />
                  Provider will review and confirm the schedule.
                </p>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
