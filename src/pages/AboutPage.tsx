import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { Brand } from '@/components/layout/Brand';
import { Card, PageHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { InfoNote } from '@/components/ui/Feedback';

export function AboutPage() {
  const { currentUser } = useTimeBank();

  const content = (
    <div className="space-y-5">
      <PageHeader
        title="About TIME BANK & IDT Project Guide"
        description="Design Thinking framing, time-credit fairness policy, trust indicators, and prototype scope."
        actions={
          <Link to={currentUser ? '/overview' : '/'}>
            <Button variant="secondary" size="sm" icon={<ArrowLeft className="size-4" aria-hidden />}>
              {currentUser ? 'Back to Overview' : 'Back to Home'}
            </Button>
          </Link>
        }
      />

      <InfoNote>
        <strong>Academic Transparency:</strong> This application is an Innovation &amp; Design Thinking (IDT) software
        prototype using deterministic sample data stored locally in your browser. Interview and test templates below are
        tools for real user research—not fabricated research results.
      </InfoNote>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold text-ink">1. Problem &amp; Design Framing</h2>
          <p className="text-[13px] leading-relaxed text-ink-soft">
            Many students, retirees, and community members have valuable skills they can share—tutoring, coding, design,
            language practice, or everyday assistance—yet cannot afford paid professional services when they need help
            themselves.
          </p>
          <div className="rounded-lg border border-line bg-canvas p-3.5 text-[13px]">
            <p className="font-semibold text-ink">Example Point-of-View (POV)</p>
            <p className="mt-1 text-ink-soft">
              “A student or community member who wants to learn a useful skill needs an affordable and trustworthy way to
              access guidance because traditional paid services may not fit their budget.”
            </p>
            <p className="mt-3 font-semibold text-ink">Example How-Might-We (HMW)</p>
            <p className="mt-1 text-ink-soft">
              “How might we help people access useful skills and services without requiring direct monetary payment?”
            </p>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold text-ink">2. Credit Fairness &amp; Trust Policy</h2>
          <p className="text-[13px] leading-relaxed text-ink-soft">
            <strong>Why 1 hour = 1 credit:</strong> TIME BANK does not claim that every skill has identical market
            price. Instead, it intentionally uses time as a common unit of civic contribution so every member&apos;s
            hour is respected equally.
          </p>
          <p className="text-[13px] leading-relaxed text-ink-soft">
            <strong>How Trust Indicators Work:</strong> Rather than an opaque algorithm, provider trust is shown via
            three transparent metrics: average star rating from completed exchanges, total completed sessions, and
            reliability percentage (<code>completed / (completed + disputed)</code>).
          </p>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold text-ink">3. Empathize: Interview Questionnaire Template</h2>
          <p className="text-xs text-ink-muted">Use these prompts when conducting real user interviews:</p>
          <ol className="list-decimal space-y-1.5 pl-5 text-[13px] text-ink-soft">
            <li>Have you ever needed help with a skill or task but could not afford professional assistance?</li>
            <li>What skills could you offer to help another person?</li>
            <li>Would you exchange an hour of your time for an hour of someone else&apos;s service?</li>
            <li>What would make you trust a person you meet through such a platform?</li>
            <li>What concerns would you have before accepting an exchange?</li>
            <li>Would you prefer online, in-person, or either?</li>
            <li>How should a platform handle disagreements?</li>
            <li>Would you donate earned credits to someone who needs help?</li>
          </ol>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-semibold text-ink">4. Prototype Scope &amp; Current Limitations</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-[13px] text-ink-soft">
            <li>
              <strong>Included:</strong> Member onboarding, rule-based marketplace discovery, listing CRUD, controlled
              exchange state machine, two-party completion, idempotent append-only wallet ledger, reviews, donations,
              notifications, reports, and admin oversight.
            </li>
            <li>
              <strong>Prototype-only:</strong> Authentication and persistence run locally in <code>localStorage</code>{' '}
              with a demo persona switcher for live presentation.
            </li>
            <li>
              <strong>Future opportunities:</strong> Server-backed authentication, real-time messaging, calendar
              integrations, and institutional verification.
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );

  if (currentUser) return content;

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />
          <Link to="/login">
            <Button variant="primary" size="sm">
              Launch Demo
            </Button>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{content}</main>
    </div>
  );
}
