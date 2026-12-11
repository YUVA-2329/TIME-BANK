import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AlertTriangle, ArrowLeftRight, Calendar, CheckCircle2, Clock, Star } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import type { Exchange } from '@/types/domain';
import { formatCredits, formatDuration } from '@/domain/credits';
import { formatDateTime } from '@/utils/format';
import { Card, PageHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ExchangeStatusBadge } from '@/components/ui/StatusBadge';
import { MemberAvatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { ExchangeTimeline } from '@/components/ui/ExchangeTimeline';
import { Input, Textarea } from '@/components/ui/Field';
import { StarInput, Stars } from '@/components/ui/Stars';
import { EmptyState, ErrorNote, InfoNote } from '@/components/ui/Feedback';

type TabKey =
  | 'all'
  | 'incoming'
  | 'sent'
  | 'upcoming'
  | 'in_progress'
  | 'awaiting'
  | 'completed'
  | 'closed';

const REVIEW_TAGS = ['Helpful', 'Clear Explanation', 'Punctual', 'Friendly', 'Well Prepared'];

export function MyExchangesPage() {
  const {
    state,
    currentUser,
    acceptExchange,
    rejectExchange,
    cancelExchange,
    rescheduleExchange,
    startExchange,
    markProviderDelivered,
    confirmReceiverCompleted,
    raiseDispute,
    submitReview,
  } = useTimeBank();
  const toast = useToast();

  const [tab, setTab] = useState<TabKey>('all');
  const [reviewTarget, setReviewTarget] = useState<Exchange | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['Helpful']);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const [disputeTarget, setDisputeTarget] = useState<Exchange | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [disputeError, setDisputeError] = useState<string | null>(null);

  const [rescheduleTarget, setRescheduleTarget] = useState<Exchange | null>(null);
  const [newTime, setNewTime] = useState('');

  if (!currentUser) return null;

  const myExchanges = useMemo(
    () =>
      state.exchanges
        .filter((e) => e.providerId === currentUser.id || e.receiverId === currentUser.id)
        .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime()),
    [currentUser.id, state.exchanges],
  );

  const counts = {
    all: myExchanges.length,
    incoming: myExchanges.filter((e) => e.providerId === currentUser.id && e.status === 'REQUESTED').length,
    sent: myExchanges.filter((e) => e.receiverId === currentUser.id && e.status === 'REQUESTED').length,
    upcoming: myExchanges.filter((e) => ['ACCEPTED', 'SCHEDULED'].includes(e.status)).length,
    in_progress: myExchanges.filter((e) => e.status === 'IN_PROGRESS').length,
    awaiting: myExchanges.filter((e) => e.status === 'AWAITING_CONFIRMATION').length,
    completed: myExchanges.filter((e) => e.status === 'COMPLETED').length,
    closed: myExchanges.filter((e) => ['CANCELLED', 'REJECTED', 'DISPUTED'].includes(e.status)).length,
  };

  const filtered = myExchanges.filter((e) => {
    switch (tab) {
      case 'incoming':
        return e.providerId === currentUser.id && e.status === 'REQUESTED';
      case 'sent':
        return e.receiverId === currentUser.id && e.status === 'REQUESTED';
      case 'upcoming':
        return ['ACCEPTED', 'SCHEDULED'].includes(e.status);
      case 'in_progress':
        return e.status === 'IN_PROGRESS';
      case 'awaiting':
        return e.status === 'AWAITING_CONFIRMATION';
      case 'completed':
        return e.status === 'COMPLETED';
      case 'closed':
        return ['CANCELLED', 'REJECTED', 'DISPUTED'].includes(e.status);
      default:
        return true;
    }
  });

  const TABS: { key: TabKey; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.all },
    { key: 'incoming', label: 'Incoming', count: counts.incoming },
    { key: 'sent', label: 'Sent', count: counts.sent },
    { key: 'upcoming', label: 'Upcoming', count: counts.upcoming },
    { key: 'in_progress', label: 'In Progress', count: counts.in_progress },
    { key: 'awaiting', label: 'Awaiting Confirmation', count: counts.awaiting },
    { key: 'completed', label: 'Completed', count: counts.completed },
    { key: 'closed', label: 'Closed / Disputed', count: counts.closed },
  ];

  function handleAction(fn: () => { ok: boolean; error?: string }, successMsg: string) {
    const res = fn();
    if (res.ok) toast.success(successMsg);
    else if (res.error) toast.error(res.error);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Exchanges"
        description="Track incoming requests, scheduled sessions, and two-sided completion confirmations."
        actions={
          <Link to="/marketplace">
            <Button variant="primary" size="sm">
              Find a Service
            </Button>
          </Link>
        }
      />

      <InfoNote>
        <strong>Two-party completion rule:</strong> Time credits are transferred exactly once after the provider marks the
        service delivered <em>and</em> the receiver confirms receipt.
      </InfoNote>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-line pb-3">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={clsx(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
              tab === t.key ? 'bg-accent-50 text-accent-700' : 'text-ink-soft hover:bg-gray-100 hover:text-ink',
            )}
          >
            <span>{t.label}</span>
            {t.count > 0 && (
              <span className="rounded-full bg-white px-1.5 py-0.2 text-[11px] font-semibold text-ink-muted tabular-nums">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Exchange Cards */}
      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={ArrowLeftRight}
            title="No exchanges in this view"
            description="Browse the marketplace to request a skill or offer one of your own."
            action={
              <Link to="/marketplace">
                <Button size="sm" variant="primary">
                  Explore Marketplace
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((ex) => {
            const isProvider = ex.providerId === currentUser.id;
            const otherId = isProvider ? ex.receiverId : ex.providerId;
            const other = state.users.find((u) => u.id === otherId);
            const existingReview = state.reviews.find((r) => r.exchangeId === ex.id && r.reviewerId === currentUser.id);

            return (
              <Card key={ex.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <MemberAvatar name={other?.name ?? 'Member'} color={other?.avatarColor} size="md" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={isProvider ? 'green' : 'blue'}>
                          {isProvider ? 'Providing' : 'Receiving'}
                        </Badge>
                        <ExchangeStatusBadge status={ex.status} />
                      </div>
                      <h2 className="mt-1.5 text-base font-semibold text-ink">{ex.listingTitle}</h2>
                      <p className="mt-0.5 text-[13px] text-ink-soft">
                        {isProvider ? 'Requested by' : 'Provided by'}{' '}
                        <strong className="text-ink">{other?.name ?? 'Member'}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-semibold text-ink tabular-nums">
                      {formatCredits(ex.creditAmount)} credit{ex.creditAmount === 1 ? '' : 's'}
                    </p>
                    <p className="text-xs text-ink-muted">{formatDuration(ex.requestedMinutes)}</p>
                  </div>
                </div>

                {ex.message && (
                  <p className="mt-3 rounded-lg bg-canvas px-3.5 py-2.5 text-[13px] text-ink-soft">“{ex.message}”</p>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="size-3.5" aria-hidden />
                    {formatDateTime(ex.scheduledAt)}
                  </span>
                  <span className="inline-flex items-center gap-1 capitalize">
                    <Clock className="size-3.5" aria-hidden />
                    {ex.mode.replace('_', '-')}
                  </span>
                  <span>
                    Provider confirmed: <strong>{ex.providerConfirmed ? 'Yes' : 'No'}</strong> · Receiver confirmed:{' '}
                    <strong>{ex.receiverConfirmed ? 'Yes' : 'No'}</strong>
                  </span>
                </div>

                <ExchangeTimeline status={ex.status} />

                {/* Actions */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  {isProvider && ex.status === 'REQUESTED' && (
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => handleAction(() => acceptExchange(ex.id), 'Exchange accepted and scheduled.')}
                      >
                        Accept &amp; Schedule
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleAction(() => rejectExchange(ex.id), 'Exchange request declined.')}
                      >
                        Decline
                      </Button>
                    </>
                  )}

                  {!isProvider && ex.status === 'REQUESTED' && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleAction(() => cancelExchange(ex.id), 'Request cancelled.')}
                    >
                      Cancel Request
                    </Button>
                  )}

                  {isProvider && (ex.status === 'SCHEDULED' || ex.status === 'ACCEPTED') && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleAction(() => startExchange(ex.id), 'Session marked in progress.')}
                      >
                        Start Session
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() =>
                          handleAction(
                            () => markProviderDelivered(ex.id),
                            'Marked delivered. Waiting for receiver confirmation.',
                          )
                        }
                      >
                        Mark Service Delivered
                      </Button>
                    </>
                  )}

                  {isProvider && ex.status === 'IN_PROGRESS' && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() =>
                        handleAction(
                          () => markProviderDelivered(ex.id),
                          'Marked delivered. Waiting for receiver confirmation.',
                        )
                      }
                    >
                      Mark Service Delivered
                    </Button>
                  )}

                  {!isProvider && ex.status === 'AWAITING_CONFIRMATION' && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<CheckCircle2 className="size-3.5" aria-hidden />}
                      onClick={() =>
                        handleAction(
                          () => confirmReceiverCompleted(ex.id),
                          `Confirmed! ${formatCredits(ex.creditAmount)} credit(s) transferred.`,
                        )
                      }
                    >
                      Confirm Service Received ({formatCredits(ex.creditAmount)} cr)
                    </Button>
                  )}

                  {['REQUESTED', 'ACCEPTED', 'SCHEDULED'].includes(ex.status) && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setRescheduleTarget(ex);
                        setNewTime(ex.scheduledAt.slice(0, 16));
                      }}
                    >
                      Reschedule
                    </Button>
                  )}

                  {['IN_PROGRESS', 'AWAITING_CONFIRMATION'].includes(ex.status) && (
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<AlertTriangle className="size-3.5" aria-hidden />}
                      onClick={() => {
                        setDisputeTarget(ex);
                        setDisputeReason('');
                        setDisputeDesc('');
                        setDisputeError(null);
                      }}
                    >
                      Raise Issue
                    </Button>
                  )}

                  {!isProvider && ex.status === 'COMPLETED' && !existingReview && (
                    <Button
                      size="sm"
                      variant="primary"
                      icon={<Star className="size-3.5" aria-hidden />}
                      onClick={() => {
                        setReviewTarget(ex);
                        setRating(5);
                        setComment('');
                        setSelectedTags(['Helpful']);
                        setReviewError(null);
                      }}
                    >
                      Leave Review
                    </Button>
                  )}

                  {existingReview && (
                    <div className="inline-flex items-center gap-2 text-xs text-ink-muted">
                      <span>Your review:</span>
                      <Stars rating={existingReview.rating} size={12} />
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title="Leave Exchange Feedback"
        description={reviewTarget ? `Rate your session: ${reviewTarget.listingTitle}` : undefined}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reviewTarget) return;
            const res = submitReview(reviewTarget.id, rating, comment, selectedTags);
            if (!res.ok) {
              setReviewError(res.error ?? 'Could not submit review.');
              return;
            }
            toast.success('Review submitted! Thank you for building community trust.');
            setReviewTarget(null);
          }}
          className="space-y-4"
        >
          {reviewError && <ErrorNote message={reviewError} />}
          <div>
            <p className="field-label">Rating</p>
            <StarInput value={rating} onChange={setRating} />
          </div>
          <div>
            <p className="field-label">Highlights (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              {REVIEW_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
                    }
                    className={clsx(
                      'rounded-full border px-2.5 py-1 text-xs font-medium',
                      active ? 'border-accent-500 bg-accent-50 text-accent-700' : 'border-line bg-white text-ink-soft',
                    )}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
          <Textarea
            label="Written review"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the session?"
          />
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button onClick={() => setReviewTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary">
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>

      {/* Dispute Modal */}
      <Modal
        open={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title="Raise an Exchange Issue"
        description="A community administrator will review the details and preserve audit history."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!disputeTarget) return;
            if (!disputeReason.trim() || !disputeDesc.trim()) {
              setDisputeError('Please provide both a short reason and details.');
              return;
            }
            const res = raiseDispute(disputeTarget.id, disputeReason, disputeDesc);
            if (!res.ok) {
              setDisputeError(res.error ?? 'Could not open dispute.');
              return;
            }
            toast.info('Issue reported to community administrators.');
            setDisputeTarget(null);
          }}
          className="space-y-4"
        >
          {disputeError && <ErrorNote message={disputeError} />}
          <Input
            label="Reason"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="e.g., Session ended early / No-show"
          />
          <Textarea
            label="Details"
            rows={3}
            value={disputeDesc}
            onChange={(e) => setDisputeDesc(e.target.value)}
            placeholder="Explain what happened…"
          />
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button onClick={() => setDisputeTarget(null)}>Cancel</Button>
            <Button type="submit" variant="danger">
              Submit Report
            </Button>
          </div>
        </form>
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Propose New Date & Time"
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!rescheduleTarget || !newTime) return;
            const res = rescheduleExchange(rescheduleTarget.id, newTime);
            if (res.ok) {
              toast.success('Schedule updated.');
              setRescheduleTarget(null);
            } else if (res.error) {
              toast.error(res.error);
            }
          }}
          className="space-y-4"
        >
          <Input label="New date & time" type="datetime-local" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button onClick={() => setRescheduleTarget(null)}>Cancel</Button>
            <Button type="submit" variant="primary">
              Save Time
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
