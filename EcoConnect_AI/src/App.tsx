import { useEffect, useState } from 'react';
import type { AppView } from './types';
import { AccessibilityProvider } from './components/AccessibilityContext';
import { AuthProvider, useAuth } from './components/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { ThemeProvider } from './components/ThemeContext';
import { WorkspaceShell } from './components/WorkspaceShell';

function AppRouter() {
  const { user, authReady, signInWithGoogle } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [pendingView, setPendingView] = useState<AppView | null>(null);

  useEffect(() => {
    if (user && pendingView) {
      setActiveView(pendingView);
      setPendingView(null);
    } else if (!user && authReady && activeView !== 'landing') {
      setActiveView('landing');
    }
  }, [user, authReady, pendingView, activeView]);

  const handleGetStarted = async (target: AppView = 'dashboard') => {
    if (user) {
      setActiveView(target);
      return;
    }
    setPendingView(target);
    const result = await signInWithGoogle();
    if (result) {
      setActiveView(target);
      setPendingView(null);
    } else {
      setPendingView(null);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F8F6] flex items-center justify-center">
        <p className="text-sm font-medium text-[#4A5D52]">Loading EcoConnect AI...</p>
      </div>
    );
  }

  if (activeView === 'landing' || !user) {
    return <LandingPage onGetStarted={(target) => void handleGetStarted(target)} />;
  }

  return <WorkspaceShell activeView={activeView} onNavigate={setActiveView} />;
}

export default function App() {
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  return (
    <ErrorBoundary>
      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <ThemeProvider>
        <AccessibilityProvider>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </AccessibilityProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
