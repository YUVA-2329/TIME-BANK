import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Compass,
  Plus,
} from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useTimeBank } from '@/context/TimeBankContext';
import {
  calculateWalletSummary,
  computeProviderStats,
  formatCredits,
  formatDuration,
  recommendListings,
} from '@/domain/credits';
import { formatDateTime, formatRelativeTime } from '@/utils/format';
import { Card, CardHeader, PageHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/Feedback';
import { ExchangeStatusBadge } from '@/components/ui/StatusBadge';
import { MemberAvatar } from '@/components/ui/Avatar';
import { Stars } from '@/components/ui/Stars';

export function OverviewPage() {
  const { state, currentUser } = useTimeBank();
  if (!currentUser) return null;

  const wallet = calculateWalletSummary(currentUser.id, state.transactions);

  const myExchanges = state.exchanges.filter(
    (e) => e.providerId === currentUser.id || e.receiverId === currentUser.id,
  );
  const completedExchanges = myExchanges.filter((e) => e.status === 'COMPLETED');
  const activeExchanges = myExchanges.filter((e) =>
    ['REQUESTED', 'ACCEPTED', 'SCHEDULED', 'IN_PROGRESS', 'AWAITING_CONFIRMATION'].includes(e.status),
  );
  const hoursContributed = state.exchanges
    .filter((e) => e.providerId === currentUser.id && e.status === 'COMPLETED')
    .reduce((sum, e) => sum + e.requestedMinutes / 60, 0);

  const attentionExchanges = myExchanges.filter(
    (e) =>
      (e.providerId === currentUser.id && e.status === 'REQUESTED') ||
      (e.receiverId === currentUser.id && e.status === 'AWAITING_CONFIRMATION'),
  );

  const upcomingExchanges = activeExchanges
    .filter((e) => ['SCHEDULED', 'IN_PROGRESS'].includes(e.status))
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  const nextExchange = upcomingExchanges[0];

  // Derive monthly credit activity chart from the user's actual transactions
  const monthBuckets = new Map<string, { month: string; earned: number; spent: number }>();
  for (const tx of state.transactions) {
    if (tx.userId !== currentUser.id || tx.status === 'reversed') continue;
    const key = tx.createdAt.slice(0, 7); // YYYY-MM
    const bucket = monthBuckets.get(key) ?? { month: key, earned: 0, spent: 0 };
    if (tx.direction === 'earned' || tx.direction === 'received') bucket.earned += tx.amount;
    if (tx.direction === 'spent' || tx.direction === 'donated') bucket.spent += tx.amount;
    monthBuckets.set(key, bucket);
  }
  const chartData = [...monthBuckets.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((b) => ({
      ...b,
      label: new Date(`${b.month}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
    }));

  const recommended = recommendListings(currentUser, state.listings, state.exchanges, state.reviews).slice(0, 3);
  const recentTxs = state.transactions.filter((t) => t.userId === currentUser.id).slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${currentUser.name.split(' ')[0]}`}
        description={`You have ${formatCredits(wallet.available)} time credits available · 1 hour of service = 1 credit`}
        actions={
          <>
            <Link to="/services">
              <Button variant="secondary" size="sm" icon={<Plus className="size-4" aria-hidden />}>
                Offer a Skill
              </Button>
            </Link>
            <Link to="/marketplace">
              <Button variant="primary" size="sm" icon={<Compass className="size-4" aria-hidden />}>
                Browse Marketplace
              </Button>
            </Link>
          </>
        }
      />

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Available Time Credits"
          value={formatCredits(wallet.available)}
          hint={`${formatCredits(wallet.earned)} earned · ${formatCredits(wallet.spent)} spent`}
          icon={Coins}
        />
        <StatCard
          label="Hours Contributed"
          value={`${formatCredits(hoursContributed)} hrs`}
          hint="Verified completed provider sessions"
          icon={Clock}
        />
        <StatCard
          label="Exchanges Completed"
          value={completedExchanges.length}
          hint="Confirmed by both parties"
          icon={CheckCircle2}
        />
        <StatCard
          label="Active Exchanges"
          value={activeExchanges.length}
          hint={
            attentionExchanges.length > 0
              ? `${attentionExchanges.length} needing your attention`
              : 'All caught up'
          }
          icon={ArrowLeftRight}
        />
      </div>

      {/* Main 2-column grid */}
      <div className="grid gap-5 lg:grid-cols-3">
        {/* Credit Activity Chart */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Credit Activity Trend"
            description="Credits earned & received vs. spent & donated from your ledger"
            action={
              <Link to="/wallet" className="text-xs font-medium text-accent-600 hover:underline">
                View wallet
              </Link>
            }
          />
          <div className="px-5 pb-5">
            {chartData.length === 0 ? (
              <EmptyState icon={Coins} title="No credit activity yet" compact />
            ) : (
              <div className="h-56" role="img" aria-label="Monthly time credit activity">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <defs>
                      <linearGradient id="tbEarnedFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.16} />
                        <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#eef0f3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: '#6b7280', fontSize: 12 }}
                      tickLine={false}
                      axisLine={{ stroke: '#eef0f3' }}
                    />
                    <YAxis
                      tick={{ fill: '#6b7280', fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      width={44}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="earned"
                      name="Earned / Received"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="url(#tbEarnedFill)"
                      isAnimationActive={false}
                    />
                    <Area
                      type="monotone"
                      dataKey="spent"
                      name="Spent / Donated"
                      stroke="#6b7280"
                      strokeWidth={1.5}
                      fill="transparent"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </Card>

        {/* Next Exchange & Attention */}
        <div className="space-y-5">
          <Card>
            <CardHeader title="Next Upcoming Exchange" />
            <div className="px-5 pb-5">
              {nextExchange ? (
                <div className="space-y-2.5 rounded-lg border border-line bg-canvas p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[13px] font-semibold text-ink">{nextExchange.listingTitle}</p>
                    <ExchangeStatusBadge status={nextExchange.status} />
                  </div>
                  <p className="flex items-center gap-1.5 text-xs text-ink-soft">
                    <Calendar className="size-3.5 text-ink-muted" aria-hidden />
                    {formatDateTime(nextExchange.scheduledAt)} · {formatDuration(nextExchange.requestedMinutes)}
                  </p>
                  <Link to="/exchanges" className="inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:underline">
                    Manage exchange <ArrowRight className="size-3" aria-hidden />
                  </Link>
                </div>
              ) : (
                <p className="text-[13px] text-ink-muted">No scheduled sessions right now.</p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Needs Your Attention"
              action={
                attentionExchanges.length > 0 && <Badge tone="amber">{attentionExchanges.length} pending</Badge>
              }
            />
            <div className="px-5 pb-5">
              {attentionExchanges.length === 0 ? (
                <p className="text-[13px] text-ink-muted">No requests or confirmations waiting on you.</p>
              ) : (
                <ul className="space-y-2">
                  {attentionExchanges.slice(0, 3).map((ex) => (
                    <li key={ex.id} className="rounded-lg border border-line p-3 text-[13px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-medium text-ink">{ex.listingTitle}</span>
                        <ExchangeStatusBadge status={ex.status} />
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        {ex.status === 'REQUESTED' ? 'Incoming request — accept or decline' : 'Confirm receipt to release credits'}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              {attentionExchanges.length > 0 && (
                <Link to="/exchanges" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent-600 hover:underline">
                  Open My Exchanges <ArrowRight className="size-3" aria-hidden />
                </Link>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Recommended Services + Recent Ledger */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recommended for You"
            description="Rule-based matches using your wanted skills, preferred mode, and ratings"
            action={
              <Link to="/marketplace" className="text-xs font-medium text-accent-600 hover:underline">
                Explore all
              </Link>
            }
          />
          <div className="divide-y divide-line px-5 pb-3">
            {recommended.length === 0 ? (
              <EmptyState icon={Compass} title="No recommendations available" compact />
            ) : (
              recommended.map((listing) => {
                const provider = state.users.find((u) => u.id === listing.providerId);
                const stats = computeProviderStats(listing.providerId, state.exchanges, state.reviews);
                return (
                  <div key={listing.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <MemberAvatar name={provider?.name ?? 'Member'} color={provider?.avatarColor} size="md" />
                      <div className="min-w-0">
                        <Link to={`/marketplace/${listing.id}`} className="block truncate text-sm font-semibold text-ink hover:text-accent-600">
                          {listing.title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                          <span>{provider?.name}</span>
                          <span>·</span>
                          <Stars rating={stats.averageRating} size={12} />
                          <span>·</span>
                          <span>{listing.category}</span>
                        </div>
                      </div>
                    </div>
                    <Link to={`/marketplace/${listing.id}`}>
                      <Button size="sm" variant="secondary">
                        View
                      </Button>
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Credit Ledger"
            action={
              <Link to="/wallet" className="text-xs font-medium text-accent-600 hover:underline">
                Full history
              </Link>
            }
          />
          <div className="divide-y divide-line px-5 pb-3">
            {recentTxs.length === 0 ? (
              <EmptyState icon={Coins} title="No transactions yet" compact />
            ) : (
              recentTxs.map((tx) => {
                const isPositive = tx.direction === 'earned' || tx.direction === 'received' || (tx.direction === 'adjustment' && tx.amount > 0);
                return (
                  <div key={tx.id} className="flex items-start justify-between gap-3 py-3 text-[13px]">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">{tx.description}</p>
                      <p className="text-xs text-ink-muted">{formatRelativeTime(tx.createdAt)}</p>
                    </div>
                    <span className={`shrink-0 font-semibold tabular-nums ${isPositive ? 'text-emerald-700' : 'text-ink-soft'}`}>
                      {isPositive ? '+' : '-'}
                      {formatCredits(Math.abs(tx.amount))}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
