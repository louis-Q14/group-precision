import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Loader2, MailCheck, QrCode } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/lib/AuthContext';
import { requireSupabase } from '@/lib/supabase';
import QrScanner from './QrScanner';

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

// Onglets « Email » / « QR code » de l'écran de connexion
function LoginTabs({ mode, onChange }) {
  const tab = (value, Icon, label) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === value}
      onClick={() => onChange(value)}
      className={`inline-flex flex-1 items-center justify-center gap-2 h-9 rounded-full text-sm transition-colors ${mode === value ? 'bg-white text-black font-medium' : 'text-white/60 hover:text-white'}`}
    >
      <Icon className="h-4 w-4" aria-hidden="true" /> {label}
    </button>
  );
  return (
    <div role="tablist" aria-label="Mode de connexion" className="mb-6 flex gap-1 rounded-full border border-white/10 p-1">
      {tab('password', KeyRound, 'Email')}
      {tab('qr', QrCode, 'QR code')}
    </div>
  );
}

function QrLogin() {
  const { signInWithQrCode } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const onCode = useCallback(async (code) => {
    setBusy(true);
    setError('');
    try {
      await signInWithQrCode(code);
    } catch (err) {
      console.error('Connexion par QR code échouée :', err);
      setError(err?.name === 'FunctionError' ? err.message : 'Connexion impossible. Réessayez.');
      setBusy(false);
    }
  }, [signInWithQrCode]);

  return (
    <div className="space-y-4">
      <QrScanner onCode={onCode} busy={busy} />
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      <p className="text-xs text-white/45">Présentez votre QR code personnel devant la caméra. Il se crée dans le back-office, page Administrateurs.</p>
    </div>
  );
}

export function LoginScreen() {
  const [mode, setMode] = useState('password'); // password | qr | forgot
  if (mode === 'forgot') {
    return (
      <AuthCard title="Mot de passe oublié" text="Recevez par email un lien pour choisir un nouveau mot de passe.">
        <ForgotPassword onBack={() => setMode('password')} />
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Connexion" text="Espace réservé à l’équipe PRECISION.">
      <LoginTabs mode={mode} onChange={setMode} />
      {mode === 'qr' ? <QrLogin /> : <PasswordLogin onForgot={() => setMode('forgot')} />}
    </AuthCard>
  );
}

/**
 * Demande de réinitialisation : Supabase envoie un lien à usage unique et limité dans le temps
 * vers /back-office/mot-de-passe. La réponse est identique que le compte existe ou non, pour ne
 * pas révéler quelles adresses ont un compte.
 */
function ForgotPassword({ onBack }) {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const { error: resetError } = await requireSupabase().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/back-office/mot-de-passe`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (err) {
      console.error('Réinitialisation :', err);
      setError(err?.status === 429
        ? 'Trop de demandes. Patientez quelques minutes avant de réessayer.'
        : 'L’envoi d’emails n’est pas disponible pour le moment. Demandez à un autre administrateur un lien de réinitialisation (page Administrateurs). Si vous avez déjà créé votre QR code personnel, vous pouvez aussi vous connecter avec.');
    } finally {
      setBusy(false);
    }
  };

  const back = (
    <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white">
      <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Retour à la connexion
    </button>
  );

  if (sent) {
    return (
      <div className="space-y-5">
        <p className="flex gap-3 text-sm text-white/70">
          <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-white" aria-hidden="true" />
          <span>Si un compte existe pour {email.trim()}, un email vient d’être envoyé. Le lien ne fonctionne qu’une fois et expire rapidement. Pensez à vérifier vos courriers indésirables.</span>
        </p>
        {back}
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="bo-forgot-email">Email</Label>
        <Input id="bo-forgot-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className="bg-white/[0.03]" />
      </div>
      {error && <p className="text-sm text-red-400" role="alert">{error}</p>}
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Envoyer le lien
      </button>
      {back}
    </form>
  );
}

function PasswordLogin({ onForgot }) {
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
      <button type="button" onClick={onForgot} className="block w-full text-center text-sm text-white/60 underline-offset-4 hover:text-white hover:underline">
        Mot de passe oublié ?
      </button>
    </form>
  );
}

// Erreur transmise par Supabase dans l'adresse (lien expiré ou déjà utilisé)
const linkError = () => {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  return params.get('error_description');
};

// Règles du mot de passe (à doubler côté serveur : GOTRUE_PASSWORD_MIN_LENGTH, voir README)
const MIN_PASSWORD = 12;
const COMMON = ['password', 'motdepasse', 'azerty', 'qwerty', '123456', 'precision', 'admin', 'welcome', 'bienvenue'];

export function passwordProblem(password, email = '') {
  if (password.length < MIN_PASSWORD) return `${MIN_PASSWORD} caractères minimum.`;
  if (password.length > 72) return '72 caractères maximum.';
  if (!/[a-zA-Z\u00C0-\u024F]/.test(password) || !/[^a-zA-Z\u00C0-\u024F]/.test(password)) {
    return 'Mélangez des lettres avec des chiffres ou des symboles.';
  }
  const lower = password.toLowerCase();
  const name = email.split('@')[0].toLowerCase();
  if (name.length >= 4 && lower.includes(name)) return 'Le mot de passe ne doit pas contenir votre adresse email.';
  // Refusé seulement s'il reste moins de 8 caractères une fois les mots courants retirés :
  // une longue phrase de passe qui contient « precision » reste acceptée.
  const rest = COMMON.reduce((text, word) => text.split(word).join(''), lower);
  if (rest.length < 8 || /^(.)\1+$/.test(password)) {
    return 'Mot de passe trop prévisible (mots comme « precision », « admin », « azerty »…) : ajoutez d’autres mots ou caractères.';
  }
  return '';
}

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
    const problem = passwordProblem(password, user?.email ?? '');
    if (problem) return setError(problem);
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
          <Input id="bo-new-password" type="password" autoComplete="new-password" required minLength={MIN_PASSWORD} maxLength={72} value={password} onChange={(e) => setPassword(e.target.value)} className="bg-white/[0.03]" />
          <p className="text-xs text-white/45">12 caractères minimum, avec des lettres et des chiffres ou symboles. Une phrase de passe est plus simple à retenir.</p>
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
