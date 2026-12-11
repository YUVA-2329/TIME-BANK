import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from '@/context/ToastContext';
import { TimeBankProvider, useTimeBank } from '@/context/TimeBankContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { OverviewPage } from '@/pages/OverviewPage';
import { MarketplacePage } from '@/pages/MarketplacePage';
import { ServiceDetailPage } from '@/pages/ServiceDetailPage';
import { MyServicesPage } from '@/pages/MyServicesPage';
import { MyExchangesPage } from '@/pages/MyExchangesPage';
import { TimeWalletPage } from '@/pages/TimeWalletPage';
import { CommunityPage } from '@/pages/CommunityPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { AdminPage } from '@/pages/AdminPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { AboutPage } from '@/pages/AboutPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

function AboutWrapper() {
  const { currentUser } = useTimeBank();
  if (currentUser?.onboardingCompleted) {
    return <AppLayout />;
  }
  return <AboutPage />;
}

export function App() {
  return (
    <ToastProvider>
      <TimeBankProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/onboarding" element={<OnboardingPage />} />

            <Route path="/about" element={<AboutWrapper />}>
              <Route index element={<AboutPage />} />
            </Route>

            <Route element={<AppLayout />}>
              <Route path="/overview" element={<OverviewPage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route path="/marketplace/:listingId" element={<ServiceDetailPage />} />
              <Route path="/services" element={<MyServicesPage />} />
              <Route path="/exchanges" element={<MyExchangesPage />} />
              <Route path="/wallet" element={<TimeWalletPage />} />
              <Route path="/community" element={<CommunityPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </TimeBankProvider>
    </ToastProvider>
  );
}

export default App;
