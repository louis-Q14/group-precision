import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/api/db';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { FieldInput, inputClass } from './fields';
import { initialValues, slugify, toPayload, validate } from './formUtils';
import { PageHeader, EmptyState } from './ui';

/** Message compréhensible pour une erreur renvoyée par la base. */
export function dbErrorMessage(error) {
  if (error?.code === '23505') return 'Cet identifiant est déjà utilisé par une autre fiche.';
  if (error?.code === '23514') return 'Une valeur n’est pas acceptée (vérifiez les adresses et identifiants).';
  if (error?.code === '42501' || error?.status === 401 || error?.status === 403) return 'Action refusée : votre session a peut-être expiré.';
  return 'Enregistrement impossible. Réessayez.';
}

const thumbnail = (value) => (Array.isArray(value) ? value[0] : value);

function sortRows(rows, resource) {
  if (resource.fixedRows && resource.idOrder) {
    return [...rows].sort((a, b) => resource.idOrder.indexOf(a.id) - resource.idOrder.indexOf(b.id));
  }
  if (resource.orderable) {
    const order = (r) => (typeof r.display_order === 'number' ? r.display_order : Infinity);
    return [...rows].sort((a, b) => order(a) - order(b));
  }
  return rows;
}

function DeleteDialog({ open, onOpenChange, onConfirm, label }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Supprimer définitivement ?</AlertDialogTitle>
          <AlertDialogDescription>« {label} » sera supprimé du site. Cette action est irréversible.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-red-600 text-white hover:bg-red-700">Supprimer</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Editor({ resource, row, nextOrder, onClose }) {
  const queryClient = useQueryClient();
  const isNew = !row;
  const hasEnglish = resource.fields.some((f) => f.bilingual);
  const [values, setValues] = useState(() => {
    const start = initialValues(resource.fields, row, resource.defaults);
    // Sélecteurs numériques (note…) : Radix attend du texte
    for (const f of resource.fields) if (f.numeric && start[f.name] !== null && start[f.name] !== '') start[f.name] = String(start[f.name]);
    return start;
  });
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setDirty(true);
    if (errors[name]) setErrors((e) => ({ ...e, [name]: undefined }));
  };

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['bo', resource.entity] });
    queryClient.invalidateQueries({ queryKey: ['public', resource.entity] });
  };

  const save = useMutation({
    mutationFn: async () => {
      const prepared = { ...values };
      if (resource.slugFrom && 'slug' in prepared && !String(prepared.slug ?? '').trim()) {
        prepared.slug = slugify(prepared[resource.slugFrom]);
      }
      const found = validate(prepared, resource.fields);
      if (Object.keys(found).length > 0) {
        setErrors(found);
        throw Object.assign(new Error('validation'), { validation: true });
      }
      const payload = toPayload(prepared, resource.fields);
      for (const f of resource.fields) if (f.numeric && payload[f.name] !== null) payload[f.name] = Number(payload[f.name]);
      if (isNew && resource.orderable) payload.display_order = nextOrder;
      return isNew ? db[resource.entity].create(payload) : db[resource.entity].update(row.id, payload);
    },
    onSuccess: () => {
      invalidate();
      toast.success(isNew ? 'Ajouté' : 'Modifications enregistrées');
      onClose();
    },
    onError: (error) => {
      if (error.validation) toast.error('Vérifiez les champs signalés.');
      else {
        console.error(error);
        toast.error(dbErrorMessage(error));
      }
    },
  });

  const remove = useMutation({
    mutationFn: () => db[resource.entity].delete(row.id),
    onSuccess: () => {
      invalidate();
      toast.success('Supprimé');
      onClose();
    },
    onError: (error) => toast.error(dbErrorMessage(error)),
  });

  const close = () => {
    if (dirty && !window.confirm('Fermer sans enregistrer vos modifications ?')) return;
    onClose();
  };

  const renderField = (field, english = false) => {
    const name = english ? `${field.name}_en` : field.name;
    const id = `field-${name}`;
    const error = english ? null : errors[field.name];
    return (
      <div key={name} className="space-y-2">
        <Label htmlFor={id} className="text-white/80">
          {field.label}{english ? ' (anglais)' : ''}{field.required && !english ? ' *' : ''}
        </Label>
        <FieldInput id={id} field={field} value={values[name]} onChange={(v) => set(name, v)} />
        {english && field.type !== 'lines' && values[field.name] && (
          <p className="text-xs text-white/40 line-clamp-2">Français : {Array.isArray(values[field.name]) ? values[field.name].join(' · ') : values[field.name]}</p>
        )}
        {field.help && !english && <p className="text-xs text-white/45">{field.help}</p>}
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      </div>
    );
  };

  const title = isNew ? `Ajouter ${resource.singular}` : (row.title || row.name || row.question || row.author_name || 'Modifier');

  return (
    <>
      <Sheet open onOpenChange={(open) => { if (!open) close(); }}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto p-0 bg-black text-white border-white/10">
          <form
            onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
            className="flex min-h-full flex-col"
          >
            <SheetHeader className="px-6 pt-6 pb-4 border-b border-white/10 text-left">
              <SheetTitle className="text-white pr-8 truncate">{title}</SheetTitle>
              <SheetDescription className="text-white/50">
                {hasEnglish ? 'Les champs anglais vides affichent le texte français sur le site anglais.' : resource.description}
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 px-6 py-6">
              {hasEnglish ? (
                <Tabs defaultValue="fr">
                  <TabsList className="mb-6">
                    <TabsTrigger value="fr">Français</TabsTrigger>
                    <TabsTrigger value="en">English</TabsTrigger>
                  </TabsList>
                  <TabsContent value="fr" className="space-y-6">
                    {resource.fields.map((f) => renderField(f))}
                  </TabsContent>
                  <TabsContent value="en" className="space-y-6">
                    {resource.fields.filter((f) => f.bilingual).map((f) => renderField(f, true))}
                  </TabsContent>
                </Tabs>
              ) : (
                <div className="space-y-6">{resource.fields.map((f) => renderField(f))}</div>
              )}
            </div>

            <div className="sticky bottom-0 flex items-center gap-3 border-t border-white/10 bg-black px-6 py-4">
              <button
                type="submit"
                disabled={save.isPending}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-white text-black font-medium hover:bg-white/85 disabled:opacity-60"
              >
                {save.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Enregistrer
              </button>
              <button type="button" onClick={close} className="h-11 px-4 rounded-full text-white/70 hover:text-white">Annuler</button>
              {!isNew && !resource.fixedRows && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="ml-auto inline-flex items-center gap-2 h-11 px-4 rounded-full text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" /> Supprimer
                </button>
              )}
            </div>
          </form>
        </SheetContent>
      </Sheet>
      <DeleteDialog open={confirmDelete} onOpenChange={setConfirmDelete} onConfirm={() => remove.mutate()} label={title} />
    </>
  );
}

