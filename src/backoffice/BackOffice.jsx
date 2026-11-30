import { useEffect } from 'react';
import { Link, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ThemeProvider, useTheme } from '@/components/ThemeContext';
import { useAuth } from '@/lib/AuthContext';
import Shell from './Shell';
import Dashboard from './Dashboard';
import Messages from './Messages';
import Admins from './Admins';
import ResourcePage from './ResourcePage';
import { RESOURCES } from './resources';
import { AuthCard, ForbiddenScreen, LoginScreen, SetPasswordScreen } from './AuthScreens';
import { EmptyState, Spinner } from './ui';

/**
 * Back-office de group-precision.com, servi sur /back-office.
 * L'accès est contrôlé deux fois : ici (affichage) et surtout par la base (règles RLS
 * et fonction is_admin), qui refuse toute écriture d'un compte non administrateur.
 */

function ResourceRoute() {
  const { module } = useParams();
  const resource = RESOURCES[module];
  if (!resource) {
    return <EmptyState title="Page introuvable" action={<Link to="/back-office" className="underline underline-offset-4">Retour au tableau de bord</Link>} />;
  }
  return <ResourcePage key={module} resource={resource} />;
}

// Thème du site (sombre / clair), robots exclus, titre d'onglet
function usePageSetup() {
  const { theme } = useTheme();
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('theme-dark', theme === 'dark');
    root.classList.toggle('theme-light', theme === 'light');
    document.title = 'Back-office · PRECISION';
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement('meta');
      robots.setAttribute('name', 'robots');
      document.head.appendChild(robots);
    }
    robots.setAttribute('content', 'noindex, nofollow');
  }, [theme]);
  return theme;
}

function Gate() {
  const theme = usePageSetup();
  const { pathname } = useLocation();
  const { isConfigured, isLoading, isAuthenticated, isAdmin } = useAuth();

  let content;
  if (!isConfigured) {
    content = <AuthCard title="Back-office indisponible" text="La connexion à la base de données n’est pas configurée." />;
  } else if (isLoading) {
    content = <div className="min-h-screen bg-black"><Spinner /></div>;
  } else if (pathname.replace(/\/$/, '').endsWith('/mot-de-passe')) {
    // Lien d'invitation ou de réinitialisation : accessible avant d'avoir un mot de passe
    content = <SetPasswordScreen />;
  } else if (!isAuthenticated) {
    content = <LoginScreen />;
  } else if (!isAdmin) {
    content = <ForbiddenScreen />;
  } else {
    content = (
      <Shell>
        <Routes>
          <Route index element={<Dashboard />} />
          <Route path="messages" element={<Messages />} />
          <Route path="administrateurs" element={<Admins />} />
          <Route path=":module" element={<ResourceRoute />} />
          <Route path="*" element={<ResourceRoute />} />
        </Routes>
      </Shell>
    );
  }

  return (
    <>
      {content}
      <Toaster position="top-right" richColors theme={theme === 'dark' ? 'dark' : 'light'} />
    </>
  );
}

export default function BackOffice() {
  return (
    <ThemeProvider>
      <Gate />
    </ThemeProvider>
  );
}
