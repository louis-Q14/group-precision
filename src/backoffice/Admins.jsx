import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { format, formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Check, Copy, Download, KeyRound, Loader2, QrCode, RefreshCw, ShieldOff, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { requireSupabase } from '@/lib/supabase';
import { invokeFunction } from '@/api/functions';
import { useAuth } from '@/lib/AuthContext';
import { inputClass } from './fields';
import { EmptyState, PageHeader, Panel, Spinner } from './ui';

function LinkDialog({ result, onClose }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(result.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Copie impossible : sélectionnez le lien manuellement.');
    }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="bg-black text-white border-white/10">
        <DialogHeader>
          <DialogTitle>{result.title}</DialogTitle>
          <DialogDescription className="text-white/55">
            Envoyez ce lien à {result.email} (email, WhatsApp…). Il permet de choisir un mot de passe,
            ne fonctionne qu’une fois et expire sous 24 heures.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Input readOnly value={result.link} onFocus={(e) => e.target.select()} aria-label="Lien" className={`${inputClass} font-mono text-xs`} />
          <button type="button" onClick={copy} className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-black font-medium hover:bg-white/85">
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copied ? 'Copié' : 'Copier le lien'}
          </button>
          <p className="text-xs text-white/45">Ne partagez ce lien qu’avec la personne concernée : il donne accès au back-office.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// QR code de connexion de l'administrateur connecté. Le serveur ne garde que l'empreinte du
// secret : le QR code n'est donc affiché qu'au moment de sa création.
function MyQrCode() {
  const queryClient = useQueryClient();
  const [issued, setIssued] = useState(null); // { code, email, image }
  const [confirm, setConfirm] = useState(null); // 'issue' | 'revoke'

  const { data: status, isLoading } = useQuery({
    queryKey: ['bo', 'my-qr'],
    queryFn: () => invokeFunction('qr-login', { action: 'status' }),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['bo', 'my-qr'] });

  const issue = useMutation({
    mutationFn: async () => {
      const data = await invokeFunction('qr-login', { action: 'issue' });
      const image = await QRCode.toDataURL(data.code, { errorCorrectionLevel: 'M', margin: 2, width: 640, color: { dark: '#000000', light: '#ffffff' } });
      return { ...data, image };
    },
    onSuccess: (data) => { setIssued(data); refresh(); toast.success('QR code créé'); },
    onError: (error) => toast.error(error.message),
  });

  const revoke = useMutation({
    mutationFn: () => invokeFunction('qr-login', { action: 'revoke' }),
    onSuccess: () => { setIssued(null); refresh(); toast.success('QR code révoqué'); },
    onError: (error) => toast.error(error.message),
  });

  // Le QR code ne reste pas affiché si l'on quitte la page
  useEffect(() => () => setIssued(null), []);

  const download = () => {
    const a = document.createElement('a');
    a.href = issued.image;
    a.download = `qr-connexion-precision-${issued.email.split('@')[0]}.png`;
    a.click();
  };

  const run = (action) => (action === 'issue' ? issue.mutate() : revoke.mutate());
  const busy = issue.isPending || revoke.isPending;
  const button = 'inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full text-sm disabled:opacity-60';

  return (
    <Panel className="mt-8" title="Mon QR code de connexion">
      <div className="p-5 space-y-5">
        <p className="text-sm text-white/55">
          Connectez-vous en présentant ce QR code à la caméra (onglet « QR code » de l’écran de connexion).
          Il contient votre identifiant, chiffré : seul le site peut le lire. Gardez-le comme une clé :
          toute personne qui le possède peut ouvrir votre session.
        </p>

        {isLoading ? <Spinner /> : (
          <p className="text-sm text-white">
            {status?.exists
              ? <>QR code actif, créé le {format(new Date(status.created_at), 'd MMM yyyy à HH:mm', { locale: fr })}
                  {' · '}{status.last_used_at ? `dernière utilisation ${formatDistanceToNow(new Date(status.last_used_at), { addSuffix: true, locale: fr })}` : 'jamais utilisé'}</>
              : 'Aucun QR code actif.'}
          </p>
        )}

        {issued && (
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:flex-row sm:items-start">
            <img src={issued.image} alt="QR code de connexion" className="h-56 w-56 rounded-xl bg-white" />
            <div className="space-y-3 text-sm">
              <p className="text-white">QR code de {issued.email}</p>
              <p className="text-white/55">Téléchargez-le maintenant : pour des raisons de sécurité, il ne pourra plus être réaffiché. Si vous le perdez, créez-en un nouveau.</p>
              <button type="button" onClick={download} className={`${button} bg-white text-black font-medium hover:bg-white/85`}>
                <Download className="h-4 w-4" aria-hidden="true" /> Télécharger (PNG)
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy || isLoading}
            onClick={() => (status?.exists ? setConfirm('issue') : issue.mutate())}
            className={`${button} bg-white text-black font-medium hover:bg-white/85`}
          >
            {issue.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : status?.exists ? <RefreshCw className="h-4 w-4" aria-hidden="true" /> : <QrCode className="h-4 w-4" aria-hidden="true" />}
            {status?.exists ? 'Créer un nouveau QR code' : 'Créer mon QR code'}
          </button>
          {status?.exists && (
            <button type="button" disabled={busy} onClick={() => setConfirm('revoke')} className={`${button} border border-white/15 text-red-400 hover:bg-red-500/10`}>
              <ShieldOff className="h-4 w-4" aria-hidden="true" /> Révoquer
            </button>
          )}
        </div>
      </div>

      <AlertDialog open={Boolean(confirm)} onOpenChange={(open) => { if (!open) setConfirm(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === 'revoke' ? 'Révoquer votre QR code ?' : 'Remplacer votre QR code ?'}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === 'revoke'
                ? 'Le QR code actuel ne permettra plus de se connecter. Vous pourrez en créer un autre.'
                : 'Le QR code actuel cessera de fonctionner immédiatement et sera remplacé par un nouveau.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => { run(confirm); setConfirm(null); }} className="bg-red-600 text-white hover:bg-red-700">
              {confirm === 'revoke' ? 'Révoquer' : 'Remplacer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}

export default function Admins() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [linkResult, setLinkResult] = useState(null);
  const [toRemove, setToRemove] = useState(null);

  const { data: admins = [], isLoading, isError } = useQuery({
    queryKey: ['bo', 'admins'],
    queryFn: async () => {
      const { data, error } = await requireSupabase().rpc('admin_list');
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['bo', 'admins'] });

  const invite = useMutation({
    mutationFn: () => invokeFunction('admin-users', { action: 'invite', email: email.trim() }),
    onSuccess: (data) => {
      refresh();
      setEmail('');
      setLinkResult({
        email: data.email,
        link: data.link,
        title: data.existing ? 'Accès ajouté à un compte existant' : 'Administrateur invité',
      });
    },
    onError: (error) => toast.error(error.message),
  });

  const reset = useMutation({
    mutationFn: (admin) => invokeFunction('admin-users', { action: 'reset', user_id: admin.user_id }),
    onSuccess: (data) => setLinkResult({ email: data.email, link: data.link, title: 'Lien de réinitialisation' }),
    onError: (error) => toast.error(error.message),
  });

  const remove = useMutation({
    mutationFn: (admin) => invokeFunction('admin-users', { action: 'remove', user_id: admin.user_id }),
    onSuccess: () => { refresh(); toast.success('Accès retiré'); },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div>
      <PageHeader title="Administrateurs" description="Personnes autorisées à modifier le site. Chaque administrateur a accès à tout le back-office." />

      <MyQrCode />

      <Panel className="mt-8" title="Inviter un administrateur">
        <form
          onSubmit={(e) => { e.preventDefault(); if (email.trim()) invite.mutate(); }}
          className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-2">
            <Label htmlFor="invite-email">Adresse email</Label>
            <Input id="invite-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom.nom@group-precision.com" className={inputClass} />
          </div>
          <button type="submit" disabled={invite.isPending} className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-full bg-white text-black font-medium hover:bg-white/85 disabled:opacity-60">
            {invite.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
            Inviter
          </button>
        </form>
        <p className="border-t border-white/10 px-5 py-3 text-sm text-white/45">
          Un lien personnel est créé : vous le transmettez vous-même à la personne invitée.
        </p>
      </Panel>

      <div className="mt-8">
        {isLoading && <Spinner />}
        {isError && <EmptyState title="Chargement impossible" text="Vérifiez votre connexion puis rechargez la page." />}
        {admins.length > 0 && (
          <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.02]">
            {admins.map((admin) => {
              const isMe = admin.user_id === user?.id;
              return (
                <li key={admin.user_id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-white">
                      {admin.email}{isMe && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/70">vous</span>}
                    </span>
                    <span className="block text-sm text-white/45">
                      {admin.last_sign_in_at
                        ? `Dernière connexion ${formatDistanceToNow(new Date(admin.last_sign_in_at), { addSuffix: true, locale: fr })}`
                        : 'Jamais connecté'}
                      {' · '}ajouté le {format(new Date(admin.created_at), 'd MMM yyyy', { locale: fr })}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => reset.mutate(admin)}
                    disabled={reset.isPending}
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-full border border-white/15 text-sm hover:bg-white/[0.06] disabled:opacity-50"
                  >
                    <KeyRound className="h-4 w-4" aria-hidden="true" /> Lien de mot de passe
                  </button>
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => setToRemove(admin)}
                      aria-label={`Retirer l’accès de ${admin.email}`}
                      className="p-2 rounded-lg text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {linkResult && <LinkDialog result={linkResult} onClose={() => setLinkResult(null)} />}

      <AlertDialog open={Boolean(toRemove)} onOpenChange={(open) => { if (!open) setToRemove(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Retirer cet administrateur ?</AlertDialogTitle>
            <AlertDialogDescription>
              {toRemove?.email} ne pourra plus se connecter au back-office et son compte sera supprimé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={() => { remove.mutate(toRemove); setToRemove(null); }} className="bg-red-600 text-white hover:bg-red-700">
              Retirer l’accès
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
