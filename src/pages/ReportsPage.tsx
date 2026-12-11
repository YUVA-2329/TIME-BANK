import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, Clock, Download, Users } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { calculateWalletSummary, computeProviderStats, formatCredits } from '@/domain/credits';
import { downloadCsv } from '@/utils/format';
import { Card, CardHeader, PageHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function ReportsPage() {
  const { state, currentUser } = useTimeBank();
  const [scope, setScope] = useState<'personal' | 'community'>('personal');

  if (!currentUser) return null;

  const wallet = calculateWalletSummary(currentUser.id, state.transactions);
  const myCompleted = state.exchanges.filter(
    (e) => e.status === 'COMPLETED' && (e.providerId === currentUser.id || e.receiverId === currentUser.id),
  );
  const myProvidedHours = state.exchanges
    .filter((e) => e.status === 'COMPLETED' && e.providerId === currentUser.id)
    .reduce((s, e) => s + e.requestedMinutes / 60, 0);
  const myStats = computeProviderStats(currentUser.id, state.exchanges, state.reviews);

  // Community metrics
  const allCompleted = state.exchanges.filter((e) => e.status === 'COMPLETED');
  const totalCommunityHours = allCompleted.reduce((s, e) => s + e.requestedMinutes / 60, 0);
  const totalDonated = state.donations.reduce((s, d) => s + d.amount, 0);
  const activeMembers = state.users.filter((u) => u.accountStatus === 'active' && u.role !== 'admin').length;

  // Category distribution derived from listings & completed exchanges
  const categoryMap = new Map<string, number>();
  for (const l of state.listings) {
    categoryMap.set(l.category, (categoryMap.get(l.category) ?? 0) + 1);
  }
  const categoryData = [...categoryMap.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  function exportReport() {
    if (scope === 'personal') {
      downloadCsv(
        'timebank-personal-report.csv',
        ['Metric', 'Value'],
        [
          ['Member', currentUser!.name],
          ['Available Credits', wallet.available],
          ['Credits Earned', wallet.earned],
          ['Credits Spent', wallet.spent],
          ['Credits Donated', wallet.donated],
          ['Hours Contributed', myProvidedHours],
          ['Completed Exchanges', myCompleted.length],
          ['Average Provider Rating', myStats.averageRating ?? 'N/A'],
        ],
      );
    } else {
      downloadCsv(
        'timebank-community-report.csv',
        ['Category', 'Active Listings'],
        categoryData.map((c) => [c.name, c.count]),
      );
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        description="All metrics are computed live from TIME BANK exchanges and ledger records."
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
              <button
                type="button"
                onClick={() => setScope('personal')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  scope === 'personal' ? 'bg-accent-600 text-white' : 'text-ink-soft hover:text-ink'
                }`}
              >
                Personal
              </button>
              <button
                type="button"
                onClick={() => setScope('community')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  scope === 'community' ? 'bg-accent-600 text-white' : 'text-ink-soft hover:text-ink'
                }`}
              >
                Community
              </button>
            </div>
            <Button variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={exportReport}>
              Export CSV
            </Button>
          </div>
        }
      />

      {scope === 'personal' ? (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Hours Contributed" value={`${formatCredits(myProvidedHours)} hrs`} icon={Clock} />
            <StatCard label="Credits Earned" value={formatCredits(wallet.earned)} icon={Award} />
            <StatCard label="Completed Exchanges" value={myCompleted.length} icon={Users} />
            <StatCard
              label="Average Rating"
              value={myStats.averageRating != null ? `${myStats.averageRating} / 5` : '—'}
              hint={`${myStats.reviewCount} review(s)`}
              icon={Award}
            />
          </div>

          <Card>
            <CardHeader title="Your Completed Exchanges" description="Verified sessions you provided or received" />
            <div className="divide-y divide-line px-5 pb-4">
              {myCompleted.length === 0 ? (
                <p className="py-6 text-center text-sm text-ink-muted">No completed exchanges yet.</p>
              ) : (
                myCompleted.map((ex) => (
                  <div key={ex.id} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                    <div>
                      <p className="font-medium text-ink">{ex.listingTitle}</p>
                      <p className="text-xs text-ink-muted">
                        Role: {ex.providerId === currentUser.id ? 'Provider' : 'Receiver'} · {ex.requestedMinutes} min
                      </p>
                    </div>
                    <Badge tone={ex.providerId === currentUser.id ? 'green' : 'blue'}>
                      {ex.providerId === currentUser.id ? `+${ex.creditAmount}` : `-${ex.creditAmount}`} cr
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Service Hours" value={`${formatCredits(totalCommunityHours)} hrs`} icon={Clock} />
            <StatCard label="Completed Exchanges" value={allCompleted.length} icon={Award} />
            <StatCard label="Active Members" value={activeMembers} icon={Users} />
            <StatCard label="Credits Donated" value={formatCredits(totalDonated)} icon={Award} />
          </div>

          <Card>
            <CardHeader title="Service Listings by Category" description="Distribution of offered skills across the community" />
            <div className="px-5 pb-5">
              <div className="h-72" role="img" aria-label="Service listings by category">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ top: 4, right: 24, bottom: 4, left: 10 }}>
                    <CartesianGrid stroke="#eef0f3" horizontal={false} />
                    <XAxis type="number" allowDecimals={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={165}
                      tick={{ fill: '#4b5563', fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Listings" fill="#3b82f6" radius={[0, 4, 4, 0]} maxBarSize={20} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
