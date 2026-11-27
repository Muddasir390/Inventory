import { Session } from '@supabase/supabase-js';
import { create } from 'zustand';
import { supabase } from '../lib/supabase';

type AuthState = {
  session: Session | null;
  initializing: boolean;
  init: () => () => void;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (p: {
    email: string;
    password: string;
    ownerName: string;
    shopName: string;
  }) => Promise<{ error: string | null; needsConfirm: boolean }>;
  resetPassword: (email: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

export const useAuth = create<AuthState>(set => ({
  session: null,
  initializing: true,
  init: () => {
    supabase.auth
      .getSession()
      .then(({ data }) => set({ session: data.session, initializing: false }))
      .catch(() => set({ initializing: false }));
    const { data } = supabase.auth.onAuthStateChange((_e, session) =>
      set({ session }),
    );
    return () => data.subscription.unsubscribe();
  },
  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return error ? error.message : null;
  },
  signUp: async ({ email, password, ownerName, shopName }) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { owner_name: ownerName.trim(), shop_name: shopName.trim() },
      },
    });
    return {
      error: error ? error.message : null,
      needsConfirm: !error && !data.session,
    };
  },
  resetPassword: async email => {
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    return error ? error.message : null;
  },
  signOut: async () => {
    await supabase.auth.signOut();
  },
}));
