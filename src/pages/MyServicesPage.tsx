import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Edit3, Pause, Play, Plus, Trash2 } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import type { ListingInput } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import { SKILL_CATEGORIES } from '@/types/domain';
import type { ExchangeMode, ServiceListing, SkillCategory } from '@/types/domain';
import { formatDuration, minutesToCredits } from '@/domain/credits';
import { Card, PageHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ListingStatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { ConfirmDialog, EmptyState, ErrorNote } from '@/components/ui/Feedback';

const DURATION_CHOICES = [30, 60, 90, 120];

export function MyServicesPage() {
  const { state, currentUser, createListing, updateListing, toggleListingStatus, deleteListing } = useTimeBank();
  const toast = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceListing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceListing | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Academic Support');
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [durations, setDurations] = useState<number[]>([60]);
  const [mode, setMode] = useState<ExchangeMode>('online');
  const [location, setLocation] = useState('');
  const [availabilityText, setAvailabilityText] = useState('Weekday evenings, Saturday mornings');
  const [requirements, setRequirements] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (!currentUser) return null;

  const myListings = state.listings.filter((l) => l.providerId === currentUser.id);

  function openCreate() {
    setEditing(null);
    setTitle('');
    setCategory('Academic Support');
    setSummary('');
    setDescription('');
    setTagsText('');
    setDurations([30, 60]);
    setMode('online');
    setLocation('');
    setAvailabilityText('Weekday evenings, Saturday mornings');
    setRequirements('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(l: ServiceListing) {
    setEditing(l);
    setTitle(l.title);
    setCategory(l.category);
    setSummary(l.summary);
    setDescription(l.description);
    setTagsText(l.tags.join(', '));
    setDurations(l.durationOptions);
    setMode(l.mode);
    setLocation(l.location ?? '');
    setAvailabilityText(l.availability.join(', '));
    setRequirements(l.requirements);
    setFormError(null);
    setModalOpen(true);
  }

  function toggleDuration(mins: number) {
    setDurations((prev) => (prev.includes(mins) ? prev.filter((d) => d !== mins) : [...prev, mins]));
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 3) {
      setFormError('Please enter a descriptive service title.');
      return;
    }
    if (summary.trim().length < 10) {
      setFormError('Please enter a short summary (at least 10 characters).');
      return;
    }
    if (durations.length === 0) {
      setFormError('Select at least one duration option.');
      return;
    }

    const payload: ListingInput = {
      title,
      category,
      summary,
      description: description.trim() || summary.trim(),
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      durationOptions: durations,
      mode,
      location: mode === 'online' ? undefined : location,
      availability: availabilityText
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
      requirements,
      status: editing?.status ?? 'active',
    };

    const res = editing ? updateListing(editing.id, payload) : createListing(payload);
    if (!res.ok) {
      setFormError(res.error ?? 'Could not save listing.');
      return;
    }
    toast.success(editing ? 'Service listing updated.' : 'Service listing published to the Marketplace!');
    setModalOpen(false);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Services"
        description="Create and manage the skills you offer to the TIME BANK community."
        actions={
          <Button variant="primary" size="sm" icon={<Plus className="size-4" aria-hidden />} onClick={openCreate}>
            Create Listing
          </Button>
        }
      />

      {myListings.length === 0 ? (
        <Card>
          <EmptyState
            icon={Briefcase}
            title="You haven't listed any services yet"
            description="Offer a skill such as tutoring, coding help, design feedback, or everyday assistance to earn time credits."
            action={
              <Button variant="primary" size="sm" onClick={openCreate}>
                Create Your First Listing
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {myListings.map((l) => (
            <Card key={l.id} className="flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <Badge tone="blue">{l.category}</Badge>
                <ListingStatusBadge status={l.status} />
              </div>

              <Link to={`/marketplace/${l.id}`} className="mt-3 text-base font-semibold text-ink hover:text-accent-600">
                {l.title}
              </Link>
              <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-ink-soft">{l.summary}</p>

              <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-ink-muted">
                {l.durationOptions.map((m) => (
                  <span key={m} className="rounded bg-canvas px-2 py-0.5">
                    {formatDuration(m)} ({minutesToCredits(m)} cr)
                  </span>
                ))}
              </div>

              {l.moderationReason && (
                <p className="mt-2 text-xs text-amber-800">Moderation note: {l.moderationReason}</p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                <Button size="sm" icon={<Edit3 className="size-3.5" aria-hidden />} onClick={() => openEdit(l)}>
                  Edit
                </Button>
                <Button
                  size="sm"
                  icon={l.status === 'active' ? <Pause className="size-3.5" aria-hidden /> : <Play className="size-3.5" aria-hidden />}
                  onClick={() => {
                    const res = toggleListingStatus(l.id);
                    if (res.ok) toast.info(l.status === 'active' ? 'Listing paused.' : 'Listing reactivated.');
                  }}
                >
                  {l.status === 'active' ? 'Pause' : 'Activate'}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  icon={<Trash2 className="size-3.5" aria-hidden />}
                  onClick={() => setDeleteTarget(l)}
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Service Listing' : 'Create Service Listing'}
        description="1 hour of verified service earns 1.0 time credit."
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && <ErrorNote message={formError} />}
          <Input
            label="Service title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Mathematics Tutoring (Algebra & Calculus)"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Category" value={category} onChange={(e) => setCategory(e.target.value as SkillCategory)}>
              {SKILL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select label="Mode" value={mode} onChange={(e) => setMode(e.target.value as ExchangeMode)}>
              <option value="online">Online</option>
              <option value="in_person">In-person</option>
              <option value="either">Either Online or In-person</option>
            </Select>
          </div>
          {mode !== 'online' && (
            <Input
              label="General location"
              optional
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Campus Library Study Room / Local Café"
            />
          )}
          <Input
            label="Short summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="One-sentence overview shown on marketplace cards"
          />
          <Textarea
            label="Full description"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what you cover and how the session works"
          />
          <div>
            <p className="field-label">Duration options (1 hr = 1.0 credit)</p>
            <div className="flex flex-wrap gap-2">
              {DURATION_CHOICES.map((mins) => {
                const active = durations.includes(mins);
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => toggleDuration(mins)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-accent-500 bg-accent-50 text-accent-700'
                        : 'border-line bg-white text-ink-soft hover:bg-gray-50'
                    }`}
                  >
                    {formatDuration(mins)} ({minutesToCredits(mins)} cr)
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Availability"
              value={availabilityText}
              onChange={(e) => setAvailabilityText(e.target.value)}
              hint="Comma-separated time windows"
            />
            <Input
              label="Skills / tags"
              optional
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="Math, Calculus, Tutoring"
            />
          </div>
          <Input
            label="What the receiver should prepare"
            optional
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="e.g., Bring 2–3 practice problems"
          />
          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">
              {editing ? 'Save Changes' : 'Publish Listing'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete service listing?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? If it has exchange history, you should pause it instead.`}
        confirmLabel="Delete"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteListing(deleteTarget.id);
          if (res.ok) {
            toast.success('Listing deleted.');
          } else if (res.error) {
            toast.error(res.error);
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
