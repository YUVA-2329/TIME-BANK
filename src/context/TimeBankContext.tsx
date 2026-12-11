import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createSeedState } from '@/data/seed';
import {
  calculateWalletSummary,
  canTransitionExchange,
  hasTransactionWithKey,
  minutesToCredits,
  roundCredits,
  validateDonation,
  validateExchangeRequest,
  validateReview,
} from '@/domain/credits';
import type {
  AuditEvent,
  Dispute,
  Donation,
  Exchange,
  ExchangeMode,
  ListingStatus,
  Notification,
  NotificationPreferences,
  Review,
  ServiceListing,
  SkillCategory,
  TimeBankState,
  User,
  WalletTransaction,
} from '@/types/domain';

const STORAGE_KEY = 'timebank_prototype_state_v1';

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialState(): TimeBankState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as TimeBankState;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.listings)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to deterministic seed
  }
  return createSeedState();
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  community: string;
}

export interface OnboardingInput {
  bio: string;
  skillsOffered: string[];
  skillsWanted: string[];
  availability: string[];
  preferredMode: ExchangeMode;
  languages: string[];
  community: string;
}

export interface ListingInput {
  title: string;
  category: SkillCategory;
  summary: string;
  description: string;
  tags: string[];
  durationOptions: number[];
  mode: ExchangeMode;
  location?: string;
  availability: string[];
  requirements: string;
  status: ListingStatus;
}

export interface RequestExchangeInput {
  listingId: string;
  requestedMinutes: number;
  scheduledAt: string;
  mode: 'online' | 'in_person';
  message: string;
}

interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface TimeBankContextValue {
  state: TimeBankState;
  currentUser: User | null;
  storageError: string | null;
  // Auth & demo controls
  login: (email: string, password: string) => ActionResult<User>;
  loginAsDemoUser: (userId: string) => ActionResult<User>;
  register: (input: RegisterInput) => ActionResult<User>;
  logout: () => void;
  completeOnboarding: (input: OnboardingInput) => ActionResult;
  updateProfile: (updates: Partial<Pick<User, 'name' | 'bio' | 'community' | 'languages' | 'availability' | 'preferredMode' | 'skillsOffered' | 'skillsWanted' | 'notificationPrefs'>>) => ActionResult;
  // Listings
  createListing: (input: ListingInput) => ActionResult<ServiceListing>;
  updateListing: (listingId: string, input: ListingInput) => ActionResult;
  toggleListingStatus: (listingId: string) => ActionResult;
  deleteListing: (listingId: string) => ActionResult;
  // Exchanges
  requestExchange: (input: RequestExchangeInput) => ActionResult<Exchange>;
  acceptExchange: (exchangeId: string) => ActionResult;
  rejectExchange: (exchangeId: string, reason?: string) => ActionResult;
  cancelExchange: (exchangeId: string, reason?: string) => ActionResult;
  rescheduleExchange: (exchangeId: string, scheduledAt: string) => ActionResult;
  startExchange: (exchangeId: string) => ActionResult;
  markProviderDelivered: (exchangeId: string) => ActionResult;
  confirmReceiverCompleted: (exchangeId: string) => ActionResult;
  raiseDispute: (exchangeId: string, reason: string, description: string) => ActionResult;
  // Reviews
  submitReview: (exchangeId: string, rating: number, comment: string, tags: string[]) => ActionResult;
  // Donations
  donateCredits: (recipientId: string, recipientName: string, amount: number, message: string) => ActionResult;
  // Notifications
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  // Admin
  adminSetUserStatus: (userId: string, status: 'active' | 'suspended') => ActionResult;
  adminModerateListing: (listingId: string, status: ListingStatus, reason: string) => ActionResult;
  adminUpdateDispute: (disputeId: string, status: Dispute['status'], adminNote: string, resolveExchangeAs?: 'COMPLETED' | 'CANCELLED') => ActionResult;
  adminAdjustCredits: (userId: string, delta: number, reason: string) => ActionResult;
  // Reset
  resetDemoData: () => void;
}

