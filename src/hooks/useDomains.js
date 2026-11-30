import { useMemo } from 'react';
import usePublicEntity from '@/hooks/usePublicEntity';
import { mergeDomains } from '@/components/brand/domains';

/** Les cinq métiers, avec les textes saisis dans le back-office (table « metiers »). */
export default function useDomains() {
  const { items, fromDatabase } = usePublicEntity('Metier');
  return useMemo(() => mergeDomains(fromDatabase ? items : null), [items, fromDatabase]);
}
