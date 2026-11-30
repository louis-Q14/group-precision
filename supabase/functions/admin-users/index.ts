// Edge Function Supabase : gestion des administrateurs du back-office.
//
// Réservée aux administrateurs (table public.admins). Actions (POST, JSON) :
//   { action: 'invite', email }   crée le compte si besoin, lui donne les droits admin et
//                                 renvoie un lien pour choisir son mot de passe ;
//   { action: 'reset', user_id }  renvoie un lien pour redéfinir le mot de passe ;
//   { action: 'remove', user_id } retire les droits et supprime le compte.
//
// Les liens sont renvoyés au back-office (aucun email n'est envoyé) : l'administrateur
// les transmet lui-même. Ils sont à usage unique et expirent (réglage GoTrue, 24 h par défaut).
//
// Variables d'environnement : SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (fournies par Supabase),
// BACKOFFICE_URL (défaut https://group-precision.com/back-office), ALLOWED_ORIGINS (défaut *).

import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const BACKOFFICE_URL = (Deno.env.get('BACKOFFICE_URL') || 'https://group-precision.com/back-office').replace(/\/$/, '');
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || '*').split(',').map((o) => o.trim()).filter(Boolean);

const EMAIL_RE = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') ?? '';
  const allowAll = ALLOWED_ORIGINS.includes('*');
  return {
    'Access-Control-Allow-Origin': allowAll ? '*' : (ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] ?? ''),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Lien « choisir un mot de passe » : invitation pour un nouveau compte, réinitialisation sinon
async function passwordLink(email: string, kind: 'invite' | 'recovery') {
  const redirectTo = `${BACKOFFICE_URL}/mot-de-passe`;
  const { data, error } = await admin.auth.admin.generateLink({ type: kind, email, options: { redirectTo } });
  if (error) return { error };
  return { link: data.properties?.action_link ?? '', userId: data.user?.id ?? '' };
}

Deno.serve(async (req) => {
  const headers = corsHeaders(req);
  const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply({ success: false, error: 'Méthode non autorisée' }, 405);
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return reply({ success: false, error: 'Fonction mal configurée' }, 500);

  // Appelant : session valide ET présent dans public.admins
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  const { data: caller } = await admin.auth.getUser(token);
  if (!caller?.user) return reply({ success: false, error: 'Session expirée, reconnectez-vous.' }, 401);
  const { data: callerRow } = await admin.from('admins').select('user_id').eq('user_id', caller.user.id).maybeSingle();
  if (!callerRow) return reply({ success: false, error: 'Accès réservé aux administrateurs.' }, 403);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ success: false, error: 'Requête invalide' }, 400);
  }

  try {
    switch (body.action) {
      case 'invite': {
        const email = String(body.email ?? '').trim().toLowerCase();
        if (!EMAIL_RE.test(email) || email.length > 320) return reply({ success: false, error: 'Adresse email invalide' }, 400);

        // Nouveau compte : invitation. Compte existant : lien de réinitialisation.
        let result = await passwordLink(email, 'invite');
        let existing = false;
        if ('error' in result) {
          result = await passwordLink(email, 'recovery');
          existing = true;
          if ('error' in result) {
            console.error('generateLink :', result.error);
            return reply({ success: false, error: 'Impossible de créer le lien pour cette adresse.' }, 400);
          }
        }
        const { error: insertError } = await admin.from('admins').upsert({ user_id: result.userId }, { onConflict: 'user_id' });
        if (insertError) throw insertError;
        return reply({ success: true, email, link: result.link, existing });
      }

      case 'reset': {
        const userId = String(body.user_id ?? '');
        if (!UUID_RE.test(userId)) return reply({ success: false, error: 'Compte invalide' }, 400);
        const { data: isAdminRow } = await admin.from('admins').select('user_id').eq('user_id', userId).maybeSingle();
        if (!isAdminRow) return reply({ success: false, error: 'Ce compte n’est pas administrateur.' }, 404);
        const { data: target, error } = await admin.auth.admin.getUserById(userId);
        if (error || !target.user?.email) return reply({ success: false, error: 'Compte introuvable' }, 404);
        const result = await passwordLink(target.user.email, 'recovery');
        if ('error' in result) throw result.error;
        return reply({ success: true, email: target.user.email, link: result.link });
      }

      case 'remove': {
        const userId = String(body.user_id ?? '');
        if (!UUID_RE.test(userId)) return reply({ success: false, error: 'Compte invalide' }, 400);
        if (userId === caller.user.id) {
          return reply({ success: false, error: 'Vous ne pouvez pas retirer votre propre accès.' }, 400);
        }
        const { count } = await admin.from('admins').select('user_id', { count: 'exact', head: true });
        if ((count ?? 0) <= 1) return reply({ success: false, error: 'Il doit rester au moins un administrateur.' }, 400);
        const { error: deleteRowError } = await admin.from('admins').delete().eq('user_id', userId);
        if (deleteRowError) throw deleteRowError;
        const { error: deleteUserError } = await admin.auth.admin.deleteUser(userId);
        if (deleteUserError) console.error('Suppression du compte :', deleteUserError);
        return reply({ success: true });
      }

      default:
        return reply({ success: false, error: 'Action inconnue' }, 400);
    }
  } catch (error) {
    console.error('admin-users :', error);
    return reply({ success: false, error: 'Une erreur est survenue. Veuillez réessayer.' }, 500);
  }
});
