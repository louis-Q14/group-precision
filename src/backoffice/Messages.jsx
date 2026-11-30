import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Download, Loader2, Mail, Phone, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/api/db';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { inputClass } from './fields';
import { toCsv } from './formUtils';
import { dbErrorMessage } from './ResourcePage';
import { EmptyState, PageHeader, Spinner } from './ui';

export const STATUS = {
  new: 'Nouveau',
  contacted: 'Contacté',
  qualified: 'Qualifié',
  proposal: 'Proposition envoyée',
  won: 'Gagné',
  lost: 'Perdu',
};

const PRIORITY = { low: 'Basse', medium: 'Normale', high: 'Haute', urgent: 'Urgente' };

export const SOURCE = {
  contact_page: 'Formulaire de contact',
  newsletter: 'Newsletter',
  hero_form: 'Formulaire d’accueil',
  resource_download: 'Téléchargement',
  chat: 'Discussion',
};

const INTEREST = {
  consulting: 'Conseil et stratégie',
  development: 'Développement',
  marketing: 'Marketing digital',
  formation: 'Formation',
  autre: 'Autre',
};

const FILTERS = [
  { id: 'all', label: 'Tous', match: () => true },
  { id: 'new', label: 'Nouveaux', match: (l) => l.status === 'new' },
  { id: 'open', label: 'En cours', match: (l) => ['contacted', 'qualified', 'proposal'].includes(l.status) },
  { id: 'closed', label: 'Clos', match: (l) => ['won', 'lost'].includes(l.status) },
];

export function StatusBadge({ status }) {
  const tone = status === 'new'
    ? 'bg-white text-black'
    : status === 'won' ? 'bg-emerald-500/15 text-emerald-300'
      : status === 'lost' ? 'bg-white/5 text-white/40'
        : 'bg-white/10 text-white/80';
  return <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{STATUS[status] ?? status}</span>;
}

const when = (date) => (date ? format(new Date(date), 'd MMM yyyy, HH:mm', { locale: fr }) : '');

