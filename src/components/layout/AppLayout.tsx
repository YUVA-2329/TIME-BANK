import { useCallback, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useTimeBank } from '@/context/TimeBankContext';
import { ErrorNote } from '@/components/ui/Feedback';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

export function AppLayout() {
  const { currentUser, storageError } = useTimeBank();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!currentUser.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return (
    <div className="min-h-screen bg-canvas">
      <Sidebar open={menuOpen} onNavigate={closeMenu} />
      <div className="lg:pl-60">
        <Topbar onMenu={() => setMenuOpen(true)} />
        <main key={currentUser.id} className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
          {storageError && (
            <div className="mb-4">
              <ErrorNote message={storageError} />
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
