import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loc } from '../src/lib/localize.js';

test('loc renvoie la version anglaise quand elle est remplie', () => {
  assert.equal(loc({ title: 'Bonjour', title_en: 'Hello' }, 'title', 'EN'), 'Hello');
});

test('loc garde le français quand la version anglaise est vide', () => {
  assert.equal(loc({ title: 'Bonjour', title_en: '  ' }, 'title', 'EN'), 'Bonjour');
  assert.equal(loc({ title: 'Bonjour', title_en: null }, 'title', 'EN'), 'Bonjour');
  assert.deepEqual(loc({ features: ['a'], features_en: [] }, 'features', 'EN'), ['a']);
});

test('loc renvoie le français pour un visiteur francophone', () => {
  assert.equal(loc({ title: 'Bonjour', title_en: 'Hello' }, 'title', 'FR'), 'Bonjour');
});

test('loc tolère une ligne absente', () => {
  assert.equal(loc(undefined, 'title', 'EN'), undefined);
});
