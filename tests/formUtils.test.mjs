import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slugify, validate, toPayload, toCsv, initialValues } from '../src/backoffice/formUtils.js';

const fields = [
  { name: 'title', type: 'text', required: true, bilingual: true },
  { name: 'slug', type: 'slug' },
  { name: 'website_url', type: 'url' },
  { name: 'reading_time', type: 'number', min: 1 },
  { name: 'tags', type: 'tags' },
  { name: 'is_published', type: 'switch' },
];

test('slugify produit un identifiant d’URL sans accents ni espaces', () => {
  assert.equal(slugify('  Terreau Fertile : l’été ! '), 'terreau-fertile-l-ete');
  assert.equal(slugify('ÇA marche — 2026'), 'ca-marche-2026');
  assert.equal(slugify(''), '');
});

test('initialValues reprend la ligne existante ou les valeurs par défaut', () => {
  assert.deepEqual(initialValues(fields, null, { is_published: true }), {
    title: '', title_en: '', slug: '', website_url: '', reading_time: null, tags: [], is_published: true,
  });
  const row = { id: 'x', title: 'A', title_en: null, slug: 'a', website_url: null, reading_time: 3, tags: ['t'], is_published: false };
  assert.deepEqual(initialValues(fields, row, {}), {
    title: 'A', title_en: '', slug: 'a', website_url: '', reading_time: 3, tags: ['t'], is_published: false,
  });
});

test('validate signale les champs obligatoires, identifiants et adresses invalides', () => {
  const errors = validate({ title: '  ', slug: 'Pas Bon', website_url: 'site.cd', reading_time: 0, tags: [] }, fields);
  assert.deepEqual(Object.keys(errors).sort(), ['reading_time', 'slug', 'title', 'website_url']);
  assert.deepEqual(validate({ title: 'Ok', slug: 'ok-2', website_url: 'https://x.cd', reading_time: 2, tags: [] }, fields), {});
});

test('toPayload nettoie les textes et transforme les champs vides en null', () => {
  const payload = toPayload({ title: '  Titre ', title_en: '', slug: '', website_url: ' ', reading_time: null, tags: ['a'], is_published: true }, fields);
  assert.deepEqual(payload, { title: 'Titre', title_en: null, slug: null, website_url: null, reading_time: null, tags: ['a'], is_published: true });
});

test('toCsv échappe les guillemets, virgules et retours à la ligne', () => {
  const csv = toCsv([{ a: 'x', b: 'un, "deux"\ntrois' }], [{ key: 'a', label: 'A' }, { key: 'b', label: 'B' }]);
  assert.equal(csv, '﻿A;B\r\nx;"un, ""deux""\ntrois"');
});
