import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildServiceCategories } from '../src/content/buildServiceCategories.js';

test('sans lignes en base, le contenu par défaut est utilisé (avec liens et logos des plateformes)', () => {
  const { categories, logos } = buildServiceCategories(null, 'FR');
  assert.deepEqual(categories.map((c) => c.id), ['communication', 'economique', 'plateformes']);
  const sombateka = categories[2].services.find((s) => s.id === 'sombateka');
  assert.equal(sombateka.websiteUrl, 'https://www.sombateka.com');
  assert.ok(logos.sombateka);
});

test('le contenu par défaut est traduit en anglais', () => {
  const { categories } = buildServiceCategories(null, 'EN');
  assert.equal(categories[0].title, 'Digital Communication');
});

test('les lignes de la base sont réparties par catégorie, dans l’ordre reçu', () => {
  const rows = [
    { slug: 'b', category: 'communication', title: 'B', icon: 'Globe', features: ['f'], benefits: [] },
    { slug: 'x', category: 'plateformes', title: 'X', title_en: 'X en', logo_url: '/x.png', website_url: 'https://x.cd' },
    { slug: 'a', category: 'communication', title: 'A' },
  ];
  const { categories, logos } = buildServiceCategories(rows, 'EN');
  assert.deepEqual(categories[0].services.map((s) => s.id), ['b', 'a']);
  assert.deepEqual(categories[1].services, []);
  const x = categories[2].services[0];
  assert.equal(x.title, 'X en');
  assert.equal(x.websiteUrl, 'https://x.cd');
  assert.equal(logos.x, '/x.png');
  // Champs absents : valeurs vides plutôt qu'undefined, pour l'affichage
  const a = categories[0].services[1];
  assert.deepEqual(a.features, []);
  assert.deepEqual(a.benefits, []);
  assert.ok(a.icon, 'une icône par défaut est toujours fournie');
});

test('les avantages prennent leur texte anglais s’il existe', () => {
  const rows = [{ slug: 's', category: 'economique', title: 'S', benefits: [{ icon: 'Target', text: 'Clair', text_en: 'Clear' }, { icon: 'Nope', text: 'Seul' }] }];
  const fr = buildServiceCategories(rows, 'FR').categories[1].services[0].benefits;
  const en = buildServiceCategories(rows, 'EN').categories[1].services[0].benefits;
  assert.deepEqual(fr.map((b) => b.text), ['Clair', 'Seul']);
  assert.deepEqual(en.map((b) => b.text), ['Clear', 'Seul']);
  assert.ok(en[1].icon, 'une icône inconnue retombe sur l’icône par défaut');
});