function RowItem({ resource, row, onEdit, onToggle, onMove, canUp, canDown }) {
  const primary = resource.columns.find((c) => c.primary);
  const image = resource.columns.find((c) => c.image);
  const secondary = resource.columns.filter((c) => !c.primary && !c.image);
  const cellText = (col) => {
    const value = row[col.key];
    if (col.date) return value ? format(new Date(value), 'd MMM yyyy', { locale: fr }) : '';
    if (col.options) return col.options.find((o) => o.value === value)?.label ?? '';
    if (col.format) return col.format(value, row);
    return value ?? '';
  };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 hover:bg-white/[0.03]">
      {resource.orderable && (
        <div className="flex flex-col">
          <button type="button" aria-label="Monter" disabled={!canUp} onClick={() => onMove(row, -1)} className="p-1 rounded text-white/50 hover:text-white disabled:opacity-20"><ArrowUp className="h-4 w-4" /></button>
          <button type="button" aria-label="Descendre" disabled={!canDown} onClick={() => onMove(row, 1)} className="p-1 rounded text-white/50 hover:text-white disabled:opacity-20"><ArrowDown className="h-4 w-4" /></button>
        </div>
      )}
      {image && (
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]">
          {thumbnail(row[image.key]) && <img src={thumbnail(row[image.key])} alt="" className="h-full w-full object-cover" />}
        </div>
      )}
      <button type="button" onClick={() => onEdit(row)} className="min-w-0 flex-1 text-left">
        <span className="block truncate font-medium text-white">{row[primary.key] || '(sans titre)'}</span>
        <span className="block truncate text-sm text-white/50">
          {secondary.map(cellText).filter(Boolean).join(' · ')}
        </span>
      </button>
      {(resource.toggles ?? []).map((t) => (
        <label key={t.key} className="flex items-center gap-2 text-sm text-white/60">
          <Switch checked={Boolean(row[t.key])} onCheckedChange={(v) => onToggle(row, t.key, v)} aria-label={`${t.label} : ${row[primary.key]}`} />
          <span className="hidden sm:inline">{t.label}</span>
        </label>
      ))}
      <button type="button" onClick={() => onEdit(row)} aria-label={`Modifier ${row[primary.key] ?? ''}`} className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/10">
        <Pencil className="h-4 w-4" />
      </button>
    </li>
  );
}

