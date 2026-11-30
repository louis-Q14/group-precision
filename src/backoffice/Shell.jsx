import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import {
  LayoutDashboard, Inbox, Newspaper, MessageSquareQuote, Users, CircleHelp, FolderKanban,
  Layers, Briefcase, ShieldCheck, LogOut, Menu, Sun, Moon, ExternalLink,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from '@/lib/AuthContext';
import { useTheme } from '@/components/ThemeContext';
import { requireSupabase } from '@/lib/supabase';

export const NAV = [
  { to: '', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: 'messages', label: 'Messages', icon: Inbox, badge: 'messages' },
  { section: 'Contenus' },
  { to: 'actualites', label: 'Actualités', icon: Newspaper },
  { to: 'temoignages', label: 'Témoignages', icon: MessageSquareQuote, badge: 'testimonials' },
  { to: 'equipe', label: 'Équipe', icon: Users },
  { to: 'faq', label: 'FAQ', icon: CircleHelp },
  { section: 'Offre' },
  { to: 'realisations', label: 'Réalisations', icon: FolderKanban },
  { to: 'metiers', label: 'Métiers', icon: Briefcase },
  { to: 'prestations', label: 'Prestations', icon: Layers },
  { section: 'Réglages' },
  { to: 'administrateurs', label: 'Administrateurs', icon: ShieldCheck },
];

// Compteurs du menu : nouveaux messages, témoignages à approuver
function useCounters() {
  return useQuery({
    queryKey: ['bo', 'counters'],
    queryFn: async () => {
      const supabase = requireSupabase();
      const [messages, testimonials] = await Promise.all([
        supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        supabase.from('testimonials').select('id', { count: 'exact', head: true }).eq('is_approved', false),
      ]);
      return { messages: messages.count ?? 0, testimonials: testimonials.count ?? 0 };
    },
    refetchInterval: 60_000,
  });
}

function NavList({ onNavigate }) {
  const { data: counters } = useCounters();
  return (
    <nav aria-label="Back-office" className="flex flex-col gap-0.5">
      {NAV.map((item, i) => {
        if (item.section) {
          return <p key={`s-${i}`} className="mt-5 mb-1 px-3 text-xs font-medium uppercase tracking-wide text-white/35">{item.section}</p>;
        }
        const Icon = item.icon;
        const count = item.badge ? counters?.[item.badge] : 0;
        return (
          <NavLink
            key={item.to}
            to={`/back-office${item.to ? `/${item.to}` : ''}`}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-[0.95rem] transition-colors ${
                isActive ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/[0.05] hover:text-white'
              }`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">{item.label}</span>
            {count > 0 && (
              <span className="min-w-[1.5rem] rounded-full bg-white px-1.5 text-center text-xs font-semibold text-black tabular">
                {count}
                <span className="sr-only"> en attente</span>
              </span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link to="/back-office" className="flex items-center gap-2 px-3">
      <span className="text-lg font-semibold tracking-tight text-white">PRECISION</span>
      <span className="rounded-md border border-white/15 px-1.5 py-0.5 text-xs text-white/60">Back-office</span>
    </Link>
  );
}

function SidebarFooter() {
  const { user, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="space-y-1 border-t border-white/10 pt-4">
      <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/[0.05] hover:text-white">
        <ExternalLink className="h-4 w-4" aria-hidden="true" /> Voir le site
      </a>
      <button type="button" onClick={toggleTheme} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/[0.05] hover:text-white">
        {theme === 'dark' ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
        {theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
      </button>
      <button type="button" onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/60 hover:bg-white/[0.05] hover:text-white">
        <LogOut className="h-4 w-4" aria-hidden="true" /> Déconnexion
      </button>
      <p className="truncate px-3 pt-2 text-xs text-white/35" title={user?.email}>{user?.email}</p>
    </div>
  );
}

export default function Shell({ children }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-black text-white lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#bo-contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-black">
        Aller au contenu
      </a>

      {/* Menu latéral (grand écran) */}
      <aside className="hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-white/10 px-3 py-6">
        <Brand />
        <div className="mt-6 flex-1 overflow-y-auto"><NavList /></div>
        <SidebarFooter />
      </aside>

      {/* Barre du haut (mobile) */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-black/90 px-4 py-3 backdrop-blur">
        <Brand />
        <button type="button" onClick={() => setOpen(true)} aria-label="Ouvrir le menu" className="p-2 rounded-lg hover:bg-white/10">
          <Menu className="h-5 w-5" />
        </button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 bg-black text-white border-white/10 flex flex-col px-3 py-6">
          <SheetTitle className="sr-only">Menu du back-office</SheetTitle>
          <Brand />
          <div className="mt-6 flex-1 overflow-y-auto"><NavList onNavigate={() => setOpen(false)} /></div>
          <SidebarFooter />
        </SheetContent>
      </Sheet>

      <div id="bo-contenu" role="main" className="min-w-0 px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="mx-auto max-w-5xl">{children}</div>
      </div>
    </div>
  );
}
