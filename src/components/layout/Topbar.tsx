import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Check, ChevronsUpDown, Coins, LogOut, Menu } from 'lucide-react';
import clsx from 'clsx';
import { useTimeBank } from '@/context/TimeBankContext';
import { useToast } from '@/context/ToastContext';
import { calculateWalletSummary, formatCredits } from '@/domain/credits';
import { formatRelativeTime } from '@/utils/format';
import { MemberAvatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';

const DEMO_PERSONA_IDS = ['u-ananya', 'u-rahul', 'u-meera', 'u-rohan', 'u-admin'];

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { state, currentUser, loginAsDemoUser, logout, markNotificationRead, markAllNotificationsRead } = useTimeBank();
  const navigate = useNavigate();
  const toast = useToast();

  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const switcherRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) setSwitcherOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (!currentUser) return null;

  const wallet = calculateWalletSummary(currentUser.id, state.transactions);
  const myNotifs = state.notifications.filter((n) => n.userId === currentUser.id);
  const unreadCount = myNotifs.filter((n) => !n.readAt).length;
  const demoUsers = state.users.filter((u) => DEMO_PERSONA_IDS.includes(u.id));

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-white/90 px-3 backdrop-blur sm:px-5">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open menu"
        className="rounded-lg p-2 text-ink-soft hover:bg-gray-100 lg:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </button>

      {/* Demo Persona Switcher */}
      <div className="relative min-w-0" ref={switcherRef}>
        <button
          type="button"
          onClick={() => setSwitcherOpen((v) => !v)}
          aria-expanded={switcherOpen}
          className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-gray-100"
        >
          <span className="hidden sm:inline-flex">
            <Badge tone="blue">Demo Mode</Badge>
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold text-ink">{currentUser.name}</span>
            <span className="block truncate text-[11px] text-ink-muted">
              {currentUser.role === 'admin' ? 'Community Admin' : currentUser.community}
            </span>
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-ink-muted" aria-hidden />
        </button>

        {switcherOpen && (
          <div className="absolute left-0 z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white py-1 shadow-pop">
            <p className="px-3.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Switch Demo Account (Presentation)
            </p>
            <ul className="max-h-72 overflow-y-auto">
              {demoUsers.map((u) => (
                <li key={u.id}>
                  <button
                    type="button"
                    onClick={() => {
                      const res = loginAsDemoUser(u.id);
                      setSwitcherOpen(false);
                      if (res.ok) {
                        toast.info(`Switched demo view to ${u.name}`);
                      } else if (res.error) {
                        toast.error(res.error);
                      }
                    }}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-sm hover:bg-gray-50"
                  >
                    <MemberAvatar name={u.name} color={u.avatarColor} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-ink">{u.name}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {u.role === 'admin' ? 'Community Admin' : u.skillsOffered[0] ?? 'Member'}
                      </span>
                    </span>
                    {u.id === currentUser.id && <Check className="size-4 shrink-0 text-accent-600" aria-hidden />}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <Link
          to="/wallet"
          className="flex items-center gap-1.5 rounded-lg border border-line bg-canvas px-2.5 py-1.5 text-[13px] font-medium text-ink transition-colors hover:bg-gray-100"
          title="Available Time Credits"
        >
          <Coins className="size-3.5 text-accent-600" aria-hidden />
          <span className="tabular-nums">{formatCredits(wallet.available)}</span>
          <span className="hidden text-ink-muted sm:inline">credits</span>
        </Link>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
            className="relative rounded-lg p-2 text-ink-soft transition-colors hover:bg-gray-100 hover:text-ink"
          >
            <Bell className="size-4.5" aria-hidden />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex size-2 rounded-full bg-accent-600" aria-hidden />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-pop">
              <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                <p className="text-[13px] font-semibold text-ink">Notifications</p>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-xs font-medium text-accent-600 hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-line">
                {myNotifs.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-ink-muted">No notifications yet.</p>
                ) : (
                  myNotifs.slice(0, 10).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.relatedEntityType === 'exchange') navigate('/exchanges');
                        else if (n.relatedEntityType === 'transaction') navigate('/wallet');
                        else navigate('/overview');
                      }}
                      className={clsx(
                        'block w-full px-4 py-3 text-left transition-colors hover:bg-gray-50',
                        !n.readAt && 'bg-accent-50/40',
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13px] font-medium text-ink">{n.title}</p>
                        {!n.readAt && <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent-600" />}
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{n.message}</p>
                      <p className="mt-1 text-[11px] text-ink-muted">{formatRelativeTime(n.createdAt)}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <Link
          to="/settings"
          className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-gray-100"
          aria-label={`Profile settings: ${currentUser.name}`}
        >
          <MemberAvatar name={currentUser.name} color={currentUser.avatarColor} size="sm" />
        </Link>

        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login', { replace: true });
          }}
          className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-gray-100 hover:text-ink"
          aria-label="Sign out"
        >
          <LogOut className="size-4" aria-hidden />
          <span className="hidden md:block">Sign out</span>
        </button>
      </div>
    </header>
  );
}