export default function ResourcePage({ resource }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [onlyPending, setOnlyPending] = useState(false);
  const [editing, setEditing] = useState(null); // null | 'new' | ligne

  const { data: rows = [], isLoading, isError } = useQuery({
    queryKey: ['bo', resource.entity],
    queryFn: () => db[resource.entity].list(resource.orderable ? 'display_order' : resource.sort),
  });

  const sorted = useMemo(() => sortRows(rows, resource), [rows, resource]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorted.filter((row) => {
      if (onlyPending && resource.pendingFilter && row[resource.pendingFilter.key] !== resource.pendingFilter.value) return false;
      if (!q) return true;
      return resource.searchKeys.some((k) => String(row[k] ?? '').toLowerCase().includes(q));
    });
  }, [sorted, search, onlyPending, resource]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['bo', resource.entity] });
    queryClient.invalidateQueries({ queryKey: ['public', resource.entity] });
  };

  const toggle = useMutation({
    mutationFn: ({ row, key, value }) => db[resource.entity].update(row.id, { [key]: value }),
    onMutate: async ({ row, key, value }) => {
      await queryClient.cancelQueries({ queryKey: ['bo', resource.entity] });
      queryClient.setQueryData(['bo', resource.entity], (old = []) => old.map((r) => (r.id === row.id ? { ...r, [key]: value } : r)));
    },
    onError: (error) => toast.error(dbErrorMessage(error)),
    onSettled: refresh,
  });

  // Tri manuel : on échange la position avec le voisin (dans la même catégorie si regroupé)
  const move = useMutation({
    mutationFn: async ({ row, direction }) => {
      const scope = resource.groupBy ? sorted.filter((r) => r[resource.groupBy.key] === row[resource.groupBy.key]) : sorted;
      const index = scope.findIndex((r) => r.id === row.id);
      const target = index + direction;
      if (target < 0 || target >= scope.length) return;
      const reordered = [...scope];
      [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
      // Numérotation par pas de 10, en conservant la place du groupe dans la liste globale
      const base = Math.min(...scope.map((r) => (typeof r.display_order === 'number' ? r.display_order : 0)));
      const updates = reordered
        .map((r, i) => ({ id: r.id, display_order: base + i * 10 }))
        .filter((u, i) => reordered[i].display_order !== u.display_order);
      await Promise.all(updates.map((u) => db[resource.entity].update(u.id, { display_order: u.display_order })));
    },
    onError: (error) => toast.error(dbErrorMessage(error)),
    onSettled: refresh,
  });

  const nextOrder = (rows.reduce((max, r) => Math.max(max, r.display_order ?? 0), 0) || 0) + 10;

  const groups = resource.groupBy
    ? resource.groupBy.options.map((o) => ({ ...o, rows: visible.filter((r) => r[resource.groupBy.key] === o.value) }))
    : [{ value: 'all', label: null, rows: visible }];

  const pendingCount = resource.pendingFilter
    ? rows.filter((r) => r[resource.pendingFilter.key] === resource.pendingFilter.value).length
    : 0;

  return (
    <div>
      <PageHeader
        title={resource.title}
        description={resource.description}
        action={!resource.fixedRows && (
          <button
            type="button"
            onClick={() => setEditing('new')}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-black font-medium hover:bg-white/85"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Ajouter
          </button>
        )}
      />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[14rem] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher…"
            aria-label={`Rechercher dans ${resource.title}`}
            className={`${inputClass} pl-9`}
          />
        </div>
        {resource.pendingFilter && (
          <label className="flex items-center gap-2 text-sm text-white/70">
            <Switch checked={onlyPending} onCheckedChange={setOnlyPending} />
            {resource.pendingFilter.label} ({pendingCount})
          </label>
        )}
      </div>

      <div className="mt-6 space-y-8">
        {isLoading && <div className="py-16 grid place-items-center"><Loader2 className="h-6 w-6 animate-spin text-white/50" aria-label="Chargement" /></div>}
        {isError && <EmptyState title="Chargement impossible" text="Vérifiez votre connexion puis rechargez la page." />}
        {!isLoading && !isError && rows.length === 0 && (
          <EmptyState
            title={resource.fixedRows ? 'Aucune donnée' : 'Rien pour l’instant'}
            text={resource.fixedRows ? 'Les métiers n’ont pas encore été importés dans la base.' : `Ajoutez ${resource.singular} avec le bouton « Ajouter ».`}
          />
        )}
        {!isLoading && rows.length > 0 && visible.length === 0 && <EmptyState title="Aucun résultat" text="Modifiez la recherche ou le filtre." />}

        {groups.map((group) => group.rows.length > 0 && (
          <section key={group.value}>
            {group.label && <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-white/45">{group.label}</h2>}
            <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
              {group.rows.map((row, i) => (
                <RowItem
                  key={row.id}
                  resource={resource}
                  row={row}
                  onEdit={setEditing}
                  onToggle={(r, key, value) => toggle.mutate({ row: r, key, value })}
                  onMove={(r, direction) => move.mutate({ row: r, direction })}
                  canUp={!search && !onlyPending && i > 0 && !move.isPending}
                  canDown={!search && !onlyPending && i < group.rows.length - 1 && !move.isPending}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      {editing && (
        <Editor
          key={editing === 'new' ? 'new' : editing.id}
          resource={resource}
          row={editing === 'new' ? null : editing}
          nextOrder={nextOrder}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
