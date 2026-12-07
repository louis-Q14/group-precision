-- =====================================================================
-- PRECISION Group : connexion au back-office par QR code
--
-- Chaque administrateur peut avoir un QR code de connexion personnel. Le QR code contient
-- l'identifiant et l'email du compte, plus un secret aléatoire, le tout chiffré
-- (AES-256-GCM) par la fonction Edge « qr-login » avec la clé QR_LOGIN_SECRET : seul le
-- site peut le lire. On ne stocke ici que l'empreinte SHA-256 du secret.
--
-- Un administrateur n'a qu'un QR code valide à la fois : en générer un nouveau ou le
-- révoquer invalide l'ancien. Retirer l'administrateur supprime aussi son QR code.
-- =====================================================================

create table public.admin_qr_codes (
  user_id      uuid primary key references public.admins (user_id) on delete cascade,
  secret_hash  text not null check (secret_hash ~ '^[0-9a-f]{64}$'),
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);

-- Aucune policy : seule la fonction Edge (clé service_role) lit et écrit cette table
alter table public.admin_qr_codes enable row level security;
revoke all on public.admin_qr_codes from anon, authenticated;
