import { describe, expect, it } from 'vitest';
import {
  calculateWalletSummary,
  canTransitionExchange,
  computeProviderStats,
  formatCredits,
  formatDuration,
  hasTransactionWithKey,
  minutesToCredits,
  recommendListings,
  roundCredits,
  validateDonation,
  validateExchangeRequest,
  validateReview,
} from './credits';
import type { Exchange, Review, ServiceListing, User, WalletTransaction } from '@/types/domain';

const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'Test User',
  email: 'test@example.com',
  avatarColor: '#2563eb',
  bio: '',
  community: 'Campus',
  languages: ['English'],
  availability: ['Weekday evenings'],
  preferredMode: 'online',
  skillsOffered: [],
  skillsWanted: [],
  verifiedSkills: [],
  role: 'member',
  accountStatus: 'active',
  onboardingCompleted: true,
  notificationPrefs: { exchangeRequests: true, statusUpdates: true, creditActivity: true, reviews: true },
  createdAt: '2026-10-01T10:00:00Z',
  ...overrides,
});

const makeListing = (overrides: Partial<ServiceListing> = {}): ServiceListing => ({
  id: 'l1',
  providerId: 'u2',
  title: 'Math Tutoring',
  category: 'Academic Support',
  summary: 'Algebra and calculus help',
  description: 'Full description',
  tags: ['Math'],
  durationOptions: [30, 60, 90],
  mode: 'online',
  availability: ['Mon 4pm'],
  requirements: 'Bring problems',
  status: 'active',
  createdAt: '2026-10-01T10:00:00Z',
  ...overrides,
});

const makeExchange = (overrides: Partial<Exchange> = {}): Exchange => ({
  id: 'ex1',
  listingId: 'l1',
  listingTitle: 'Math Tutoring',
  providerId: 'u2',
  receiverId: 'u1',
  requestedMinutes: 60,
  creditAmount: 1,
  requestedAt: '2026-10-05T10:00:00Z',
  scheduledAt: '2026-10-06T16:00:00Z',
  mode: 'online',
  message: 'Need help with calculus',
  status: 'REQUESTED',
  providerConfirmed: false,
  receiverConfirmed: false,
  ...overrides,
});

