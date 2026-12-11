export type UserRole = 'member' | 'admin';
export type AccountStatus = 'active' | 'suspended';
export type ExchangeMode = 'online' | 'in_person' | 'either';

export const SKILL_CATEGORIES = [
  'Academic Support',
  'Programming & Technology',
  'Design & Creativity',
  'Language & Communication',
  'Career & Mentorship',
  'Everyday Assistance',
  'Arts & Hobbies',
  'Community Support',
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];

export type ListingStatus = 'active' | 'paused';

export type ExchangeStatus =
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'AWAITING_CONFIRMATION'
  | 'COMPLETED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'DISPUTED';

export type TransactionDirection = 'earned' | 'spent' | 'donated' | 'received' | 'adjustment';

export type TransactionType =
  | 'exchange_credit'
  | 'exchange_debit'
  | 'onboarding_bonus'
  | 'donation_out'
  | 'donation_in'
  | 'admin_adjustment';

export interface NotificationPreferences {
  exchangeRequests: boolean;
  statusUpdates: boolean;
  creditActivity: boolean;
  reviews: boolean;
}

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // Prototype local auth only
  avatarColor: string;
  bio: string;
  community: string;
  languages: string[];
  availability: string[];
  preferredMode: ExchangeMode;
  skillsOffered: string[];
  skillsWanted: string[];
  verifiedSkills: string[];
  role: UserRole;
  accountStatus: AccountStatus;
  onboardingCompleted: boolean;
  notificationPrefs: NotificationPreferences;
  createdAt: string;
}

export interface ServiceListing {
  id: string;
  providerId: string;
  title: string;
  category: SkillCategory;
  summary: string;
  description: string;
  tags: string[];
  durationOptions: number[]; // minutes, e.g., [30, 60, 90]
  mode: ExchangeMode;
  location?: string;
  availability: string[];
  requirements: string;
  status: ListingStatus;
  moderationReason?: string;
  createdAt: string;
}

export interface Exchange {
  id: string;
  listingId: string;
  listingTitle: string;
  providerId: string;
  receiverId: string;
  requestedMinutes: number;
  creditAmount: number;
  requestedAt: string;
  scheduledAt: string;
  mode: 'online' | 'in_person';
  message: string;
  status: ExchangeStatus;
  providerConfirmed: boolean;
  receiverConfirmed: boolean;
  completedAt?: string;
  cancellationReason?: string;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  exchangeId?: string;
  type: TransactionType;
  direction: TransactionDirection;
  amount: number; // Always positive; direction determines sign
  description: string;
  counterpartyId?: string;
  counterpartyName?: string;
  createdAt: string;
  status: 'completed' | 'reversed';
  idempotencyKey: string;
}

export interface Review {
  id: string;
  exchangeId: string;
  reviewerId: string;
  revieweeId: string;
  rating: number; // 1..5
  comment: string;
  tags: string[];
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type:
    | 'exchange_request'
    | 'exchange_accepted'
    | 'exchange_rejected'
    | 'exchange_cancelled'
    | 'exchange_scheduled'
    | 'exchange_in_progress'
    | 'confirmation_required'
    | 'exchange_completed'
    | 'credits_earned'
    | 'credits_spent'
    | 'review_received'
    | 'donation_received'
    | 'dispute_updated';
  title: string;
  message: string;
  relatedEntityType: 'exchange' | 'transaction' | 'review' | 'dispute';
  relatedEntityId: string;
  readAt?: string;
  createdAt: string;
}

export interface Donation {
  id: string;
  donorId: string;
  recipientId: string; // 'community_pool' or user ID
  recipientName: string;
  amount: number;
  message: string;
  createdAt: string;
}

export interface Dispute {
  id: string;
  exchangeId: string;
  reporterId: string;
  reason: string;
  description: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditEvent {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: 'user' | 'listing' | 'exchange' | 'transaction' | 'dispute' | 'donation';
  entityId: string;
  summary: string;
  createdAt: string;
}

export interface CommunityInitiative {
  id: string;
  title: string;
  description: string;
  category: SkillCategory;
  targetHours: number;
  contributedHours: number;
  poolCreditsReceived: number;
  coordinatorName: string;
}

export interface TimeBankState {
  currentUserId: string | null;
  users: User[];
  listings: ServiceListing[];
  exchanges: Exchange[];
  transactions: WalletTransaction[];
  reviews: Review[];
  notifications: Notification[];
  donations: Donation[];
  disputes: Dispute[];
  auditEvents: AuditEvent[];
  initiatives: CommunityInitiative[];
}
