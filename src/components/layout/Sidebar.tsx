import { NavLink } from 'react-router-dom';
import clsx from 'clsx';
import {
  ArrowLeftRight,
  Briefcase,
  ChartColumn,
  Compass,
  Info,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useTimeBank } from '@/context/TimeBankContext';
import { Brand } from './Brand';

const MEMBER_NAV = [
  { to: '/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/marketplace', label: 'Marketplace', icon: Compass },
  { to: '/exchanges', label: 'My Exchanges', icon: ArrowLeftRight },
  { to: '/services', label: 'My Services', icon: Briefcase },
  { to: '/wallet', label: 'Time Wallet', icon: Wallet },
  { to: '/community', label: 'Community', icon: Users },
  { to: '/reports', label: 'Reports', icon: ChartColumn },
  { to: '/settings', label: 'Settings', icon: Settings },
] as const;

export function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { currentUser, state } = useTimeBank();

  const pendingIncomingCount = currentUser
    ? state.exchanges.filter(
        (e) =>
          (e.providerId === currentUser.id && e.status === 'REQUESTED') ||
          (e.receiverId === currentUser.id && e.status === 'AWAITING_CONFIRMATION'),
      ).length
    : 0;

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-gray-900/20 lg:hidden" onClick={onNavigate} aria-hidden />}
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-30 flex w-60 flex-col border-r border-line bg-white transition-transform duration-200',
          'lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-14 items-center px-5">
          <Brand />
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Main">
          {MEMBER_NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onNavigate}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-accent-50 text-accent-700' : 'text-ink-soft hover:bg-gray-100 hover:text-ink',
                )
              }
            >
              <Icon className="size-[18px] shrink-0" aria-hidden />
              <span className="flex-1">{label}</span>
              {to === '/exchanges' && pendingIncomingCount > 0 && (
                <span className="rounded-full bg-accent-100 px-1.5 py-0.5 text-[11px] font-semibold text-accent-700 tabular-nums">
                  {pendingIncomingCount}
                </span>
              )}
            </NavLink>
          ))}

          {currentUser?.role === 'admin' && (
            <div className="pt-3">
              <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                Administration
              </p>
              <NavLink
                to="/admin"
                onClick={onNavigate}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-accent-50 text-accent-700' : 'text-ink-soft hover:bg-gray-100 hover:text-ink',
                  )
                }
              >
                <ShieldCheck className="size-[18px] shrink-0" aria-hidden />
                Admin Oversight
              </NavLink>
            </div>
          )}

          <div className="pt-3">
            <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Project & Help
            </p>
            <NavLink
              to="/about"
              onClick={onNavigate}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-accent-50 text-accent-700' : 'text-ink-soft hover:bg-gray-100 hover:text-ink',
                )
              }
            >
              <Info className="size-[18px] shrink-0" aria-hidden />
              About & IDT Guide
            </NavLink>
          </div>
        </nav>

        <div className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-muted">
          <p className="font-medium text-ink-soft">1 hr service = 1 time credit</p>
          <p>Prototype Demo Mode · Local State</p>
        </div>
      </aside>
    </>
  );
}
