import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowDownLeft, ArrowUpRight, Coins, Download, HeartHandshake, Wallet } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import type { TransactionDirection, WalletTransaction } from '@/types/domain';
import { calculateWalletSummary, formatCredits } from '@/domain/credits';
import { downloadCsv, formatDateTime } from '@/utils/format';
import { Card, CardHeader, PageHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, InfoNote } from '@/components/ui/Feedback';

type FilterType = 'all' | TransactionDirection;

export function TimeWalletPage() {
  const { state, currentUser } = useTimeBank();
  const [filter, setFilter] = useState<FilterType>('all');
  const [selectedTx, setSelectedTx] = useState<WalletTransaction | null>(null);

  if (!currentUser) return null;

  const myTxs = state.transactions
    .filter((t) => t.userId === currentUser.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const summary = calculateWalletSummary(currentUser.id, state.transactions);

  const filtered = filter === 'all' ? myTxs : myTxs.filter((t) => t.direction === filter);

  const FILTERS: { key: FilterType; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'earned', label: 'Earned' },
    { key: 'spent', label: 'Spent' },
    { key: 'donated', label: 'Donated' },
    { key: 'received', label: 'Received' },
    { key: 'adjustment', label: 'Adjustments' },
  ];

  function handleExport() {
    downloadCsv(
      `timebank-ledger-${currentUser!.name.toLowerCase().replace(/\s+/g, '-')}.csv`,
      ['Date', 'Description', 'Type', 'Direction', 'Counterparty', 'Credits', 'Status'],
      filtered.map((t) => [
        t.createdAt,
        t.description,
        t.type,
        t.direction,
        t.counterpartyName ?? '',
        t.amount,
        t.status,
      ]),
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Time Wallet"
        description="Your time-credit balance is derived directly from your append-only transaction ledger."
        actions={
          <>
            <Link to="/community">
              <Button variant="secondary" size="sm" icon={<HeartHandshake className="size-4" aria-hidden />}>
                Donate Credits
              </Button>
            </Link>
            <Button variant="secondary" size="sm" icon={<Download className="size-4" aria-hidden />} onClick={handleExport}>
              Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Available Balance" value={formatCredits(summary.available)} hint="Ready to spend on services" icon={Wallet} />
        <StatCard label="Total Earned" value={formatCredits(summary.earned)} hint="From completed provider sessions" icon={ArrowDownLeft} />
        <StatCard label="Total Spent" value={formatCredits(summary.spent)} hint="On services received" icon={ArrowUpRight} />
        <StatCard label="Credits Donated" value={formatCredits(summary.donated)} hint="Shared with community" icon={HeartHandshake} />
      </div>

      <InfoNote>
        Time credits are earned by providing verified service hours and spent when receiving services. They are a unit of
        community contribution—not money—and cannot be withdrawn as cash.
      </InfoNote>

      <Card>
        <CardHeader
          title="Transaction Ledger"
          description="Click any row to inspect the full transaction record."
          action={
            <div className="flex flex-wrap gap-1">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={clsx(
                    'rounded-lg px-2.5 py-1 text-xs font-medium transition-colors',
                    filter === f.key ? 'bg-accent-50 text-accent-700' : 'text-ink-soft hover:bg-gray-100',
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        />

        {filtered.length === 0 ? (
          <EmptyState icon={Coins} title="No transactions in this filter" compact />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-y border-line bg-canvas/70 text-xs font-medium text-ink-muted">
                <tr>
                  <th className="px-5 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Description</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Member / Pool</th>
                  <th className="px-4 py-2.5 text-right">Credits</th>
                  <th className="px-5 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((tx) => {
                  const isPositive =
                    tx.direction === 'earned' ||
                    tx.direction === 'received' ||
                    (tx.direction === 'adjustment' && tx.amount > 0);
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="cursor-pointer transition-colors hover:bg-gray-50"
                    >
                      <td className="whitespace-nowrap px-5 py-3 text-xs text-ink-muted">{formatDateTime(tx.createdAt)}</td>
                      <td className="px-4 py-3 font-medium text-ink">{tx.description}</td>
                      <td className="px-4 py-3 capitalize text-ink-soft">{tx.direction}</td>
                      <td className="px-4 py-3 text-ink-soft">{tx.counterpartyName ?? 'TIME BANK'}</td>
                      <td
                        className={clsx(
                          'whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums',
                          isPositive ? 'text-emerald-700' : 'text-ink-soft',
                        )}
                      >
                        {isPositive ? '+' : '-'}
                        {formatCredits(Math.abs(tx.amount))}
                      </td>
                      <td className="px-5 py-3">
                        <Badge tone={tx.status === 'completed' ? 'green' : 'neutral'}>{tx.status}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title="Transaction Details"
        size="sm"
      >
        {selectedTx && (
          <dl className="space-y-2.5 text-[13px]">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Transaction ID</dt>
              <dd className="font-mono text-xs text-ink">{selectedTx.id}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Date</dt>
              <dd className="text-ink">{formatDateTime(selectedTx.createdAt)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Type</dt>
              <dd className="capitalize text-ink">{selectedTx.type.replace('_', ' ')}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Amount</dt>
              <dd className="font-semibold text-ink">{formatCredits(selectedTx.amount)} credit(s)</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Description</dt>
              <dd className="text-right text-ink">{selectedTx.description}</dd>
            </div>
            {selectedTx.exchangeId && (
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">Exchange ID</dt>
                <dd className="font-mono text-xs text-ink">{selectedTx.exchangeId}</dd>
              </div>
            )}
          </dl>
        )}
      </Modal>
    </div>
  );
}
