#!/usr/bin/env node
/**
 * Génère supabase/seed/content.sql : remplissage initial de la base avec le contenu
 * actuellement affiché par le site (prestations, réalisations, métiers, équipe, FAQ).
 *
 *   node scripts/generate-seed.mjs
 *
 * Le SQL produit est ré-exécutable : il n'écrase rien de ce qui a été saisi dans le back-office
 * (ON CONFLICT DO NOTHING sur les identifiants, et tables équipe / FAQ remplies seulement si vides).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SERVICE_CATEGORIES, PLATFORM_LINKS, PLATFORM_LOGOS } from '../src/content/services.js';
import { SERVICES_EN } from '../src/components/services/servicesEN.js';
import { iconNameOf } from '../src/content/icons.js';
import { FALLBACK_PROJECTS } from '../src/content/projects.js';
import { FALLBACK_FAQS_FR, FALLBACK_FAQS_EN } from '../src/content/faqs.js';
import { DOMAINS } from '../src/components/brand/domains.js';
import { getFallbackTeam } from '../src/components/brand/team.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'supabase/seed/content.sql');

// ---------- Littéraux SQL ----------
const text = (v) => (v === null || v === undefined || v === '' ? 'null' : `'${String(v).replace(/'/g, "''")}'`);
const textArray = (values) =>
  Array.isArray(values) && values.length > 0 ? `array[${values.map(text).join(', ')}]::text[]` : `'{}'::text[]`;
const json = (value) => `${text(JSON.stringify(value ?? []))}::jsonb`;
const bool = (v) => (v ? 'true' : 'false');
const int = (v) => (Number.isInteger(v) ? String(v) : 'null');

const insert = (table, rows, suffix = '') => {
  if (rows.length === 0) return '';
  const columns = Object.keys(rows[0]);
  const values = rows.map((row) => `  (${columns.map((c) => row[c]).join(', ')})`).join(',\n');
  return `insert into public.${table} (${columns.join(', ')}) values\n${values}\n${suffix};\n`;
};

// ---------- Prestations ----------
let order = 0;
const services = SERVICE_CATEGORIES.flatMap((category) =>
  category.services.map((service) => {
    order += 10;
    const en = SERVICES_EN[service.id] ?? {};
    const benefits = (service.benefits ?? []).map((b, i) => ({
      icon: iconNameOf(b.icon),
      text: b.text,
      text_en: en.benefits?.[i] ?? null,
    }));
    const iconName = iconNameOf(service.icon);
    if (!iconName) throw new Error(`Icône inconnue pour ${service.id} : ajoutez-la à src/content/icons.js`);
    return {
      slug: text(service.id),
      category: text(category.id),
      icon: text(iconName),
      title: text(service.title),
      title_en: text(en.title),
      subtitle: text(service.subtitle),
      subtitle_en: text(en.subtitle),
      description: text(service.description),
      description_en: text(en.description),
      features: textArray(service.features),
      features_en: textArray(en.features),
      benefits: json(benefits),
      website_url: text(PLATFORM_LINKS[service.id]),
      logo_url: text(PLATFORM_LOGOS[service.id]),
      is_published: 'true',
      display_order: int(order),
    };
  }),
);

// ---------- Réalisations ----------
const projects = FALLBACK_PROJECTS.map((p) => ({
  slug: text(p.slug),
  title: text(p.title),
  client: text(p.client),
  category: text(p.category),
  industry: text(p.industry),
  tag: text(p.tag),
  tag_en: text(p.tag_en),
  description: text(p.description),
  description_en: text(p.description_en),
  challenge: text(p.challenge),
  challenge_en: text(p.challenge_en),
  solution: text(p.solution),
  solution_en: text(p.solution_en),
  testimonial: text(p.testimonial),
  testimonial_en: text(p.testimonial_en),
  testimonial_author: text(p.testimonial_author),
  testimonial_author_en: text(p.testimonial_author_en),
  metrics: json(p.metrics),
  images: textArray(p.images),
  technologies: textArray(p.technologies),
  website_url: text(p.website_url),
  is_featured: bool(p.is_featured),
  is_published: bool(p.is_published),
  display_order: int(p.display_order),
}));

// ---------- Métiers ----------
const metiers = DOMAINS.map((d) => ({
  id: text(d.id),
  name: text(d.FR.name),
  name_en: text(d.EN.name),
  pitch: text(d.FR.pitch),
  pitch_en: text(d.EN.pitch),
  text: text(d.FR.text),
  text_en: text(d.EN.text),
  services: textArray(d.FR.services),
  services_en: textArray(d.EN.services),
}));

// ---------- Équipe ----------
const teamFR = getFallbackTeam('FR');
const teamEN = getFallbackTeam('EN');
const team = teamFR.map((m, i) => ({
  name: text(m.name),
  position: text(m.position),
  position_en: text(teamEN[i]?.position !== m.position ? teamEN[i]?.position : null),
  photo_url: text(m.image),
  linkedin: text(m.linkedin && m.linkedin !== '#' ? m.linkedin : null),
  is_leadership: bool(m.isLeadership),
  display_order: int((i + 1) * 10),
}));

// ---------- FAQ ----------
const faqs = FALLBACK_FAQS_FR.map((f, i) => ({
  question: text(f.question),
  answer: text(f.answer),
  question_en: text(FALLBACK_FAQS_EN[i]?.question),
  answer_en: text(FALLBACK_FAQS_EN[i]?.answer),
  display_order: int((i + 1) * 10),
}));

const onlyIfEmpty = (table, sql) =>
  `do $$\nbegin\n  if not exists (select 1 from public.${table}) then\n${sql.replace(/^/gm, '    ')}\n  end if;\nend $$;\n`;

const sql = [
  '-- Généré par scripts/generate-seed.mjs : ne pas modifier à la main.',
  '-- Contenu initial du site, ré-exécutable sans écraser les saisies du back-office.',
  'begin;',
  '',
  '-- Prestations',
  insert('services', services, 'on conflict (slug) do nothing'),
  '-- Réalisations',
  insert('projects', projects, 'on conflict (slug) do nothing'),
  '-- Métiers',
  insert('metiers', metiers, 'on conflict (id) do nothing'),
  '-- Équipe (si vide)',
  onlyIfEmpty('team_members', insert('team_members', team).trimEnd()),
  '-- FAQ (si vide)',
  onlyIfEmpty('faqs', insert('faqs', faqs).trimEnd()),
  'commit;',
  '',
].join('\n');

mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, sql);
console.log(`${output} : ${services.length} prestations, ${projects.length} réalisations, ${metiers.length} métiers, ${team.length} membres, ${faqs.length} questions`);