function Detail({ lead, onClose }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState(lead.status);
  const [priority, setPriority] = useState(lead.priority);
  const [notes, setNotes] = useState(lead.notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['bo', 'Lead'] });
    queryClient.invalidateQueries({ queryKey: ['bo', 'counters'] });
  };

  const save = useMutation({
    mutationFn: () => db.Lead.update(lead.id, { status, priority, notes: notes.trim() || null }),
    onSuccess: () => { refresh(); toast.success('Message mis à jour'); onClose(); },
    onError: (error) => toast.error(dbErrorMessage(error)),
  });
  const remove = useMutation({
    mutationFn: () => db.Lead.delete(lead.id),
    onSuccess: () => { refresh(); toast.success('Message supprimé'); onClose(); },
    onError: (error) => toast.error(dbErrorMessage(error)),
  });

  const info = [
    ['Entreprise', lead.company],
    ['Poste', lead.position],
    ['Besoin', INTEREST[lead.interest] ?? lead.interest],
    ['Budget', lead.budget_range],
    ['Origine', SOURCE[lead.source] ?? lead.source],
    ['Reçu le', when(lead.created_at)],
  ].filter(([, v]) => v);

  return (
    <>
      <Sheet open onOpenChange={(open) => { if (!open) onClose(); }}>
        <SheetContent side="right" className="w-full sm:max-w-xl overflow-y-auto bg-black text-white border-white/10 p-0">
          <SheetHeader className="px-6 pt-6 pb-4 border-b border-white/10 text-left">
            <SheetTitle className="text-white pr-8">{lead.full_name}</SheetTitle>
            <SheetDescription className="text-white/50">{SOURCE[lead.source] ?? 'Message'} · {when(lead.created_at)}</SheetDescription>
          </SheetHeader>

          <div className="space-y-8 px-6 py-6">
            <div className="flex flex-wrap gap-2">
              <a href={`mailto:${lead.email}`} className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-white/15 hover:bg-white/[0.06]">
                <Mail className="h-4 w-4" aria-hidden="true" /> {lead.email}
              </a>
              {lead.phone && (
                <a href={`tel:${lead.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-white/15 hover:bg-white/[0.06]">
                  <Phone className="h-4 w-4" aria-hidden="true" /> {lead.phone}
                </a>
              )}
            </div>

            {lead.message && (
              <div>
                <h3 className="text-sm text-white/50">Message</h3>
                <p className="mt-2 whitespace-pre-wrap rounded-xl border border-white/10 bg-white/[0.03] p-4 text-white/90">{lead.message}</p>
              </div>
            )}

            {info.length > 0 && (
              <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 text-sm">
                {info.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="text-white/50">{k}</dt>
                    <dd className="text-white/90">{v}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="lead-status">Statut</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger id="lead-status" className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(STATUS).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead-priority">Priorité</Label>
                <Select value={priority} onValueChange={setPriority}>
                  <SelectTrigger id="lead-priority" className={inputClass}><SelectValue /></SelectTrigger>
                  <SelectContent>{Object.entries(PRIORITY).map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lead-notes">Notes internes</Label>
              <Textarea id="lead-notes" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Suivi, prochaines étapes… (jamais visibles par le client)" className={inputClass} />
            </div>
          </div>

          <div className="sticky bottom-0 flex items-center gap-3 border-t border-white/10 bg-black px-6 py-4">
            <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white text-black font-medium hover:bg-white/85 disabled:opacity-60">
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Enregistrer
            </button>
            <button type="button" onClick={onClose} className="h-11 px-4 rounded-full text-white/70 hover:text-white">Fermer</button>
            <button type="button" onClick={() => setConfirmDelete(true)} className="ml-auto inline-flex items-center gap-2 h-11 px-4 rounded-full text-red-400 hover:bg-red-500/10">
              <Trash2 className="h-4 w-4" aria-hidden="true" /> Supprimer
            </button>
          </div>
        </SheetContent>
      </Sheet>
      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce message ?</AlertDialogTitle>
            <AlertDialogDescription>Le message de {lead.full_name} sera définitivement supprimé.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove.mutate()} className="bg-red-600 text-white hover:bg-red-700">Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

const CSV_COLUMNS = [
  { key: 'created_at', label: 'Date', format: (v) => when(v) },
  { key: 'full_name', label: 'Nom' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Téléphone' },
  { key: 'company', label: 'Entreprise' },
  { key: 'interest', label: 'Besoin', format: (v) => INTEREST[v] ?? v },
  { key: 'budget_range', label: 'Budget' },
  { key: 'message', label: 'Message' },
  { key: 'source', label: 'Origine', format: (v) => SOURCE[v] ?? v },
  { key: 'status', label: 'Statut', format: (v) => STATUS[v] ?? v },
  { key: 'notes', label: 'Notes' },
];

function exportCsv(rows) {
  const blob = new Blob([toCsv(rows, CSV_COLUMNS)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `messages-precision-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function Messages() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const { data: leads = [], isLoading, isError } = useQuery({
    queryKey: ['bo', 'Lead'],
    queryFn: () => db.Lead.list('-created_at'),
  });

  const visible = useMemo(() => {
    const match = FILTERS.find((f) => f.id === filter)?.match ?? (() => true);
    const q = search.trim().toLowerCase();
    return leads.filter((l) => match(l) && (!q || [l.full_name, l.email, l.company, l.message].some((v) => String(v ?? '').toLowerCase().includes(q))));
  }, [leads, filter, search]);

  return (
    <div>
      <PageHeader
        title="Messages"
        description="Demandes envoyées depuis le formulaire de contact et inscriptions à la newsletter."
        action={leads.length > 0 && (
          <button type="button" onClick={() => exportCsv(visible)} className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-white/15 hover:bg-white/[0.06]">
            <Download className="h-4 w-4" aria-hidden="true" /> Exporter ({visible.length})
          </button>
        )}
      />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1 rounded-full border border-white/10 p-1" role="group" aria-label="Filtrer par statut">
          {FILTERS.map((f) => {
            const count = leads.filter(f.match).length;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={`h-9 rounded-full px-4 text-sm ${filter === f.id ? 'bg-white text-black' : 'text-white/60 hover:text-white'}`}
              >
                {f.label} <span className="tabular opacity-60">{count}</span>
              </button>
            );
          })}
        </div>
        <div className="relative flex-1 min-w-[14rem] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
          <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Nom, email, entreprise…" aria-label="Rechercher un message" className={`${inputClass} pl-9`} />
        </div>
      </div>

      <div className="mt-6">
        {isLoading && <Spinner />}
        {isError && <EmptyState title="Chargement impossible" text="Vérifiez votre connexion puis rechargez la page." />}
        {!isLoading && !isError && leads.length === 0 && <EmptyState title="Aucun message pour l’instant" text="Les demandes du formulaire de contact arriveront ici." />}
        {!isLoading && leads.length > 0 && visible.length === 0 && <EmptyState title="Aucun message ne correspond" />}
        {visible.length > 0 && (
          <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
            {visible.map((lead) => (
              <li key={lead.id}>
                <button type="button" onClick={() => setSelected(lead)} className="flex w-full items-start gap-4 px-4 py-4 text-left hover:bg-white/[0.03]">
                  <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${lead.status === 'new' ? 'bg-white' : 'bg-transparent'}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={`truncate ${lead.status === 'new' ? 'font-semibold text-white' : 'text-white/85'}`}>{lead.full_name}</span>
                      <span className="truncate text-sm text-white/45">{lead.company || lead.email}</span>
                    </span>
                    <span className="mt-1 block truncate text-sm text-white/55">{lead.message || SOURCE[lead.source] || ''}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-2">
                    <StatusBadge status={lead.status} />
                    <span className="text-xs text-white/40">{formatDistanceToNow(new Date(lead.created_at), { addSuffix: true, locale: fr })}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {selected && <Detail key={selected.id} lead={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
