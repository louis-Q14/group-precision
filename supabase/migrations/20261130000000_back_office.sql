-- =====================================================================
-- PRECISION Group : structure du back-office (/back-office)
--
-- * Réalisations (projects) et prestations (services) : tables refaites en version
--   bilingue (colonnes *_en). Elles étaient vides et non utilisées par le site.
-- * Métiers (metiers) : textes des cinq métiers, modifiables.
-- * Colonnes anglaises pour les actualités, témoignages, équipe et FAQ.
-- * Stockage des images (bucket « media »).
-- * Liste des administrateurs pour le back-office.
--
-- Règle commune : une colonne `xxx_en` vide => le site affiche la version française.
-- =====================================================================

-- ---------- Réalisations ----------

drop table if exists public.projects;

create table public.projects (
  id                    uuid primary key default gen_random_uuid(),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  slug                  text unique check (slug ~ '^[a-z0-9-]+$'),
  title                 text not null check (char_length(title) between 1 and 200),
  client                text check (char_length(client) <= 200),
  category              text check (category in ('web', 'mobile', 'branding', 'marketing')),
  industry              text check (industry in ('tech', 'finance', 'retail', 'healthcare', 'other')),
  tag                   text, -- étiquette courte affichée sur l'accueil
  tag_en                text,
  description           text,
  description_en        text,
  challenge             text,
  challenge_en          text,
  solution              text,
  solution_en           text,
  testimonial           text,
  testimonial_en        text,
  testimonial_author    text,
  testimonial_author_en text,
  metrics               jsonb not null default '[]'::jsonb, -- [{ "label", "label_en", "value", "value_en" }]
  images                text[] not null default '{}',       -- la première image sert de couverture
  technologies          text[] not null default '{}',
  website_url           text check (website_url ~ '^https?://'),
  is_featured           boolean not null default false,      -- affichée sur l'accueil
  is_published          boolean not null default true,
  display_order         integer
);

-- ---------- Prestations (page Métiers) ----------

drop table if exists public.services;

create table public.services (
  id             uuid primary key default gen_random_uuid(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  slug           text not null unique check (slug ~ '^[a-z0-9-]+$'), -- sert d'ancre : /services#slug
  category       text not null check (category in ('communication', 'economique', 'plateformes')),
  icon           text, -- nom d'icône (src/content/icons.js)
  title          text not null check (char_length(title) between 1 and 200),
  title_en       text,
  subtitle       text,
  subtitle_en    text,
  description    text,
  description_en text,
  features       text[] not null default '{}',
  features_en    text[] not null default '{}',
  benefits       jsonb not null default '[]'::jsonb, -- [{ "icon", "text", "text_en" }]
  website_url    text check (website_url ~ '^https?://'),
  logo_url       text,
  is_published   boolean not null default true,
  display_order  integer
);

-- ---------- Métiers ----------

create table public.metiers (
  id          text primary key check (id in ('communication', 'financement', 'digital', 'formation', 'conseil')),
  updated_at  timestamptz not null default now(),
  name        text not null,
  name_en     text,
  pitch       text,
  pitch_en    text,
  text        text,
  text_en     text,
  services    text[] not null default '{}',
  services_en text[] not null default '{}'
);

-- ---------- Colonnes anglaises des contenus existants ----------

alter table public.blog_posts
  add column title_en   text,
  add column excerpt_en text,
  add column content_en text;

alter table public.testimonials
  add column content_en  text,
  add column position_en text;

alter table public.team_members
  add column position_en text,
  add column bio_en      text;

alter table public.faqs
  add column question_en text,
  add column answer_en   text;

-- ---------- Triggers updated_at ----------

create trigger projects_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger services_updated_at before update on public.services for each row execute function public.set_updated_at();
create trigger metiers_updated_at  before update on public.metiers  for each row execute function public.set_updated_at();

-- ---------- Règles d'accès ----------

alter table public.projects enable row level security;
alter table public.services enable row level security;
alter table public.metiers  enable row level security;

create policy "admins_all" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins_all" on public.services for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins_all" on public.metiers  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Le public ne voit que ce qui est publié ; les métiers sont toujours visibles
create policy "public_read_published" on public.projects for select to anon, authenticated using (is_published);
create policy "public_read_published" on public.services for select to anon, authenticated using (is_published);
create policy "public_read"           on public.metiers  for select to anon, authenticated using (true);

grant select, insert, update, delete on public.projects, public.services, public.metiers to authenticated;
grant select on public.projects, public.services, public.metiers to anon;

-- ---------- Administrateurs : liste pour le back-office ----------
-- Renvoie les comptes administrateurs avec leur email ; vide pour un non-administrateur.

create or replace function public.admin_list()
returns table (user_id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select a.user_id, u.email::text, a.created_at, u.last_sign_in_at
  from public.admins a
  join auth.users u on u.id = a.user_id
  where public.is_admin()
  order by a.created_at;
$$;

revoke all on function public.admin_list() from public, anon;
grant execute on function public.admin_list() to authenticated;

-- ---------- Images (bucket « media », lecture publique, écriture admin) ----------
-- SVG exclu : un SVG peut contenir du script.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 10485760, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy "media_public_read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
create policy "media_admin_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "media_admin_update" on storage.objects
  for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "media_admin_delete" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and public.is_admin());
