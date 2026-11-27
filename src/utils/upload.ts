import { launchImageLibrary } from 'react-native-image-picker';
import { decode } from 'base64-arraybuffer';
import { supabase } from '../lib/supabase';

/** Lets the user pick a photo, uploads it to the shop's folder, returns the public URL (or null if cancelled). */
export const pickAndUploadImage = async (shopId: string): Promise<string | null> => {
  const res = await launchImageLibrary({
    mediaType: 'photo',
    includeBase64: true,
    maxWidth: 900,
    maxHeight: 900,
    quality: 0.7,
  });
  const asset = res.assets?.[0];
  if (!asset?.base64) return null;
  const ext = asset.type?.includes('png') ? 'png' : 'jpg';
  const path = `${shopId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('shop-assets')
    .upload(path, decode(asset.base64), { contentType: asset.type ?? 'image/jpeg', upsert: true });
  if (error) throw new Error(error.message);
  return supabase.storage.from('shop-assets').getPublicUrl(path).data.publicUrl;
};
