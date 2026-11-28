import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ToastContainer } from './components/ToastContainer';
import { OfflineIndicator, SequentialPopups } from './components/PWAInstallPopup';
import { LandingView } from './components/user/LandingView';
import { AuthView } from './components/user/AuthView';
import { WelcomeBonusScreen } from './components/user/WelcomeBonusScreen';
import { DashboardView } from './components/user/DashboardView';
import { AdminLoginView } from './components/admin/AdminLoginView';
import { AdminDashboard } from './components/admin/AdminDashboard';

const AppRouter: React.FC = () => {
  const { route, currentUser, showWelcomeBonus, isAdminAuthenticated } = useApp();
  const [guestScreen, setGuestScreen] = useState<'landing' | 'register' | 'login'>('landing');
  const [installPopupOpen, setInstallPopupOpen] = useState(false);

  if (route === 'admin') {
    return isAdminAuthenticated ? <AdminDashboard /> : <AdminLoginView />;
  }

  return (
    <div className="min-h-screen w-full bg-[#090D0C] relative overflow-x-hidden">
      {currentUser ? (
        showWelcomeBonus ? (
          <WelcomeBonusScreen />
        ) : (
          <DashboardView onOpenInstall={() => setInstallPopupOpen(true)} />
        )
      ) : guestScreen === 'landing' ? (
        <LandingView
          onGetStarted={() => setGuestScreen('register')}
          onSignIn={() => setGuestScreen('login')}
          onOpenInstall={() => setInstallPopupOpen(true)}
        />
      ) : (
        <AuthView
          initialMode={guestScreen}
          onBack={() => setGuestScreen('landing')}
        />
      )}

      <SequentialPopups
        externalInstallOpen={installPopupOpen}
        onExternalInstallClose={() => setInstallPopupOpen(false)}
      />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <ToastContainer />
      <AppRouter />
    </AppProvider>
  );
}
