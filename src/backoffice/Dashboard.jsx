import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowRight, Inbox, MessageSquareQuote, Newspaper, FolderKanban } from 'lucide-react';
import { requireSupabase } from '@/lib/supabase';
import { useAuth } from '@/lib/AuthContext';
import { EmptyState, PageHeader, Panel, Spinner } from './ui';
import { StatusBadge, SOURCE } from './Messages';

function useDashboard() {
  return useQuery({
    queryKey: ['bo', 'dashboard'],
    queryFn: async () => {
      const supabase = requireSupabase();
      const count = (query) => query.then(({ count: c, error }) => { if (error) throw error; return c ?? 0; });
      const since = subDays(new Date(), 30).toISOString();
      const [newMessages, monthMessages, pending, published, drafts, projects, latest] = await Promise.all([
        count(supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new')),
        count(supabase.from('leads').select('id', { count: 'exact', head: true }).gte('created_at', since)),
        count(supabase.from('testimonials').select('id', { count: 'exact', head: true }).eq('is_approved', false)),
        count(supabase.from('blog_posts').select('id', { count: 'exact', head: true }).eq('is_published', true)),
        count(supabase.from('blog_posts').select('id', { count: 'exact', head: true }).eq('is_published', false)),
        count(supabase.from('projects').select('id', { count: 'exact', head: true }).eq('is_published', true)),
        supabase.from('leads').select('id, full_name, company, email, message, source, status, created_at').order('created_at', { ascending: false }).limit(5)
          .then(({ data, error }) => { if (error) throw error; return data ?? []; }),
      ]);
      return { newMessages, monthMessages, pending, published, drafts, projects, latest };
    },
    refetchInterval: 60_000,
  });
}

function Stat({ to, icon: Icon, value, label, hint }) {
  return (
    <Link to={to} className="group rounded-2xl border border-white/10 bg-white/[0.02] p-5 hover:border-white/25">
      <div className="flex items-center justify-between text-white/50">
        <Icon className="h-5 w-5" aria-hidden="true" />
        <ArrowRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
      </div>
      <p className="mt-6 text-4xl font-semibold tracking-tight text-white tabular">{value}</p>
      <p className="mt-1 text-white/70">{label}</p>
      {hint && <p className="mt-1 text-sm text-white/40">{hint}</p>}
    </Link>
  );
}

const firstName = (email) => {
  const name = (email ?? '').split('@')[0].split(/[._-]/)[0];
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : '';
};

export default function Dashboard() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useDashboard();

  return (
    <div>
      <PageHeader title={`Bonjour${firstName(user?.email) ? ` ${firstName(user.email)}` : ''}`} description="Ce qui demande votre attention sur le site." />

      {isLoading && <Spinner />}
      {isError && <div className="mt-8"><EmptyState title="Chargement impossible" text="Vérifiez votre connexion puis rechargez la page." /></div>}

      {data && (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat to="/back-office/messages" icon={Inbox} value={data.newMessages} label="Nouveaux messages" hint={`${data.monthMessages} sur 30 jours`} />
            <Stat to="/back-office/temoignages" icon={MessageSquareQuote} value={data.pending} label="Témoignages à approuver" />
            <Stat to="/back-office/actualites" icon={Newspaper} value={data.published} label="Articles publiés" hint={data.drafts ? `${data.drafts} brouillon${data.drafts > 1 ? 's' : ''}` : null} />
            <Stat to="/back-office/realisations" icon={FolderKanban} value={data.projects} label="Réalisations en ligne" />
          </div>

          <Panel
            className="mt-8"
            title="Derniers messages"
            action={<Link to="/back-office/messages" className="text-sm text-white/60 hover:text-white">Tout voir</Link>}
          >
            {data.latest.length === 0 ? (
              <p className="px-5 py-10 text-center text-white/50">Aucun message pour l’instant.</p>
            ) : (
              <ul className="divide-y divide-white/10">
                {data.latest.map((lead) => (
                  <li key={lead.id}>
                    <Link to="/back-office/messages" className="flex items-center gap-4 px-5 py-3 hover:bg-white/[0.03]">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-white">{lead.full_name}{lead.company ? <span className="text-white/45"> · {lead.company}</span> : null}</span>
                        <span className="block truncate text-sm text-white/50">{lead.message || SOURCE[lead.source] || lead.email}</span>
                      </span>
                      <StatusBadge status={lead.status} />
                      <span className="hidden sm:block w-28 text-right text-xs text-white/40">
                        {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true, locale: fr })}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
