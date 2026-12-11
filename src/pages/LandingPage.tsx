import { ArrowRight, CheckCircle2, Clock, RefreshCw, ShieldCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '@/components/layout/Brand';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-ink">
      {/* Top navigation */}
      <header className="border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Brand to="/" />
          <div className="flex items-center gap-2">
            <Link to="/about">
              <Button variant="ghost" size="sm">
                How It Works
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/register">
              <Button variant="primary" size="sm">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-line bg-canvas/60">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-2xl">
            <Badge tone="blue" dot>
              IDT Interactive Prototype · 1 Hour = 1 Time Credit
            </Badge>
            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Your time is valuable. Share it. Earn it. Use it.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              TIME BANK helps people exchange skills and services through a trusted community time-credit system. Members
              earn credits by helping others and spend those credits when they need help themselves—without money.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/login">
                <Button variant="primary" icon={<ArrowRight className="size-4" aria-hidden />}>
                  Launch Demo Prototype
                </Button>
              </Link>
              <Link to="/about">
                <Button variant="secondary">Explore How It Works</Button>
              </Link>
            </div>
          </div>

          {/* 3-step summary */}
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <Card className="p-5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <Clock className="size-4.5" aria-hidden />
              </span>
              <h2 className="mt-3 text-[15px] font-semibold">1. Offer a skill</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                List tutoring, programming help, design feedback, language practice, or everyday assistance with clear
                duration options.
              </p>
            </Card>
            <Card className="p-5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <CheckCircle2 className="size-4.5" aria-hidden />
              </span>
              <h2 className="mt-3 text-[15px] font-semibold">2. Earn time credits</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                When both members confirm a completed session, 1 verified hour earns 1.0 time credit in a traceable
                ledger.
              </p>
            </Card>
            <Card className="p-5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-accent-50 text-accent-600">
                <RefreshCw className="size-4.5" aria-hidden />
              </span>
              <h2 className="mt-3 text-[15px] font-semibold">3. Use credits anywhere</h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
                Spend earned credits with any member in the community—no direct one-to-one barter required.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Circular exchange + trust principles */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-600">Circular Exchange Model</p>
            <h2 className="mt-2 text-lg font-semibold">Why time credits beat direct barter</h2>
            <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">
              Direct barter fails when the person you help doesn&apos;t have the skill you need. Time credits unlock
              community-wide reciprocity:
            </p>
            <div className="mt-5 space-y-3 rounded-xl border border-line bg-canvas p-4 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink">Ananya tutors Rahul in Calculus (1 hr)</span>
                <Badge tone="green">+1.0 credit to Ananya</Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink">Meera polishes Ananya&apos;s slides (1 hr)</span>
                <Badge tone="blue">+1.0 credit to Meera</Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink">Dev helps Meera debug Python (1 hr)</span>
                <Badge tone="blue">+1.0 credit to Dev</Badge>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent-600">Built for Trust</p>
            <h2 className="mt-2 text-lg font-semibold">Transparent, non-monetary accountability</h2>
            <ul className="mt-4 space-y-3 text-[13px] text-ink-soft">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden />
                <span>
                  <strong className="text-ink">Two-sided completion:</strong> Credits transfer only after both provider
                  and receiver confirm the session.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Users className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden />
                <span>
                  <strong className="text-ink">Verified history:</strong> Reviews and completion counts are tied strictly
                  to completed exchanges.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="mt-0.5 size-4 shrink-0 text-accent-600" aria-hidden />
                <span>
                  <strong className="text-ink">Not currency:</strong> Time credits cannot be bought, sold, or cashed out—they
                  measure community contribution.
                </span>
              </li>
            </ul>
          </Card>
        </div>
      </section>

      <footer className="border-t border-line bg-canvas py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-ink-muted sm:px-6">
          <p>TIME BANK · Innovation &amp; Design Thinking (IDT) Prototype · Sample demo dataset</p>
          <div className="flex items-center gap-4">
            <Link to="/about" className="hover:text-ink">
              About &amp; Guidelines
            </Link>
            <Link to="/login" className="hover:text-ink">
              Demo Login
            </Link>
            <Link to="/register" className="hover:text-ink">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
