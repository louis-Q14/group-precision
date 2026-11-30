import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/AuthContext';
import { requireSupabase } from '@/lib/supabase';

/** Écrans plein page : connexion, choix du mot de passe, accès refusé. */

export function AuthCard({ title, text, children }) {
  return (
    <div className="min-h-screen grid place-items-center bg-black px-5 py-16 text-white">
      <div className="w-full max-w-sm">
        <p className="text-center text-lg font-semibold tracking-tight">PRECISION</p>
        <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-7">
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {text && <p className="mt-2 text-sm text-white/55">{text}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}

const primaryButton = 'inline-flex w-full items-center justify-center gap-2 h-11 rounded-full bg-white text-black font-medium hover:bg-white/85 disabled:opacity-60';

export function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      // Message volontairement générique : on ne révèle pas si le compte existe
      console.error('Connexion échouée :', err);
      setError('Email ou mot de passe incorrect.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Connexion" text="Espace réservé à l’équipe PRECISION.">
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="bo-email">Email</Label>
          <Input id="bo-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/[0.03]" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bo-password">Mot de passe</Label>
          <Input id="bo-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white/[0.03]" />
        </div>
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Se connecter
        </button>
        <p className="text-xs text-white/45">Mot de passe oublié ? Demandez à un autre administrateur un lien de réinitialisation (page Administrateurs).</p>
      </form>
    </AuthCard>
  );
}

// Erreur transmise par Supabase dans l'adresse (lien expiré ou déjà utilisé)
const linkError = () => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return params.get('error_description');
};

export function SetPasswordScreen() {
  const { session, user } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!session) {
    return (
      <AuthCard
        title="Lien invalide ou expiré"
        text={linkError() ? 'Ce lien a déjà été utilisé ou a expiré.' : 'Ouvrez le lien reçu d’un administrateur pour choisir votre mot de passe.'}
      >
        <p className="text-sm text-white/55">Demandez un nouveau lien à un administrateur du back-office.</p>
      </AuthCard>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (password.length < 10) return setError('10 caractères minimum.');
    if (password !== confirm) return setError('Les deux mots de passe ne correspondent pas.');
    setBusy(true);
    setError('');
    const { error: updateError } = await requireSupabase().auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      console.error(updateError);
      setError('Enregistrement impossible. Le lien a peut-être expiré : demandez-en un nouveau.');
      return;
    }
    toast.success('Mot de passe enregistré');
    navigate('/back-office', { replace: true });
  };

  return (
    <AuthCard title="Choisissez votre mot de passe" text={`Compte : ${user?.email ?? ''}`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="bo-new-password">Nouveau mot de passe</Label>
          <Input id="bo-new-password" type="password" autoComplete="new-password" required minLength={10} value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white/[0.03]" />
          <p className="text-xs text-white/45">10 caractères minimum. Une phrase de passe est plus simple à retenir.</p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="bo-confirm-password">Confirmation</Label>
          <Input id="bo-confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} className="bg-white/[0.03]" />
        </div>
        {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className={primaryButton}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Enregistrer et continuer
        </button>
      </form>
    </AuthCard>
  );
}

export function ForbiddenScreen() {
  const { user, signOut } = useAuth();
  return (
    <AuthCard title="Accès réservé" text={`Le compte ${user?.email ?? ''} n’a pas les droits d’administration.`}>
      <button type="button" onClick={signOut} className="inline-flex w-full items-center justify-center h-11 rounded-full border border-white/15 hover:bg-white/[0.06]">
        Se déconnecter
      </button>
    </AuthCard>
  );
}
