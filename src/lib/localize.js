/**
 * Texte d'une ligne de la base dans la langue du visiteur.
 *
 * Chaque champ traduisible existe en deux colonnes : `title` (français) et `title_en` (anglais).
 * En anglais, la version anglaise est utilisée si elle est remplie ; sinon on garde le français,
 * pour qu'un contenu saisi uniquement en français s'affiche quand même.
 */
const isFilled = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'string') return value.trim() !== '';
  return value !== null && value !== undefined;
};

export function loc(row, field, language) {
  if (!row) return undefined;
  if (language === 'EN') {
    const en = row[`${field}_en`];
    if (isFilled(en)) return en;
  }
  return row[field];
}
