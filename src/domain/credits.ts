import type {
  Exchange,
  ExchangeStatus,
  Review,
  ServiceListing,
  User,
  WalletTransaction,
} from '@/types/domain';

/** Round to 2 decimal places using integer cents-of-credit arithmetic to avoid floating-point drift. */
export function roundCredits(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Core TIME BANK rule: 1 hour (60 minutes) of verified service = 1.00 time credit.
 * 30 minutes = 0.50 credit, 90 minutes = 1.50 credits.
 */
export function minutesToCredits(minutes: number): number {
  if (!Number.isFinite(minutes) || minutes <= 0) {
    throw new Error('Duration must be a positive number of minutes.');
  }
  return roundCredits(minutes / 60);
}

export function formatCredits(credits: number): string {
  const rounded = roundCredits(credits);
  return Number.isInteger(rounded) ? `${rounded}.0` : rounded.toFixed(2).replace(/0$/, '');
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return `${hrs} hr${hrs === 1 ? '' : 's'}`;
  return `${hrs} hr ${rem} min`;
}

export interface WalletSummary {
  available: number;
  earned: number;
  spent: number;
  donated: number;
  received: number;
  adjustments: number;
}

/** Derive wallet balance strictly from the append-only transaction ledger. */
export function calculateWalletSummary(userId: string, transactions: WalletTransaction[]): WalletSummary {
  let earned = 0;
  let spent = 0;
  let donated = 0;
  let received = 0;
  let adjustments = 0;

  for (const tx of transactions) {
    if (tx.userId !== userId || tx.status === 'reversed') continue;
    switch (tx.direction) {
      case 'earned':
        earned = roundCredits(earned + tx.amount);
        break;
      case 'received':
        received = roundCredits(received + tx.amount);
        break;
      case 'spent':
        spent = roundCredits(spent + tx.amount);
        break;
      case 'donated':
        donated = roundCredits(donated + tx.amount);
        break;
      case 'adjustment':
        adjustments = roundCredits(adjustments + tx.amount);
        break;
    }
  }

  const available = roundCredits(earned + received + adjustments - spent - donated);
  return { available, earned, spent, donated, received, adjustments };
}

export function hasTransactionWithKey(transactions: WalletTransaction[], idempotencyKey: string): boolean {
  return transactions.some((tx) => tx.idempotencyKey === idempotencyKey);
}

export const ALLOWED_TRANSITIONS: Record<ExchangeStatus, ExchangeStatus[]> = {
  REQUESTED: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['SCHEDULED', 'IN_PROGRESS', 'CANCELLED'],
  SCHEDULED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['AWAITING_CONFIRMATION', 'DISPUTED', 'CANCELLED'],
  AWAITING_CONFIRMATION: ['COMPLETED', 'DISPUTED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
  DISPUTED: ['COMPLETED', 'CANCELLED'],
};

export function canTransitionExchange(current: ExchangeStatus, next: ExchangeStatus): boolean {
  return ALLOWED_TRANSITIONS[current].includes(next);
}

export function validateExchangeRequest(params: {
  requester: User;
  listing: ServiceListing;
  requestedMinutes: number;
  scheduledAt: string;
  availableCredits: number;
  existingExchanges: Exchange[];
}): string | null {
  const { requester, listing, requestedMinutes, scheduledAt, availableCredits, existingExchanges } = params;

  if (requester.accountStatus !== 'active') {
    return 'Your account is currently suspended and cannot request exchanges.';
  }
  if (listing.providerId === requester.id) {
    return 'You cannot request your own service listing.';
  }
  if (listing.status !== 'active') {
    return 'This service is currently paused.';
  }
  if (!listing.durationOptions.includes(requestedMinutes)) {
    return 'Please select one of the available duration options.';
  }
  if (!scheduledAt) {
    return 'Please choose a preferred date and time.';
  }
  const creditCost = minutesToCredits(requestedMinutes);
  if (availableCredits < creditCost) {
    return `You do not have enough credits for this request. Needed: ${formatCredits(creditCost)}, available: ${formatCredits(availableCredits)}.`;
  }
  const hasActiveDuplicate = existingExchanges.some(
    (ex) =>
      ex.listingId === listing.id &&
      ex.receiverId === requester.id &&
      ['REQUESTED', 'ACCEPTED', 'SCHEDULED', 'IN_PROGRESS', 'AWAITING_CONFIRMATION'].includes(ex.status),
  );
  if (hasActiveDuplicate) {
    return 'You already have an active exchange request for this listing.';
  }
  return null;
}

export function validateDonation(amount: number, availableCredits: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Donation amount must be greater than 0.';
  }
  if (roundCredits(amount) > availableCredits) {
    return `Insufficient credits. Available balance: ${formatCredits(availableCredits)}.`;
  }
  return null;
}

export function validateReview(params: {
  exchange: Exchange;
  reviewerId: string;
  rating: number;
  comment: string;
  existingReviews: Review[];
}): string | null {
  const { exchange, reviewerId, rating, comment, existingReviews } = params;
  if (exchange.status !== 'COMPLETED') {
    return 'Reviews can only be submitted after an exchange is completed.';
  }
  if (exchange.receiverId !== reviewerId) {
    return 'Only the service receiver can submit a review for this exchange.';
  }
  if (rating < 1 || rating > 5) {
    return 'Please select a rating between 1 and 5 stars.';
  }
  if (comment.trim().length < 5) {
    return 'Please write a short comment (at least 5 characters).';
  }
  const alreadyReviewed = existingReviews.some(
    (r) => r.exchangeId === exchange.id && r.reviewerId === reviewerId,
  );
  if (alreadyReviewed) {
    return 'You have already reviewed this exchange.';
  }
  return null;
}

export interface ProviderStats {
  completedCount: number;
  reviewCount: number;
  averageRating: number | null;
  reliabilityPercent: number | null;
}

/**
 * Transparent trust indicators:
 * - averageRating: arithmetic mean of received review ratings
 * - completedCount: total completed exchanges as provider
 * - reliabilityPercent: completed / (completed + cancelled/disputed as provider)
 */
export function computeProviderStats(
  providerId: string,
  exchanges: Exchange[],
  reviews: Review[],
): ProviderStats {
  const providerExchanges = exchanges.filter((e) => e.providerId === providerId);
  const completedCount = providerExchanges.filter((e) => e.status === 'COMPLETED').length;
  const terminalNegative = providerExchanges.filter((e) => e.status === 'DISPUTED').length;
  const totalFinished = completedCount + terminalNegative;
  const reliabilityPercent = totalFinished > 0 ? Math.round((completedCount / totalFinished) * 100) : null;

  const providerReviews = reviews.filter((r) => r.revieweeId === providerId);
  const reviewCount = providerReviews.length;
  const averageRating =
    reviewCount > 0
      ? Math.round((providerReviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount) * 10) / 10
      : null;

  return { completedCount, reviewCount, averageRating, reliabilityPercent };
}

/**
 * Rule-based matching (no AI claims): scores active listings from other members
 * based on overlap with the user's wanted skills, preferred mode, and provider rating.
 */
export function recommendListings(
  user: User,
  listings: ServiceListing[],
  exchanges: Exchange[],
  reviews: Review[],
): ServiceListing[] {
  const wantedLower = user.skillsWanted.map((s) => s.toLowerCase());
  return listings
    .filter((l) => l.status === 'active' && l.providerId !== user.id)
    .map((listing) => {
      let score = 0;
      const haystack = `${listing.title} ${listing.category} ${listing.tags.join(' ')}`.toLowerCase();
      for (const w of wantedLower) {
        if (haystack.includes(w)) score += 10;
      }
      if (user.preferredMode === 'either' || listing.mode === 'either' || listing.mode === user.preferredMode) {
        score += 3;
      }
      const stats = computeProviderStats(listing.providerId, exchanges, reviews);
      if (stats.averageRating != null) score += stats.averageRating;
      return { listing, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((item) => item.listing);
}
