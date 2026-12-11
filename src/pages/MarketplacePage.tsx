import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Compass, Globe, MapPin, Search, ShieldCheck, X } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { computeProviderStats, formatDuration, minutesToCredits, recommendListings } from '@/domain/credits';
import { SKILL_CATEGORIES } from '@/types/domain';
import { Card, PageHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MemberAvatar } from '@/components/ui/Avatar';
import { Stars } from '@/components/ui/Stars';
import { EmptyState } from '@/components/ui/Feedback';

export function MarketplacePage() {
  const { state, currentUser } = useTimeBank();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('all');
  const [mode, setMode] = useState<string>('all');
  const [duration, setDuration] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'recommended' | 'rating' | 'newest'>('recommended');

  const activeListings = useMemo(() => {
    const base =
      sortBy === 'recommended' && currentUser
        ? recommendListings(currentUser, state.listings, state.exchanges, state.reviews)
        : state.listings.filter((l) => l.status === 'active');

    const q = query.trim().toLowerCase();

    const filtered = base.filter((l) => {
      if (l.status !== 'active') return false;
      const provider = state.users.find((u) => u.id === l.providerId);
      if (q) {
        const hay = `${l.title} ${l.summary} ${l.category} ${l.tags.join(' ')} ${provider?.name ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category !== 'all' && l.category !== category) return false;
      if (mode !== 'all' && l.mode !== mode && l.mode !== 'either') return false;
      if (duration !== 'all' && !l.durationOptions.includes(Number(duration))) return false;
      return true;
    });

    if (sortBy === 'rating') {
      return [...filtered].sort((a, b) => {
        const ra = computeProviderStats(a.providerId, state.exchanges, state.reviews).averageRating ?? 0;
        const rb = computeProviderStats(b.providerId, state.exchanges, state.reviews).averageRating ?? 0;
        return rb - ra;
      });
    }
    if (sortBy === 'newest') {
      return [...filtered].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return filtered;
  }, [category, currentUser, duration, mode, query, sortBy, state.exchanges, state.listings, state.reviews, state.users]);

  const hasFilters = query !== '' || category !== 'all' || mode !== 'all' || duration !== 'all';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Service Marketplace"
        description="Discover skills offered by community members. 1 hour of service = 1 time credit."
        actions={
          <Link to="/services">
            <Button variant="primary" size="sm">
              Offer a Service
            </Button>
          </Link>
        }
      />

      {/* Search & Filter Bar */}
      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, titles, or providers…"
              aria-label="Search marketplace"
              className="field-input pl-9"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="field-input"
            >
              <option value="all">All categories</option>
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select aria-label="Filter by mode" value={mode} onChange={(e) => setMode(e.target.value)} className="field-input">
              <option value="all">Any mode</option>
              <option value="online">Online</option>
              <option value="in_person">In-person</option>
            </select>
          </div>
          <div className="md:col-span-1">
            <select
              aria-label="Filter by duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="field-input"
            >
              <option value="all">Any min</option>
              <option value="30">30m</option>
              <option value="60">60m</option>
              <option value="90">90m</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              aria-label="Sort listings"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recommended' | 'rating' | 'newest')}
              className="field-input"
            >
              <option value="recommended">Recommended</option>
              <option value="rating">Highest rated</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        {/* Quick Category Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
          <button
            type="button"
            onClick={() => setCategory('all')}
            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
              category === 'all' ? 'bg-accent-600 text-white' : 'bg-canvas text-ink-soft hover:bg-gray-200/70'
            }`}
          >
            All
          </button>
          {SKILL_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(category === c ? 'all' : c)}
              className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                category === c ? 'bg-accent-600 text-white' : 'bg-canvas text-ink-soft hover:bg-gray-200/70'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {hasFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-xs text-ink-muted">
            <span>Showing {activeListings.length} matching service{activeListings.length === 1 ? '' : 's'}</span>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory('all');
                setMode('all');
                setDuration('all');
              }}
              className="inline-flex items-center gap-1 font-medium text-accent-600 hover:underline"
            >
              <X className="size-3.5" aria-hidden /> Clear filters
            </button>
          </div>
        )}
      </Card>

      {/* Listings Grid */}
      {activeListings.length === 0 ? (
        <Card>
          <EmptyState
            icon={Compass}
            title="No matching services found"
            description="Try clearing your search or filters to see all available community skills."
            action={
              hasFilters ? (
                <Button
                  size="sm"
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    setMode('all');
                    setDuration('all');
                  }}
                >
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {activeListings.map((listing) => {
            const provider = state.users.find((u) => u.id === listing.providerId);
            const stats = computeProviderStats(listing.providerId, state.exchanges, state.reviews);
            const isOwn = currentUser?.id === listing.providerId;
            const minDuration = Math.min(...listing.durationOptions);

            return (
              <Card key={listing.id} className="card-interactive flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <Badge tone="blue">{listing.category}</Badge>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted">
                    {listing.mode === 'online' ? (
                      <>
                        <Globe className="size-3.5" aria-hidden /> Online
                      </>
                    ) : listing.mode === 'in_person' ? (
                      <>
                        <MapPin className="size-3.5" aria-hidden /> In-person
                      </>
                    ) : (
                      <>
                        <Globe className="size-3.5" aria-hidden /> Online / In-person
                      </>
                    )}
                  </span>
                </div>

                <Link
                  to={`/marketplace/${listing.id}`}
                  className="mt-3 text-[15px] font-semibold leading-snug text-ink hover:text-accent-600"
                >
                  {listing.title}
                </Link>
                <p className="mt-1.5 line-clamp-2 flex-1 text-[13px] leading-relaxed text-ink-soft">
                  {listing.summary}
                </p>

                <div className="mt-4 flex items-center gap-2.5 border-t border-line pt-3.5">
                  <MemberAvatar name={provider?.name ?? 'Member'} color={provider?.avatarColor} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="truncate text-[13px] font-medium text-ink">{provider?.name ?? 'Member'}</p>
                      {(provider?.verifiedSkills.length ?? 0) > 0 && (
                        <ShieldCheck className="size-3.5 shrink-0 text-accent-600" aria-label="Verified skill" />
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-ink-muted">
                      <Stars rating={stats.averageRating} size={11} />
                      <span>({stats.reviewCount})</span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-muted">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" aria-hidden />
                    From {formatDuration(minDuration)} ({minutesToCredits(minDuration)} cr)
                  </span>
                  <Link to={`/marketplace/${listing.id}`}>
                    <Button size="sm" variant={isOwn ? 'secondary' : 'primary'}>
                      {isOwn ? 'View Listing' : 'Request'}
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
