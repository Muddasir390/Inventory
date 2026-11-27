// Fill these two values from Supabase → Project Settings → API.
// The anon (public) key is safe to ship in the app. NEVER put the service_role key here.
export const SUPABASE_URL = 'https://nmudmswxbhiaviflkoeg.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_OUq-VN3FwUkgXoF0efruhw_thgD0B2v';

export const CURRENCY = 'PKR';

/** Public privacy policy (GitHub Pages, from docs/privacy-policy.html). Also linked from the Play listing. */
export const PRIVACY_POLICY_URL = 'https://muddasir390.github.io/Inventory/privacy-policy.html';
export const isSupabaseConfigured =
  !SUPABASE_URL.includes('YOUR-PROJECT-REF') &&
  !SUPABASE_ANON_KEY.includes('YOUR-ANON');
