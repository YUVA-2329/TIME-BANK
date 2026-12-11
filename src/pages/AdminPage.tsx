import { useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { AlertTriangle, Briefcase, Coins, Search, ShieldCheck, Users } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import type { Dispute } from '@/types/domain';
import { calculateWalletSummary, formatCredits } from '@/domain/credits';
import { formatDateTime } from '@/utils/format';
import { Card, CardHeader, PageHeader } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ListingStatusBadge } from '@/components/ui/StatusBadge';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { ErrorNote, InfoNote } from '@/components/ui/Feedback';

type AdminTab = 'disputes' | 'members' | 'listings' | 'audit';

export function AdminPage() {
  const {
    state,
    currentUser,
    adminSetUserStatus,
    adminModerateListing,
    adminUpdateDispute,
    adminAdjustCredits,
  } = useTimeBank();
  const toast = useToast();

  const [tab, setTab] = useState<AdminTab>('disputes');
  const [memberSearch, setMemberSearch] = useState('');
  const [ledgerSearch, setLedgerSearch] = useState('');

  const [activeDispute, setActiveDispute] = useState<Dispute | null>(null);
  const [disputeStatus, setDisputeStatus] = useState<Dispute['status']>('under_review');
  const [disputeNote, setDisputeNote] = useState('');

  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustUserId, setAdjustUserId] = useState('u-rahul');
  const [adjustDelta, setAdjustDelta] = useState('0.5');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <Card className="p-8 text-center">
        <ShieldCheck className="mx-auto size-8 text-ink-muted" aria-hidden />
        <h1 className="mt-3 text-lg font-semibold text-ink">Admin Oversight Restricted</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Switch to the <strong>Neha Verma (Community Admin)</strong> demo persona from the top bar to demonstrate
          admin oversight.
        </p>
        <div className="mt-4">
          <Link to="/overview">
            <Button variant="primary" size="sm">
              Return to Overview
            </Button>
          </Link>
        </div>
      </Card>
    );
  }

  const completedHours = state.exchanges
    .filter((e) => e.status === 'COMPLETED')
    .reduce((s, e) => s + e.requestedMinutes / 60, 0);
  const openDisputes = state.disputes.filter((d) => d.status === 'open' || d.status === 'under_review');

  const filteredMembers = state.users.filter((u) =>
    `${u.name} ${u.email} ${u.community}`.toLowerCase().includes(memberSearch.trim().toLowerCase()),
  );
  const filteredTxs = state.transactions.filter((t) =>
    `${t.description} ${t.counterpartyName ?? ''} ${t.type}`.toLowerCase().includes(ledgerSearch.trim().toLowerCase()),
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin Oversight"
        description="Community moderation, dispute resolution, and traceable credit audit."
        actions={
          <Button
            variant="secondary"
            size="sm"
            icon={<Coins className="size-4" aria-hidden />}
            onClick={() => {
              setAdjustError(null);
              setAdjustReason('');
              setAdjustModalOpen(true);
            }}
          >
            Record Credit Adjustment
          </Button>
        }
      />

      <InfoNote>
        <strong>Demo Role View:</strong> This prototype admin console demonstrates moderation and auditability. Every
        action is appended to the audit log; balances are never silently edited.
      </InfoNote>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Members" value={state.users.length} icon={Users} />
        <StatCard label="Active Listings" value={state.listings.filter((l) => l.status === 'active').length} icon={Briefcase} />
        <StatCard label="Verified Service Hours" value={`${formatCredits(completedHours)} hrs`} icon={ShieldCheck} />
        <StatCard label="Open Disputes" value={openDisputes.length} icon={AlertTriangle} />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-line pb-3">
        {(
          [
            ['disputes', `Disputes (${state.disputes.length})`],
            ['members', `Members (${state.users.length})`],
            ['listings', `Listings (${state.listings.length})`],
            ['audit', `Ledger & Audit (${state.auditEvents.length})`],
          ] as [AdminTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={clsx(
              'rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors',
              tab === key ? 'bg-accent-50 text-accent-700' : 'text-ink-soft hover:bg-gray-100',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'disputes' && (
        <Card>
          <CardHeader title="Disputes & Reports" description="Review reported exchange issues and record admin notes." />
          <div className="divide-y divide-line px-5 pb-4">
            {state.disputes.map((d) => {
              const ex = state.exchanges.find((e) => e.id === d.exchangeId);
              const reporter = state.users.find((u) => u.id === d.reporterId);
              return (
                <div key={d.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={d.status === 'resolved' ? 'green' : d.status === 'open' ? 'red' : 'amber'}>
                        {d.status.replace('_', ' ')}
                      </Badge>
                      <span className="text-xs text-ink-muted">{formatDateTime(d.updatedAt)}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-ink">
                      {ex?.listingTitle ?? d.exchangeId} — {d.reason}
                    </p>
                    <p className="mt-1 text-[13px] text-ink-soft">
                      Reported by <strong>{reporter?.name}</strong>: {d.description}
                    </p>
                    {d.adminNote && (
                      <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-xs text-ink">
                        <strong>Admin note:</strong> {d.adminNote}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      setActiveDispute(d);
                      setDisputeStatus(d.status);
                      setDisputeNote(d.adminNote ?? '');
                    }}
                  >
                    Review &amp; Update
                  </Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {tab === 'members' && (
        <Card>
          <CardHeader
            title="Member Management"
            action={
              <div className="relative w-60">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-muted" aria-hidden />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search members…"
                  className="field-input h-8 pl-8 text-xs"
                />
              </div>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-y border-line bg-canvas/70 text-xs font-medium text-ink-muted">
                <tr>
                  <th className="px-5 py-2.5">Member</th>
                  <th className="px-4 py-2.5">Community</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5 text-right">Balance</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredMembers.map((u) => {
                  const w = calculateWalletSummary(u.id, state.transactions);
                  return (
                    <tr key={u.id}>
                      <td className="px-5 py-3">
                        <p className="font-medium text-ink">{u.name}</p>
                        <p className="text-xs text-ink-muted">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-ink-soft">{u.community}</td>
                      <td className="px-4 py-3 capitalize text-ink-soft">{u.role}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCredits(w.available)} cr</td>
                      <td className="px-4 py-3">
                        <Badge tone={u.accountStatus === 'active' ? 'green' : 'red'}>{u.accountStatus}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {u.role !== 'admin' && (
                          <Button
                            size="sm"
                            variant={u.accountStatus === 'active' ? 'danger' : 'secondary'}
                            onClick={() => {
                              const next = u.accountStatus === 'active' ? 'suspended' : 'active';
                              const res = adminSetUserStatus(u.id, next);
                              if (res.ok) toast.info(`${u.name} marked ${next}.`);
                            }}
                          >
                            {u.accountStatus === 'active' ? 'Suspend' : 'Reactivate'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'listings' && (
        <Card>
          <CardHeader title="Service Listing Moderation" description="Pause or restore listings with an audit trail." />
          <div className="divide-y divide-line px-5 pb-4">
            {state.listings.map((l) => {
              const provider = state.users.find((u) => u.id === l.providerId);
              return (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-ink">{l.title}</p>
                      <ListingStatusBadge status={l.status} />
                    </div>
                    <p className="text-xs text-ink-muted">
                      Provider: {provider?.name} · Category: {l.category}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={l.status === 'active' ? 'danger' : 'secondary'}
                    onClick={() => {
                      const next = l.status === 'active' ? 'paused' : 'active';
                      const res = adminModerateListing(
                        l.id,
                        next,
                        next === 'paused' ? 'Paused during admin review' : 'Restored by admin',
                      );
                      if (res.ok) toast.info(`Listing ${next}.`);
                    }}
                  >
                    {l.status === 'active' ? 'Pause Listing' : 'Restore Listing'}
                  </Button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {tab === 'audit' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Credit Ledger Audit"
              action={
                <input
                  type="search"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="Filter ledger…"
                  className="field-input h-8 w-44 text-xs"
                />
              }
            />
            <div className="max-h-96 divide-y divide-line overflow-y-auto px-5 pb-4">
              {filteredTxs.slice(0, 25).map((tx) => {
                const owner = state.users.find((u) => u.id === tx.userId);
                return (
                  <div key={tx.id} className="flex items-start justify-between gap-2 py-2.5 text-xs">
                    <div>
                      <p className="font-medium text-ink">
                        {owner?.name}: {tx.description}
                      </p>
                      <p className="text-ink-muted">
                        {formatDateTime(tx.createdAt)} · {tx.type}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{formatCredits(tx.amount)} cr</span>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="Admin & System Audit Log" />
            <div className="max-h-96 divide-y divide-line overflow-y-auto px-5 pb-4">
              {state.auditEvents.map((ev) => (
                <div key={ev.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="neutral">{ev.action}</Badge>
                    <span className="text-ink-muted">{formatDateTime(ev.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-ink">{ev.summary}</p>
                  <p className="text-ink-muted">Actor: {ev.actorName}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Dispute Review Modal */}
      <Modal
        open={Boolean(activeDispute)}
        onClose={() => setActiveDispute(null)}
        title="Update Dispute Status"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!activeDispute) return;
            const res = adminUpdateDispute(
              activeDispute.id,
              disputeStatus,
              disputeNote,
              disputeStatus === 'resolved' ? 'CANCELLED' : undefined,
            );
            if (res.ok) {
              toast.success('Dispute updated and logged.');
              setActiveDispute(null);
            }
          }}
          className="space-y-4"
        >
          <Select
            label="Dispute status"
            value={disputeStatus}
            onChange={(e) => setDisputeStatus(e.target.value as Dispute['status'])}
          >
            <option value="open">Open</option>
            <option value="under_review">Under Review</option>
            <option value="resolved">Resolved (Cancel Exchange)</option>
            <option value="dismissed">Dismissed</option>
          </Select>
          <Textarea
            label="Administrator note"
            rows={3}
            value={disputeNote}
            onChange={(e) => setDisputeNote(e.target.value)}
            placeholder="Document your decision for both members and the audit log…"
          />
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button onClick={() => setActiveDispute(null)}>Cancel</Button>
            <Button type="submit" variant="primary">
              Save Decision
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Credit Adjustment Modal */}
      <Modal
        open={adjustModalOpen}
        onClose={() => setAdjustModalOpen(false)}
        title="Record Traceable Credit Adjustment"
        description="Creates an explicit adjustment entry in the ledger. Never alters past history."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAdjustError(null);
            const res = adminAdjustCredits(adjustUserId, Number(adjustDelta), adjustReason);
            if (!res.ok) {
              setAdjustError(res.error ?? 'Could not record adjustment.');
              return;
            }
            toast.success('Credit adjustment recorded in ledger and audit log.');
            setAdjustModalOpen(false);
          }}
          className="space-y-4"
        >
          {adjustError && <ErrorNote message={adjustError} />}
          <Select label="Member" value={adjustUserId} onChange={(e) => setAdjustUserId(e.target.value)}>
            {state.users
              .filter((u) => u.role !== 'admin')
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
          </Select>
          <Input
            label="Credit adjustment (+ or -)"
            type="number"
            step="0.5"
            value={adjustDelta}
            onChange={(e) => setAdjustDelta(e.target.value)}
          />
          <Input
            label="Required audit reason"
            value={adjustReason}
            onChange={(e) => setAdjustReason(e.target.value)}
            placeholder="e.g., Dispute settlement / Community event credit"
          />
          <div className="flex justify-end gap-2 border-t border-line pt-3">
            <Button onClick={() => setAdjustModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">
              Record Adjustment
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
