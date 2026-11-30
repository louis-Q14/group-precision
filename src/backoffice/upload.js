import { requireSupabase } from '@/lib/supabase';

/** Formats acceptés par le bucket « media » (voir la migration back_office). */
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const EXTENSIONS = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' };

/**
 * Envoie une image dans le stockage Supabase et renvoie son adresse publique.
 * `folder` range les fichiers par module (projects, team…).
 */
export async function uploadImage(file, folder = 'divers') {
  if (!IMAGE_TYPES.includes(file.type)) {
    throw new Error('Format non accepté : PNG, JPEG, WebP ou GIF uniquement.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image trop lourde : 10 Mo maximum.');
  }
  const supabase = requireSupabase();
  const random = Math.random().toString(36).slice(2, 8);
  const path = `${folder}/${Date.now()}-${random}.${EXTENSIONS[file.type]}`;
  const { error } = await supabase.storage.from('media').upload(path, file, {
    cacheControl: '31536000',
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error('Envoi de l’image impossible. Réessayez.');
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}
