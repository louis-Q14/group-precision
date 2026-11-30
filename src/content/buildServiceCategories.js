/**
 * Construit les catégories de la page Métiers à partir des lignes de la table « services ».
 *
 * - `rows` vide ou absent : contenu par défaut (src/content/services.js), traduit si besoin ;
 * - sinon : les catégories restent fixes (titre, description) et reçoivent les prestations
 *   de la base, dans l'ordre reçu (déjà trié par display_order).
 *
 * Fonction pure (imports relatifs) pour être testée avec `node --test`.
 */
import { loc } from '../lib/localize.js';
import { iconFor } from './icons.js';
import { SERVICE_CATEGORIES, PLATFORM_LINKS, PLATFORM_LOGOS } from './services.js';
import { CATEGORIES_EN, localizeCategories } from '../components/services/servicesEN.js';

export function buildServiceCategories(rows, language) {
  if (!Array.isArray(rows) || rows.length === 0) {
    const base = language === 'EN' ? localizeCategories(SERVICE_CATEGORIES) : SERVICE_CATEGORIES;
    return {
      categories: base.map((category) => ({
        ...category,
        services: category.services.map((service) => ({ ...service, websiteUrl: PLATFORM_LINKS[service.id] })),
      })),
      logos: PLATFORM_LOGOS,
    };
  }

  const logos = {};
  const categories = SERVICE_CATEGORIES.map((category) => {
    const en = language === 'EN' ? CATEGORIES_EN[category.id] : null;
    const services = rows
      .filter((row) => row.category === category.id)
      .map((row) => {
        if (row.logo_url) logos[row.slug] = row.logo_url;
        return {
          id: row.slug,
          icon: iconFor(row.icon),
          title: loc(row, 'title', language) ?? '',
          subtitle: loc(row, 'subtitle', language) ?? '',
          description: loc(row, 'description', language) ?? '',
          features: loc(row, 'features', language) ?? [],
          benefits: (Array.isArray(row.benefits) ? row.benefits : []).map((b) => ({
            icon: iconFor(b.icon),
            text: (language === 'EN' && b.text_en) || b.text || '',
          })),
          websiteUrl: row.website_url || undefined,
        };
      });
    return {
      id: category.id,
      icon: category.icon,
      title: en?.title ?? category.title,
      description: en?.description ?? category.description,
      services,
    };
  });
  return { categories, logos };
}
