import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOMAINS, mergeDomains } from '../src/components/brand/domains.js';

test('sans lignes en base, les métiers restent ceux par défaut', () => {
  assert.equal(mergeDomains([]), DOMAINS);
  assert.equal(mergeDomains(undefined), DOMAINS);
});

test('une ligne remplace les textes du métier, en gardant couleur et icône', () => {
  const rows = [{ id: 'conseil', name: 'Conseil+', pitch: 'P', text: 'T', services: ['a', 'b'], name_en: 'Advice', pitch_en: '', text_en: null, services_en: [] }];
  const merged = mergeDomains(rows);
  const conseil = merged.find((d) => d.id === 'conseil');
  const original = DOMAINS.find((d) => d.id === 'conseil');
  assert.equal(conseil.hex, original.hex);
  assert.equal(conseil.icon, original.icon);
  assert.deepEqual(conseil.FR, { name: 'Conseil+', pitch: 'P', text: 'T', services: ['a', 'b'] });
  // Anglais vide => texte français de la base (même règle que le reste du site)
  assert.deepEqual(conseil.EN, { name: 'Advice', pitch: 'P', text: 'T', services: ['a', 'b'] });
  // Les autres métiers ne bougent pas, l'ordre non plus
  assert.deepEqual(merged.map((d) => d.id), DOMAINS.map((d) => d.id));
  assert.equal(merged[0], DOMAINS[0]);
});
