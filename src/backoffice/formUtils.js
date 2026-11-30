/**
 * Fonctions pures du formulaire générique du back-office (testées par tests/formUtils.test.mjs).
 *
 * Un champ est décrit par { name, type, required?, bilingual?, min?, max? } (voir resources.js).
 * Un champ « bilingual » existe en deux colonnes : `name` (français) et `name_en` (anglais).
 */

const ARRAY_TYPES = new Set(['lines', 'tags', 'images', 'rows']);
const TEXT_TYPES = new Set(['text', 'textarea', 'markdown', 'url', 'email', 'slug', 'image', 'select', 'icon']);

/** Noms de colonnes couverts par un champ (avec sa version anglaise). */
export const columnsOf = (field) => (field.bilingual ? [field.name, `${field.name}_en`] : [field.name]);

const emptyValue = (field) => {
  if (ARRAY_TYPES.has(field.type)) return [];
  if (field.type === 'number') return null;
  if (field.type === 'switch') return false;
  return '';
};

/** Identifiant d'URL : minuscules, sans accents, mots séparés par des tirets. */
export function slugify(input) {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Valeurs de départ du formulaire : ligne existante, sinon valeurs par défaut. */
export function initialValues(fields, row, defaults = {}) {
  const values = {};
  for (const field of fields) {
    for (const column of columnsOf(field)) {
      const source = row ? row[column] : defaults[column];
      values[column] = source === null || source === undefined ? (defaults[column] ?? emptyValue(field)) : source;
      if (row && (row[column] === null || row[column] === undefined)) values[column] = emptyValue(field);
    }
  }
  return values;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const URL_RE = /^https?:\/\/\S+$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Erreurs par champ ({ nom: message }) ; objet vide si tout est valide. */
export function validate(values, fields) {
  const errors = {};
  for (const field of fields) {
    const value = values[field.name];
    const text = typeof value === 'string' ? value.trim() : value;
    const isEmpty = text === '' || text === null || text === undefined || (Array.isArray(text) && text.length === 0);

    if (field.required && isEmpty) {
      errors[field.name] = 'Champ obligatoire';
      continue;
    }
    if (isEmpty) continue;
    if (field.type === 'slug' && !SLUG_RE.test(text)) {
      errors[field.name] = 'Minuscules, chiffres et tirets uniquement (ex. mon-projet)';
    } else if (field.type === 'url' && !URL_RE.test(text)) {
      errors[field.name] = 'Adresse complète attendue, commençant par https://';
    } else if (field.type === 'email' && !EMAIL_RE.test(text)) {
      errors[field.name] = 'Adresse email invalide';
    } else if (field.type === 'number') {
      if (!Number.isFinite(text)) errors[field.name] = 'Nombre attendu';
      else if (field.min !== undefined && text < field.min) errors[field.name] = `Minimum : ${field.min}`;
      else if (field.max !== undefined && text > field.max) errors[field.name] = `Maximum : ${field.max}`;
    }
  }
  return errors;
}

/** Valeurs prêtes à enregistrer : textes nettoyés, champs vides à null. */
export function toPayload(values, fields) {
  const payload = {};
  for (const field of fields) {
    for (const column of columnsOf(field)) {
      let value = values[column];
      if (TEXT_TYPES.has(field.type)) {
        value = typeof value === 'string' ? value.trim() : value;
        if (value === '' || value === undefined) value = null;
      }
      if (field.type === 'rows' && Array.isArray(value)) {
        // Lignes entièrement vides retirées
        value = value.filter((row) => Object.values(row ?? {}).some((v) => String(v ?? '').trim() !== ''));
      }
      payload[column] = value ?? (ARRAY_TYPES.has(field.type) ? [] : null);
    }
  }
  return payload;
}

/** Export CSV (séparateur « ; » pour Excel en français, BOM pour les accents). */
export function toCsv(rows, columns) {
  const cell = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[";\n\r,]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const lines = [columns.map((c) => cell(c.label)).join(';')];
  for (const row of rows) lines.push(columns.map((c) => cell(c.format ? c.format(row[c.key], row) : row[c.key])).join(';'));
  return '﻿' + lines.join('\r\n');
}
