import { describe, expect, it } from 'vitest';
import { createSeedState } from './seed';
import { calculateWalletSummary } from '@/domain/credits';

describe('TIME BANK Seed Dataset Integrity (5 Test Cases)', () => {
  const seed = createSeedState();

  it('TC-21: contains realistic sample scale (10 users, 14 listings, 10 exchanges)', () => {
    expect(seed.users.length).toBe(10);
    expect(seed.listings.length).toBe(14);
    expect(seed.exchanges.length).toBe(10);
  });

  it('TC-22: every seeded member has a non-negative reconciled wallet balance', () => {
    for (const user of seed.users) {
      const wallet = calculateWalletSummary(user.id, seed.transactions);
      expect(wallet.available).toBeGreaterThanOrEqual(0);
    }
  });

  it('TC-23: every completed exchange has matching credit and debit ledger entries', () => {
    const completed = seed.exchanges.filter((e) => e.status === 'COMPLETED');
    expect(completed.length).toBeGreaterThan(0);
    for (const ex of completed) {
      const creditTx = seed.transactions.find((t) => t.idempotencyKey === `exchange:${ex.id}:credit`);
      const debitTx = seed.transactions.find((t) => t.idempotencyKey === `exchange:${ex.id}:debit`);
      expect(creditTx).toBeDefined();
      expect(debitTx).toBeDefined();
      expect(creditTx?.amount).toBe(ex.creditAmount);
      expect(debitTx?.amount).toBe(ex.creditAmount);
    }
  });

  it('TC-24: pending, awaiting, and disputed exchanges have zero settlement ledger entries', () => {
    const nonCompleted = seed.exchanges.filter((e) => e.status !== 'COMPLETED');
    for (const ex of nonCompleted) {
      const hasCredit = seed.transactions.some((t) => t.idempotencyKey === `exchange:${ex.id}:credit`);
      const hasDebit = seed.transactions.some((t) => t.idempotencyKey === `exchange:${ex.id}:debit`);
      expect(hasCredit).toBe(false);
      expect(hasDebit).toBe(false);
    }
  });

  it('TC-25: all seeded reviews reference valid COMPLETED exchanges and existing users', () => {
    for (const rev of seed.reviews) {
      const ex = seed.exchanges.find((e) => e.id === rev.exchangeId);
      expect(ex).toBeDefined();
      expect(ex?.status).toBe('COMPLETED');
      expect(seed.users.some((u) => u.id === rev.reviewerId)).toBe(true);
      expect(seed.users.some((u) => u.id === rev.revieweeId)).toBe(true);
    }
  });
});
