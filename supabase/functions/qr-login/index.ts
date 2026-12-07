// Edge Function Supabase : connexion au back-office par QR code.
//
// Le QR code contient « PGQR1. » suivi de l'identifiant et de l'email du compte et d'un secret
// aléatoire, chiffrés en AES-256-GCM avec QR_LOGIN_SECRET. Sans cette clé (connue du seul
// serveur), son contenu est illisible : un lecteur de QR code ordinaire n'affiche qu'une
// suite de caractères. La base (table admin_qr_codes) ne garde que l'empreinte du secret.
//
// Actions (POST, JSON) :
//   { action: 'login', code }   public : vérifie le QR code et renvoie un jeton de connexion
//                               à usage unique (token_hash), échangé ensuite par le site
//                               contre une session (auth.verifyOtp) ;
//   { action: 'status' }        administrateur connecté : son QR code existe-t-il ?
//   { action: 'issue' }         administrateur connecté : crée son QR code (l'ancien ne
//                               fonctionne plus) et le renvoie ;
//   { action: 'revoke' }        administrateur connecté : supprime son QR code.
//
// Variables d'environnement : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (fournies par Supabase),
// QR_LOGIN_SECRET (32 caractères aléatoires minimum ; à défaut, la clé est dérivée de JWT_SECRET,
// le secret maître du serveur, toujours présent ; changer l'un ou l'autre invalide tous les
// QR codes), ALLOWED_ORIGINS (défaut *).

import { createClient } from 'npm:@supabase/supabase-js@2.49.4';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const QR_LOGIN_SECRET = Deno.env.get('QR_LOGIN_SECRET') || Deno.env.get('JWT_SECRET') || '';
const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') || '*').split(',').map((o) => o.trim()).filter(Boolean);

const PREFIX = 'PGQR1.';
const MAX_CODE_LENGTH = 1000;
const BAD_CODE = 'QR code non reconnu ou révoqué.';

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

// ---------- Encodage et chiffrement ----------

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  const binary = atob(base64);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function sha256Hex(text: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
  return Array.from(digest, (b) => b.toString(16).padStart(2, '0')).join('');
}

// Comparaison en temps constant (évite de révéler, par la durée, combien de caractères concordent)
function sameText(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

let keyPromise: Promise<CryptoKey> | null = null;
function aesKey(): Promise<CryptoKey> {
  keyPromise ??= crypto.subtle
    .digest('SHA-256', encoder.encode(`precision-qr-login:${QR_LOGIN_SECRET}`))
    .then((raw) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']));
  return keyPromise;
}

type QrPayload = { v: 1; uid: string; email: string; s: string; iat: number };

async function sealCode(payload: QrPayload): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const sealed = new Uint8Array(await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encoder.encode(PREFIX) },
    await aesKey(),
    encoder.encode(JSON.stringify(payload)),
  ));
  const out = new Uint8Array(iv.length + sealed.length);
  out.set(iv);
  out.set(sealed, iv.length);
  return PREFIX + toBase64Url(out);
}

// null si le code n'a pas été produit par ce serveur (ou a été modifié)
async function openCode(code: string): Promise<QrPayload | null> {
  if (!code.startsWith(PREFIX) || code.length > MAX_CODE_LENGTH) return null;
  try {
    const bytes = fromBase64Url(code.slice(PREFIX.length));
    if (bytes.length < 12 + 16) return null;
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: encoder.encode(PREFIX) },
      await aesKey(),
      bytes.slice(12),
    );
    const payload = JSON.parse(decoder.decode(plain));
    if (payload?.v !== 1 || typeof payload.uid !== 'string' || typeof payload.s !== 'string' || typeof payload.email !== 'string') return null;
    return payload as QrPayload;
  } catch {
    return null;
  }
}

// ---------- Requêtes ----------

Deno.serve(async (req) => {
  const headers = corsHeaders(req);
  const reply = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply({ success: false, error: 'Méthode non autorisée' }, 405);
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY || QR_LOGIN_SECRET.length < 32) {
    console.error('qr-login : SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ou QR_LOGIN_SECRET / JWT_SECRET (32 caractères min.) manquant');
    return reply({ success: false, error: 'Connexion par QR code indisponible.' }, 500);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return reply({ success: false, error: 'Requête invalide' }, 400);
  }

  try {
    // ----- Connexion (public) -----
    if (body.action === 'login') {
      const payload = await openCode(String(body.code ?? '').trim());
      if (!payload) return reply({ success: false, error: BAD_CODE }, 400);

      const { data: row } = await admin
        .from('admin_qr_codes').select('secret_hash').eq('user_id', payload.uid).maybeSingle();
      if (!row || !sameText(row.secret_hash, await sha256Hex(payload.s))) {
        return reply({ success: false, error: BAD_CODE }, 400);
      }

      // Le compte doit exister avec le même email qu'à la création du QR code
      const { data: target } = await admin.auth.admin.getUserById(payload.uid);
      const email = target?.user?.email ?? '';
      if (!email || email.toLowerCase() !== payload.email.toLowerCase()) {
        return reply({ success: false, error: BAD_CODE }, 400);
      }

      const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: 'magiclink', email });
      const tokenHash = link?.properties?.hashed_token;
      if (linkError || !tokenHash) throw linkError ?? new Error('hashed_token absent');

      await admin.from('admin_qr_codes').update({ last_used_at: new Date().toISOString() }).eq('user_id', payload.uid);
      return reply({ success: true, token_hash: tokenHash });
    }

    // ----- Actions de l'administrateur connecté -----
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: caller } = await admin.auth.getUser(token);
    if (!caller?.user) return reply({ success: false, error: 'Session expirée, reconnectez-vous.' }, 401);
    const { data: callerRow } = await admin.from('admins').select('user_id').eq('user_id', caller.user.id).maybeSingle();
    if (!callerRow) return reply({ success: false, error: 'Accès réservé aux administrateurs.' }, 403);
    const userId = caller.user.id;

    switch (body.action) {
      case 'status': {
        const { data } = await admin
          .from('admin_qr_codes').select('created_at, last_used_at').eq('user_id', userId).maybeSingle();
        return reply({ success: true, exists: Boolean(data), created_at: data?.created_at ?? null, last_used_at: data?.last_used_at ?? null });
      }

      case 'issue': {
        const email = caller.user.email ?? '';
        if (!email) return reply({ success: false, error: 'Ce compte n’a pas d’adresse email.' }, 400);
        const secret = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
        const createdAt = new Date().toISOString();
        const { error } = await admin.from('admin_qr_codes').upsert(
          { user_id: userId, secret_hash: await sha256Hex(secret), created_at: createdAt, last_used_at: null },
          { onConflict: 'user_id' },
        );
        if (error) throw error;
        const code = await sealCode({ v: 1, uid: userId, email, s: secret, iat: Math.floor(Date.now() / 1000) });
        return reply({ success: true, code, email, created_at: createdAt });
      }

      case 'revoke': {
        const { error } = await admin.from('admin_qr_codes').delete().eq('user_id', userId);
        if (error) throw error;
        return reply({ success: true });
      }

      default:
        return reply({ success: false, error: 'Action inconnue' }, 400);
    }
  } catch (error) {
    console.error('qr-login :', error);
    return reply({ success: false, error: 'Une erreur est survenue. Veuillez réessayer.' }, 500);
  }
});
