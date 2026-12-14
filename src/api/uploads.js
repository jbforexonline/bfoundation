import { api } from './client';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_MB = 5;

// Admin forms: sends the photo to the server (Cloudinary) as soon as it is chosen and returns its
// public address, so the preview is the real stored image, not a temporary browser `blob:` link.
export async function uploadAdminPhoto(file) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error(`${file.name}: use a JPG, PNG or WEBP image.`);
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) throw new Error(`${file.name}: the photo must be ${MAX_IMAGE_MB} MB or smaller.`);
  const form = new FormData();
  form.append('photo', file);
  const data = await api('/uploads/admin-photo', { method: 'POST', form });
  return data.url;
}
