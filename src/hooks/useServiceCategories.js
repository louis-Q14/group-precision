import { useMemo } from 'react';
import usePublicEntity from '@/hooks/usePublicEntity';
import { buildServiceCategories } from '@/content/buildServiceCategories';

/**
 * Catégories de la page Métiers avec leurs prestations : table « services » du back-office,
 * ou contenu par défaut tant qu'elle est vide (voir buildServiceCategories).
 * Retourne { categories, logos } ; rien pendant le chargement, pour éviter un clignotement.
 */
export default function useServiceCategories(language) {
  const { items, fromDatabase, isLoading } = usePublicEntity('Service', {
    filter: { is_published: true },
    sortByOrder: true,
  });

  return useMemo(() => {
    if (isLoading) return { categories: [], logos: {} };
    return buildServiceCategories(fromDatabase ? items : null, language);
  }, [items, fromDatabase, isLoading, language]);
}