describe('TIME BANK Domain & Business Logic (20 Test Cases)', () => {
  it('TC-01: converts 60 minutes to 1.0 credit', () => {
    expect(minutesToCredits(60)).toBe(1);
  });

  it('TC-02: converts 30 minutes to 0.5 credits and 90 minutes to 1.5 credits', () => {
    expect(minutesToCredits(30)).toBe(0.5);
    expect(minutesToCredits(90)).toBe(1.5);
  });

  it('TC-03: throws on zero or negative duration minutes', () => {
    expect(() => minutesToCredits(0)).toThrow();
    expect(() => minutesToCredits(-30)).toThrow();
  });

  it('TC-04: avoids floating point drift with roundCredits', () => {
    expect(roundCredits(0.1 + 0.2)).toBe(0.3);
    expect(roundCredits(1.4999999)).toBe(1.5);
  });

  it('TC-05: formats credits and durations consistently', () => {
    expect(formatCredits(2)).toBe('2.0');
    expect(formatCredits(1.5)).toBe('1.5');
    expect(formatDuration(30)).toBe('30 min');
    expect(formatDuration(60)).toBe('1 hr');
    expect(formatDuration(90)).toBe('1 hr 30 min');
  });

  it('TC-06: derives wallet balance strictly from append-only ledger', () => {
    const txs: WalletTransaction[] = [
      {
        id: 't1',
        userId: 'u1',
        type: 'onboarding_bonus',
        direction: 'received',
        amount: 2,
        description: 'Demo onboarding credits',
        createdAt: '2026-10-01T10:00:00Z',
        status: 'completed',
        idempotencyKey: 'seed-u1-bonus',
      },
      {
        id: 't2',
        userId: 'u1',
        exchangeId: 'ex1',
        type: 'exchange_credit',
        direction: 'earned',
        amount: 1.5,
        description: 'Provided tutoring',
        createdAt: '2026-10-02T10:00:00Z',
        status: 'completed',
        idempotencyKey: 'ex1-credit',
      },
      {
        id: 't3',
        userId: 'u1',
        exchangeId: 'ex2',
        type: 'exchange_debit',
        direction: 'spent',
        amount: 1,
        description: 'Received Python help',
        createdAt: '2026-10-03T10:00:00Z',
        status: 'completed',
        idempotencyKey: 'ex2-debit',
      },
      {
        id: 't4',
        userId: 'u1',
        type: 'donation_out',
        direction: 'donated',
        amount: 0.5,
        description: 'Donated to Community Pool',
        createdAt: '2026-10-04T10:00:00Z',
        status: 'completed',
        idempotencyKey: 'don-1',
      },
    ];
    const summary = calculateWalletSummary('u1', txs);
    expect(summary.available).toBe(2);
    expect(summary.earned).toBe(1.5);
    expect(summary.spent).toBe(1);
    expect(summary.donated).toBe(0.5);
    expect(summary.received).toBe(2);
  });

  it('TC-07: excludes reversed transactions from available wallet balance', () => {
    const txs: WalletTransaction[] = [
      {
        id: 't1',
        userId: 'u1',
        type: 'onboarding_bonus',
        direction: 'received',
        amount: 2,
        description: 'Bonus',
        createdAt: '2026-10-01T10:00:00Z',
        status: 'completed',
        idempotencyKey: 'k1',
      },
      {
        id: 't2',
        userId: 'u1',
        type: 'exchange_credit',
        direction: 'earned',
        amount: 5,
        description: 'Reversed credit',
        createdAt: '2026-10-02T10:00:00Z',
        status: 'reversed',
        idempotencyKey: 'k2',
      },
    ];
    expect(calculateWalletSummary('u1', txs).available).toBe(2);
  });

  it('TC-08: detects duplicate transaction idempotency keys', () => {
    const txs: WalletTransaction[] = [
      {
        id: 't1',
        userId: 'u2',
        exchangeId: 'ex1',
        type: 'exchange_credit',
        direction: 'earned',
        amount: 1,
        description: 'Completed exchange',
        createdAt: '2026-10-06T17:00:00Z',
        status: 'completed',
        idempotencyKey: 'exchange:ex1:credit',
      },
    ];
    expect(hasTransactionWithKey(txs, 'exchange:ex1:credit')).toBe(true);
    expect(hasTransactionWithKey(txs, 'exchange:ex2:credit')).toBe(false);
  });

  it('TC-09: allows valid forward exchange state transitions', () => {
    expect(canTransitionExchange('REQUESTED', 'ACCEPTED')).toBe(true);
    expect(canTransitionExchange('ACCEPTED', 'SCHEDULED')).toBe(true);
    expect(canTransitionExchange('SCHEDULED', 'IN_PROGRESS')).toBe(true);
    expect(canTransitionExchange('IN_PROGRESS', 'AWAITING_CONFIRMATION')).toBe(true);
    expect(canTransitionExchange('AWAITING_CONFIRMATION', 'COMPLETED')).toBe(true);
  });

  it('TC-10: blocks invalid exchange state jumps and terminal-state mutations', () => {
    expect(canTransitionExchange('REQUESTED', 'COMPLETED')).toBe(false);
    expect(canTransitionExchange('REJECTED', 'COMPLETED')).toBe(false);
    expect(canTransitionExchange('CANCELLED', 'COMPLETED')).toBe(false);
    expect(canTransitionExchange('COMPLETED', 'CANCELLED')).toBe(false);
  });

  it('TC-11: rejects exchange request when receiver has insufficient credits', () => {
    const err = validateExchangeRequest({
      requester: makeUser({ id: 'u1' }),
      listing: makeListing({ providerId: 'u2' }),
      requestedMinutes: 60,
      scheduledAt: '2026-10-10T10:00',
      availableCredits: 0.5,
      existingExchanges: [],
    });
    expect(err).toContain('do not have enough credits');
  });

  it('TC-12: rejects exchange request for own listing', () => {
    const err = validateExchangeRequest({
      requester: makeUser({ id: 'u2' }),
      listing: makeListing({ providerId: 'u2' }),
      requestedMinutes: 60,
      scheduledAt: '2026-10-10T10:00',
      availableCredits: 5,
      existingExchanges: [],
    });
    expect(err).toContain('own service listing');
  });

  it('TC-13: rejects exchange request for paused listing', () => {
    const err = validateExchangeRequest({
      requester: makeUser({ id: 'u1' }),
      listing: makeListing({ status: 'paused' }),
      requestedMinutes: 60,
      scheduledAt: '2026-10-10T10:00',
      availableCredits: 5,
      existingExchanges: [],
    });
    expect(err).toContain('paused');
  });

  it('TC-14: rejects exchange request from suspended account', () => {
    const err = validateExchangeRequest({
      requester: makeUser({ id: 'u1', accountStatus: 'suspended' }),
      listing: makeListing({ providerId: 'u2' }),
      requestedMinutes: 60,
      scheduledAt: '2026-10-10T10:00',
      availableCredits: 5,
      existingExchanges: [],
    });
    expect(err).toContain('suspended');
  });

  it('TC-15: prevents duplicate active exchange request on the same listing', () => {
    const err = validateExchangeRequest({
      requester: makeUser({ id: 'u1' }),
      listing: makeListing({ providerId: 'u2' }),
      requestedMinutes: 60,
      scheduledAt: '2026-10-10T10:00',
      availableCredits: 5,
      existingExchanges: [makeExchange({ status: 'REQUESTED' })],
    });
    expect(err).toContain('already have an active exchange');
  });

  it('TC-16: validates donation amounts against zero, negative, and available balance', () => {
    expect(validateDonation(0, 3)).toContain('greater than 0');
    expect(validateDonation(-1, 3)).toContain('greater than 0');
    expect(validateDonation(4, 3)).toContain('Insufficient credits');
    expect(validateDonation(1.5, 3)).toBeNull();
  });

  it('TC-17: allows reviews only for COMPLETED exchanges by the receiver', () => {
    expect(
      validateReview({
        exchange: makeExchange({ status: 'ACCEPTED' }),
        reviewerId: 'u1',
        rating: 5,
        comment: 'Great session!',
        existingReviews: [],
      }),
    ).toContain('completed');

    expect(
      validateReview({
        exchange: makeExchange({ status: 'COMPLETED' }),
        reviewerId: 'u2',
        rating: 5,
        comment: 'Self review attempt',
        existingReviews: [],
      }),
    ).toContain('receiver');
  });

  it('TC-18: prevents duplicate reviews for the same completed exchange', () => {
    const existing: Review[] = [
      {
        id: 'r1',
        exchangeId: 'ex1',
        reviewerId: 'u1',
        revieweeId: 'u2',
        rating: 5,
        comment: 'Very helpful',
        tags: ['Helpful'],
        createdAt: '2026-10-07T10:00:00Z',
      },
    ];
    expect(
      validateReview({
        exchange: makeExchange({ status: 'COMPLETED' }),
        reviewerId: 'u1',
        rating: 5,
        comment: 'Duplicate review',
        existingReviews: existing,
      }),
    ).toContain('already reviewed');
  });

  it('TC-19: computes transparent provider trust stats (completed count, avg rating, reliability)', () => {
    const exchanges: Exchange[] = [
      makeExchange({ id: 'e1', providerId: 'u2', status: 'COMPLETED' }),
      makeExchange({ id: 'e2', providerId: 'u2', status: 'COMPLETED' }),
      makeExchange({ id: 'e3', providerId: 'u2', status: 'DISPUTED' }),
    ];
    const reviews: Review[] = [
      { id: 'r1', exchangeId: 'e1', reviewerId: 'u1', revieweeId: 'u2', rating: 5, comment: 'Great', tags: [], createdAt: '' },
      { id: 'r2', exchangeId: 'e2', reviewerId: 'u1', revieweeId: 'u2', rating: 4, comment: 'Good', tags: [], createdAt: '' },
    ];
    const stats = computeProviderStats('u2', exchanges, reviews);
    expect(stats.completedCount).toBe(2);
    expect(stats.reviewCount).toBe(2);
    expect(stats.averageRating).toBe(4.5);
    expect(stats.reliabilityPercent).toBe(67);
  });

  it('TC-20: ranks marketplace recommendations using rule-based wanted-skill overlap', () => {
    const user = makeUser({ id: 'u1', skillsWanted: ['Python'], preferredMode: 'online' });
    const mathListing = makeListing({ id: 'l-math', title: 'Math Tutoring', tags: ['Math'], providerId: 'u2' });
    const pyListing = makeListing({ id: 'l-py', title: 'Python Basics', tags: ['Python'], providerId: 'u3' });
    const ranked = recommendListings(user, [mathListing, pyListing], [], []);
    expect(ranked[0].id).toBe('l-py');
  });
});