const TimeBankContext = createContext<TimeBankContextValue | null>(null);

const AVATAR_COLORS = ['#2563eb', '#0d9488', '#7c3aed', '#d97706', '#db2777', '#059669', '#4f46e5'];

export function TimeBankProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TimeBankState>(loadInitialState);
  const [storageError, setStorageError] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setStorageError(null);
    } catch {
      setStorageError('Unable to save demo state to browser storage.');
    }
  }, [state]);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;

  const login = useCallback(
    (email: string, password: string): ActionResult<User> => {
      const normalized = email.trim().toLowerCase();
      const user = state.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) return { ok: false, error: 'No demo account found with that email address.' };
      if (user.password && user.password !== password) {
        return { ok: false, error: 'Incorrect password. For demo accounts, the password is "demo".' };
      }
      if (user.accountStatus === 'suspended') {
        return { ok: false, error: 'This account is currently suspended by an administrator.' };
      }
      setState((prev) => ({ ...prev, currentUserId: user.id }));
      return { ok: true, data: user };
    },
    [state.users],
  );

  const loginAsDemoUser = useCallback(
    (userId: string): ActionResult<User> => {
      const user = state.users.find((u) => u.id === userId);
      if (!user) return { ok: false, error: 'Selected demo account was not found.' };
      if (user.accountStatus === 'suspended') {
        return { ok: false, error: 'This account is currently suspended.' };
      }
      setState((prev) => ({ ...prev, currentUserId: user.id }));
      return { ok: true, data: user };
    },
    [state.users],
  );

  const register = useCallback(
    (input: RegisterInput): ActionResult<User> => {
      const normalized = input.email.trim().toLowerCase();
      if (state.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'An account with this email already exists.' };
      }
      const id = uid('u');
      const now = new Date().toISOString();
      const newUser: User = {
        id,
        name: input.name.trim(),
        email: normalized,
        password: input.password,
        avatarColor: AVATAR_COLORS[state.users.length % AVATAR_COLORS.length],
        bio: '',
        community: input.community.trim() || 'North Campus & Local Hub',
        languages: ['English'],
        availability: ['Weekday evenings'],
        preferredMode: 'either',
        skillsOffered: [],
        skillsWanted: [],
        verifiedSkills: [],
        role: 'member',
        accountStatus: 'active',
        onboardingCompleted: false,
        notificationPrefs: { exchangeRequests: true, statusUpdates: true, creditActivity: true, reviews: true },
        createdAt: now,
      };
      const onboardingTx: WalletTransaction = {
        id: uid('tx'),
        userId: id,
        type: 'onboarding_bonus',
        direction: 'received',
        amount: 2,
        description: 'Demo community onboarding credits',
        createdAt: now,
        status: 'completed',
        idempotencyKey: `onboarding:${id}`,
      };
      setState((prev) => ({
        ...prev,
        currentUserId: id,
        users: [...prev.users, newUser],
        transactions: [onboardingTx, ...prev.transactions],
      }));
      return { ok: true, data: newUser };
    },
    [state.users],
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const completeOnboarding = useCallback(
    (input: OnboardingInput): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                bio: input.bio.trim(),
                skillsOffered: input.skillsOffered,
                skillsWanted: input.skillsWanted,
                availability: input.availability,
                preferredMode: input.preferredMode,
                languages: input.languages,
                community: input.community || u.community,
                onboardingCompleted: true,
              }
            : u,
        ),
      }));
      return { ok: true };
    },
    [currentUser],
  );

  const updateProfile = useCallback(
    (
      updates: Partial<
        Pick<
          User,
          | 'name'
          | 'bio'
          | 'community'
          | 'languages'
          | 'availability'
          | 'preferredMode'
          | 'skillsOffered'
          | 'skillsWanted'
          | 'notificationPrefs'
        >
      >,
    ): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) =>
          u.id === currentUser.id
            ? {
                ...u,
                ...updates,
                notificationPrefs: updates.notificationPrefs
                  ? ({ ...u.notificationPrefs, ...updates.notificationPrefs } as NotificationPreferences)
                  : u.notificationPrefs,
              }
            : u,
        ),
      }));
      return { ok: true };
    },
    [currentUser],
  );

  const createListing = useCallback(
    (input: ListingInput): ActionResult<ServiceListing> => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      if (!input.title.trim()) return { ok: false, error: 'Service title is required.' };
      if (input.durationOptions.length === 0) return { ok: false, error: 'Select at least one duration option.' };

      const listing: ServiceListing = {
        id: uid('l'),
        providerId: currentUser.id,
        title: input.title.trim(),
        category: input.category,
        summary: input.summary.trim(),
        description: input.description.trim(),
        tags: input.tags,
        durationOptions: [...input.durationOptions].sort((a, b) => a - b),
        mode: input.mode,
        location: input.location?.trim(),
        availability: input.availability,
        requirements: input.requirements.trim(),
        status: input.status,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        listings: [listing, ...prev.listings],
      }));
      return { ok: true, data: listing };
    },
    [currentUser],
  );

  const updateListing = useCallback(
    (listingId: string, input: ListingInput): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const existing = state.listings.find((l) => l.id === listingId);
      if (!existing) return { ok: false, error: 'Listing not found.' };
      if (existing.providerId !== currentUser.id && currentUser.role !== 'admin') {
        return { ok: false, error: 'You can only edit your own listings.' };
      }
      setState((prev) => ({
        ...prev,
        listings: prev.listings.map((l) =>
          l.id === listingId
            ? {
                ...l,
                ...input,
                title: input.title.trim(),
                summary: input.summary.trim(),
                description: input.description.trim(),
                location: input.location?.trim(),
                requirements: input.requirements.trim(),
                durationOptions: [...input.durationOptions].sort((a, b) => a - b),
              }
            : l,
        ),
      }));
      return { ok: true };
    },
    [currentUser, state.listings],
  );

  const toggleListingStatus = useCallback(
    (listingId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const existing = state.listings.find((l) => l.id === listingId);
      if (!existing) return { ok: false, error: 'Listing not found.' };
      if (existing.providerId !== currentUser.id) return { ok: false, error: 'Not authorized.' };
      const nextStatus: ListingStatus = existing.status === 'active' ? 'paused' : 'active';
      setState((prev) => ({
        ...prev,
        listings: prev.listings.map((l) => (l.id === listingId ? { ...l, status: nextStatus } : l)),
      }));
      return { ok: true };
    },
    [currentUser, state.listings],
  );

  const deleteListing = useCallback(
    (listingId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const existing = state.listings.find((l) => l.id === listingId);
      if (!existing) return { ok: false, error: 'Listing not found.' };
      if (existing.providerId !== currentUser.id) return { ok: false, error: 'Not authorized.' };
      const hasLinkedExchanges = state.exchanges.some((e) => e.listingId === listingId);
      if (hasLinkedExchanges) {
        return {
          ok: false,
          error: 'This listing has exchange history. Pause it instead so historical records remain intact.',
        };
      }
      setState((prev) => ({
        ...prev,
        listings: prev.listings.filter((l) => l.id !== listingId),
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges, state.listings],
  );

  const requestExchange = useCallback(
    (input: RequestExchangeInput): ActionResult<Exchange> => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const listing = state.listings.find((l) => l.id === input.listingId);
      if (!listing) return { ok: false, error: 'Service listing not found.' };

      const wallet = calculateWalletSummary(currentUser.id, state.transactions);
      const err = validateExchangeRequest({
        requester: currentUser,
        listing,
        requestedMinutes: input.requestedMinutes,
        scheduledAt: input.scheduledAt,
        availableCredits: wallet.available,
        existingExchanges: state.exchanges,
      });
      if (err) return { ok: false, error: err };

      const creditAmount = minutesToCredits(input.requestedMinutes);
      const now = new Date().toISOString();
      const exchange: Exchange = {
        id: uid('ex'),
        listingId: listing.id,
        listingTitle: listing.title,
        providerId: listing.providerId,
        receiverId: currentUser.id,
        requestedMinutes: input.requestedMinutes,
        creditAmount,
        requestedAt: now,
        scheduledAt: input.scheduledAt,
        mode: input.mode,
        message: input.message.trim(),
        status: 'REQUESTED',
        providerConfirmed: false,
        receiverConfirmed: false,
      };
      const notif: Notification = {
        id: uid('n'),
        userId: listing.providerId,
        type: 'exchange_request',
        title: 'New exchange request',
        message: `${currentUser.name} requested ${creditAmount} hr of ${listing.title}.`,
        relatedEntityType: 'exchange',
        relatedEntityId: exchange.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: [exchange, ...prev.exchanges],
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true, data: exchange };
    },
    [currentUser, state.exchanges, state.listings, state.transactions],
  );

  const acceptExchange = useCallback(
    (exchangeId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (ex.providerId !== currentUser.id) return { ok: false, error: 'Only the provider can accept this request.' };
      if (!canTransitionExchange(ex.status, 'ACCEPTED')) {
        return { ok: false, error: `Cannot accept an exchange in ${ex.status} status.` };
      }
      const now = new Date().toISOString();
      const notif: Notification = {
        id: uid('n'),
        userId: ex.receiverId,
        type: 'exchange_accepted',
        title: 'Exchange request accepted',
        message: `${currentUser.name} accepted and scheduled "${ex.listingTitle}".`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) => (e.id === exchangeId ? { ...e, status: 'SCHEDULED' } : e)),
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges],
  );

  const rejectExchange = useCallback(
    (exchangeId: string, reason?: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (ex.providerId !== currentUser.id) return { ok: false, error: 'Only the provider can decline this request.' };
      if (!canTransitionExchange(ex.status, 'REJECTED')) {
        return { ok: false, error: `Cannot decline an exchange in ${ex.status} status.` };
      }
      const now = new Date().toISOString();
      const notif: Notification = {
        id: uid('n'),
        userId: ex.receiverId,
        type: 'exchange_rejected',
        title: 'Exchange request declined',
        message: `${currentUser.name} declined "${ex.listingTitle}". No credits were charged.`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) =>
          e.id === exchangeId ? { ...e, status: 'REJECTED', cancellationReason: reason } : e,
        ),
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges],
  );

  const cancelExchange = useCallback(
    (exchangeId: string, reason?: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (ex.receiverId !== currentUser.id && ex.providerId !== currentUser.id) {
        return { ok: false, error: 'Not authorized to cancel this exchange.' };
      }
      if (!canTransitionExchange(ex.status, 'CANCELLED')) {
        return { ok: false, error: `Cannot cancel an exchange in ${ex.status} status.` };
      }
      const otherId = ex.receiverId === currentUser.id ? ex.providerId : ex.receiverId;
      const now = new Date().toISOString();
      const notif: Notification = {
        id: uid('n'),
        userId: otherId,
        type: 'exchange_cancelled',
        title: 'Exchange cancelled',
        message: `${currentUser.name} cancelled "${ex.listingTitle}".`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) =>
          e.id === exchangeId ? { ...e, status: 'CANCELLED', cancellationReason: reason } : e,
        ),
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges],
  );

  const rescheduleExchange = useCallback(
    (exchangeId: string, scheduledAt: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (!['REQUESTED', 'ACCEPTED', 'SCHEDULED'].includes(ex.status)) {
        return { ok: false, error: 'Can only reschedule before the session starts.' };
      }
      const otherId = ex.receiverId === currentUser.id ? ex.providerId : ex.receiverId;
      const now = new Date().toISOString();
      const notif: Notification = {
        id: uid('n'),
        userId: otherId,
        type: 'exchange_scheduled',
        title: 'Schedule updated',
        message: `${currentUser.name} updated the session time for "${ex.listingTitle}".`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) => (e.id === exchangeId ? { ...e, scheduledAt } : e)),
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges],
  );

  const startExchange = useCallback(
    (exchangeId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (ex.providerId !== currentUser.id) return { ok: false, error: 'Only the provider can start the session.' };
      if (!canTransitionExchange(ex.status, 'IN_PROGRESS')) {
        return { ok: false, error: `Cannot start an exchange in ${ex.status} status.` };
      }
      const now = new Date().toISOString();
      const notif: Notification = {
        id: uid('n'),
        userId: ex.receiverId,
        type: 'exchange_in_progress',
        title: 'Session started',
        message: `${currentUser.name} marked "${ex.listingTitle}" as in progress.`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) => (e.id === exchangeId ? { ...e, status: 'IN_PROGRESS' } : e)),
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges],
  );

  const markProviderDelivered = useCallback(
    (exchangeId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (ex.providerId !== currentUser.id) {
        return { ok: false, error: 'Only the service provider can mark the session delivered.' };
      }
      if (!['IN_PROGRESS', 'SCHEDULED'].includes(ex.status)) {
        return { ok: false, error: `Cannot mark delivered from ${ex.status} status.` };
      }
      const now = new Date().toISOString();
      const notif: Notification = {
        id: uid('n'),
        userId: ex.receiverId,
        type: 'confirmation_required',
        title: 'Confirm service completion',
        message: `${currentUser.name} marked "${ex.listingTitle}" as delivered. Confirm receipt to transfer ${ex.creditAmount} credit(s).`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) =>
          e.id === exchangeId
            ? { ...e, status: 'AWAITING_CONFIRMATION', providerConfirmed: true }
            : e,
        ),
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges],
  );

  const confirmReceiverCompleted = useCallback(
    (exchangeId: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (ex.receiverId !== currentUser.id) {
        return { ok: false, error: 'Only the service receiver can confirm receipt.' };
      }
      if (ex.status === 'COMPLETED' || ex.receiverConfirmed) {
        return { ok: false, error: 'This exchange has already been confirmed.' };
      }
      if (ex.status !== 'AWAITING_CONFIRMATION' || !ex.providerConfirmed) {
        return { ok: false, error: 'Provider must mark the service delivered before you can confirm completion.' };
      }

      const creditKey = `exchange:${ex.id}:credit`;
      const debitKey = `exchange:${ex.id}:debit`;
      if (hasTransactionWithKey(state.transactions, creditKey) || hasTransactionWithKey(state.transactions, debitKey)) {
        return { ok: false, error: 'Credits for this exchange have already been recorded.' };
      }

      const receiverWallet = calculateWalletSummary(ex.receiverId, state.transactions);
      if (receiverWallet.available < ex.creditAmount) {
        return { ok: false, error: 'Receiver does not have enough available credits to settle this exchange.' };
      }

      const provider = state.users.find((u) => u.id === ex.providerId);
      const receiver = state.users.find((u) => u.id === ex.receiverId);
      const now = new Date().toISOString();

      const creditTx: WalletTransaction = {
        id: uid('tx'),
        userId: ex.providerId,
        exchangeId: ex.id,
        type: 'exchange_credit',
        direction: 'earned',
        amount: ex.creditAmount,
        description: `Provided: ${ex.listingTitle}`,
        counterpartyId: ex.receiverId,
        counterpartyName: receiver?.name ?? 'Member',
        createdAt: now,
        status: 'completed',
        idempotencyKey: creditKey,
      };
      const debitTx: WalletTransaction = {
        id: uid('tx'),
        userId: ex.receiverId,
        exchangeId: ex.id,
        type: 'exchange_debit',
        direction: 'spent',
        amount: ex.creditAmount,
        description: `Received: ${ex.listingTitle}`,
        counterpartyId: ex.providerId,
        counterpartyName: provider?.name ?? 'Member',
        createdAt: now,
        status: 'completed',
        idempotencyKey: debitKey,
      };
      const providerNotif: Notification = {
        id: uid('n'),
        userId: ex.providerId,
        type: 'credits_earned',
        title: `Earned ${ex.creditAmount} time credit(s)`,
        message: `${receiver?.name ?? 'Member'} confirmed "${ex.listingTitle}". Your wallet has been credited.`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };
      const receiverNotif: Notification = {
        id: uid('n'),
        userId: ex.receiverId,
        type: 'credits_spent',
        title: 'Exchange completed',
        message: `"${ex.listingTitle}" is complete (${ex.creditAmount} credit(s) transferred). You can now leave a review.`,
        relatedEntityType: 'exchange',
        relatedEntityId: ex.id,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) =>
          e.id === exchangeId
            ? { ...e, status: 'COMPLETED', receiverConfirmed: true, completedAt: now }
            : e,
        ),
        transactions: [creditTx, debitTx, ...prev.transactions],
        notifications: [providerNotif, receiverNotif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges, state.transactions, state.users],
  );

  const raiseDispute = useCallback(
    (exchangeId: string, reason: string, description: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };
      if (!canTransitionExchange(ex.status, 'DISPUTED')) {
        return { ok: false, error: `Cannot raise a dispute in ${ex.status} status.` };
      }
      const now = new Date().toISOString();
      const dispute: Dispute = {
        id: uid('disp'),
        exchangeId,
        reporterId: currentUser.id,
        reason: reason.trim(),
        description: description.trim(),
        status: 'open',
        createdAt: now,
        updatedAt: now,
      };
      const audit: AuditEvent = {
        id: uid('aud'),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: 'DISPUTE_OPENED',
        entityType: 'dispute',
        entityId: dispute.id,
        summary: `Opened dispute on "${ex.listingTitle}": ${reason.trim()}`,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        exchanges: prev.exchanges.map((e) => (e.id === exchangeId ? { ...e, status: 'DISPUTED' } : e)),
        disputes: [dispute, ...prev.disputes],
        auditEvents: [audit, ...prev.auditEvents],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges],
  );

  const submitReview = useCallback(
    (exchangeId: string, rating: number, comment: string, tags: string[]): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const ex = state.exchanges.find((e) => e.id === exchangeId);
      if (!ex) return { ok: false, error: 'Exchange not found.' };

      const err = validateReview({
        exchange: ex,
        reviewerId: currentUser.id,
        rating,
        comment,
        existingReviews: state.reviews,
      });
      if (err) return { ok: false, error: err };

      const now = new Date().toISOString();
      const review: Review = {
        id: uid('rev'),
        exchangeId,
        reviewerId: currentUser.id,
        revieweeId: ex.providerId,
        rating,
        comment: comment.trim(),
        tags,
        createdAt: now,
      };
      const notif: Notification = {
        id: uid('n'),
        userId: ex.providerId,
        type: 'review_received',
        title: 'New review received',
        message: `${currentUser.name} rated "${ex.listingTitle}" ${rating}/5 stars.`,
        relatedEntityType: 'review',
        relatedEntityId: review.id,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
        notifications: [notif, ...prev.notifications],
      }));
      return { ok: true };
    },
    [currentUser, state.exchanges, state.reviews],
  );

  const donateCredits = useCallback(
    (recipientId: string, recipientName: string, amount: number, message: string): ActionResult => {
      if (!currentUser) return { ok: false, error: 'Not signed in.' };
      const wallet = calculateWalletSummary(currentUser.id, state.transactions);
      const err = validateDonation(amount, wallet.available);
      if (err) return { ok: false, error: err };

      const cleanAmount = roundCredits(amount);
      const now = new Date().toISOString();
      const donationId = uid('don');
      const donation: Donation = {
        id: donationId,
        donorId: currentUser.id,
        recipientId,
        recipientName,
        amount: cleanAmount,
        message: message.trim(),
        createdAt: now,
      };

      const donorTx: WalletTransaction = {
        id: uid('tx'),
        userId: currentUser.id,
        type: 'donation_out',
        direction: 'donated',
        amount: cleanAmount,
        description: `Donated to ${recipientName}`,
        counterpartyId: recipientId === 'community_pool' ? undefined : recipientId,
        counterpartyName: recipientName,
        createdAt: now,
        status: 'completed',
        idempotencyKey: `donation:${donationId}:out`,
      };

      const newTransactions: WalletTransaction[] = [donorTx];
      const newNotifications: Notification[] = [];

      if (recipientId !== 'community_pool') {
        newTransactions.push({
          id: uid('tx'),
          userId: recipientId,
          type: 'donation_in',
          direction: 'received',
          amount: cleanAmount,
          description: `Community donation from ${currentUser.name}`,
          counterpartyId: currentUser.id,
          counterpartyName: currentUser.name,
          createdAt: now,
          status: 'completed',
          idempotencyKey: `donation:${donationId}:in`,
        });
        newNotifications.push({
          id: uid('n'),
          userId: recipientId,
          type: 'donation_received',
          title: 'Time credits donated to you',
          message: `${currentUser.name} donated ${cleanAmount} credit(s) to your wallet.`,
          relatedEntityType: 'transaction',
          relatedEntityId: donationId,
          createdAt: now,
        });
      }

      const audit: AuditEvent = {
        id: uid('aud'),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: 'DONATION_CREATED',
        entityType: 'donation',
        entityId: donationId,
        summary: `Donated ${cleanAmount} credit(s) to ${recipientName}`,
        createdAt: now,
      };

      setState((prev) => ({
        ...prev,
        donations: [donation, ...prev.donations],
        transactions: [...newTransactions, ...prev.transactions],
        notifications: [...newNotifications, ...prev.notifications],
        auditEvents: [audit, ...prev.auditEvents],
        initiatives:
          recipientId === 'community_pool'
            ? prev.initiatives.map((init, idx) =>
                idx === 0 ? { ...init, poolCreditsReceived: roundCredits(init.poolCreditsReceived + cleanAmount) } : init,
              )
            : prev.initiatives,
      }));
      return { ok: true };
    },
    [currentUser, state.transactions],
  );

  const markNotificationRead = useCallback((notificationId: string) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === notificationId && !n.readAt ? { ...n, readAt: now } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    if (!currentUser) return;
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.userId === currentUser.id && !n.readAt ? { ...n, readAt: now } : n,
      ),
    }));
  }, [currentUser]);

  const adminSetUserStatus = useCallback(
    (userId: string, status: 'active' | 'suspended'): ActionResult => {
      if (!currentUser || currentUser.role !== 'admin') return { ok: false, error: 'Admin role required.' };
      if (userId === currentUser.id) return { ok: false, error: 'Cannot suspend your own admin account.' };
      const target = state.users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'Member not found.' };
      const now = new Date().toISOString();
      const audit: AuditEvent = {
        id: uid('aud'),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: 'MEMBER_STATUS_CHANGED',
        entityType: 'user',
        entityId: userId,
        summary: `Changed ${target.name} status to ${status}`,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, accountStatus: status } : u)),
        auditEvents: [audit, ...prev.auditEvents],
      }));
      return { ok: true };
    },
    [currentUser, state.users],
  );

  const adminModerateListing = useCallback(
    (listingId: string, status: ListingStatus, reason: string): ActionResult => {
      if (!currentUser || currentUser.role !== 'admin') return { ok: false, error: 'Admin role required.' };
      const listing = state.listings.find((l) => l.id === listingId);
      if (!listing) return { ok: false, error: 'Listing not found.' };
      const now = new Date().toISOString();
      const audit: AuditEvent = {
        id: uid('aud'),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: 'LISTING_MODERATED',
        entityType: 'listing',
        entityId: listingId,
        summary: `Set "${listing.title}" to ${status} (${reason.trim() || 'No reason provided'})`,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        listings: prev.listings.map((l) =>
          l.id === listingId ? { ...l, status, moderationReason: reason.trim() } : l,
        ),
        auditEvents: [audit, ...prev.auditEvents],
      }));
      return { ok: true };
    },
    [currentUser, state.listings],
  );

  const adminUpdateDispute = useCallback(
    (
      disputeId: string,
      status: Dispute['status'],
      adminNote: string,
      resolveExchangeAs?: 'COMPLETED' | 'CANCELLED',
    ): ActionResult => {
      if (!currentUser || currentUser.role !== 'admin') return { ok: false, error: 'Admin role required.' };
      const dispute = state.disputes.find((d) => d.id === disputeId);
      if (!dispute) return { ok: false, error: 'Dispute not found.' };
      const now = new Date().toISOString();
      const audit: AuditEvent = {
        id: uid('aud'),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: 'DISPUTE_UPDATED',
        entityType: 'dispute',
        entityId: disputeId,
        summary: `Updated dispute ${disputeId} to ${status}${resolveExchangeAs ? ` (exchange ${resolveExchangeAs})` : ''}`,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        disputes: prev.disputes.map((d) =>
          d.id === disputeId ? { ...d, status, adminNote: adminNote.trim(), updatedAt: now } : d,
        ),
        exchanges: resolveExchangeAs
          ? prev.exchanges.map((e) => (e.id === dispute.exchangeId ? { ...e, status: resolveExchangeAs } : e))
          : prev.exchanges,
        auditEvents: [audit, ...prev.auditEvents],
      }));
      return { ok: true };
    },
    [currentUser, state.disputes],
  );

  const adminAdjustCredits = useCallback(
    (userId: string, delta: number, reason: string): ActionResult => {
      if (!currentUser || currentUser.role !== 'admin') return { ok: false, error: 'Admin role required.' };
      if (!reason.trim()) return { ok: false, error: 'An adjustment reason is required for the audit ledger.' };
      if (!Number.isFinite(delta) || delta === 0) return { ok: false, error: 'Adjustment amount must be non-zero.' };
      const target = state.users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: 'Member not found.' };
      const now = new Date().toISOString();
      const tx: WalletTransaction = {
        id: uid('tx'),
        userId,
        type: 'admin_adjustment',
        direction: 'adjustment',
        amount: roundCredits(delta),
        description: `Admin adjustment: ${reason.trim()}`,
        counterpartyId: currentUser.id,
        counterpartyName: currentUser.name,
        createdAt: now,
        status: 'completed',
        idempotencyKey: `adj:${uid('k')}`,
      };
      const audit: AuditEvent = {
        id: uid('aud'),
        actorId: currentUser.id,
        actorName: currentUser.name,
        action: 'CREDIT_ADJUSTMENT',
        entityType: 'transaction',
        entityId: tx.id,
        summary: `Adjusted ${target.name} by ${delta > 0 ? '+' : ''}${delta} credits (${reason.trim()})`,
        createdAt: now,
      };
      setState((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
        auditEvents: [audit, ...prev.auditEvents],
      }));
      return { ok: true };
    },
    [currentUser, state.users],
  );

  const resetDemoData = useCallback(() => {
    const fresh = createSeedState();
    setState(fresh);
  }, []);

  return (
    <TimeBankContext.Provider
      value={{
        state,
        currentUser,
        storageError,
        login,
        loginAsDemoUser,
        register,
        logout,
        completeOnboarding,
        updateProfile,
        createListing,
        updateListing,
        toggleListingStatus,
        deleteListing,
        requestExchange,
        acceptExchange,
        rejectExchange,
        cancelExchange,
        rescheduleExchange,
        startExchange,
        markProviderDelivered,
        confirmReceiverCompleted,
        raiseDispute,
        submitReview,
        donateCredits,
        markNotificationRead,
        markAllNotificationsRead,
        adminSetUserStatus,
        adminModerateListing,
        adminUpdateDispute,
        adminAdjustCredits,
        resetDemoData,
      }}
    >
      {children}
    </TimeBankContext.Provider>
  );
}

export function useTimeBank(): TimeBankContextValue {
  const ctx = useContext(TimeBankContext);
  if (!ctx) throw new Error('useTimeBank must be used within TimeBankProvider');
  return ctx;
}
