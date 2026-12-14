import { createClient } from '@supabase/supabase-js';

const DEFAULT_PUBLIC_SUPABASE_URL = 'https://hdhtdpybeiqsigidbkkm.supabase.co';
const DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_UJKXLfpYGY8fO6cFuSDcXA_wa36NiXr';

const env = import.meta.env as Record<string, string | undefined>;

export const SUPABASE_PROJECT_URL = (
  env.VITE_SUPABASE_URL ||
  env.NEXT_PUBLIC_SUPABASE_URL ||
  DEFAULT_PUBLIC_SUPABASE_URL
).trim();

const supabaseAnonKey = (
  env.VITE_SUPABASE_ANON_KEY ||
  env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  DEFAULT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
).trim();

export const isSupabaseConfigured = Boolean(
  SUPABASE_PROJECT_URL &&
    supabaseAnonKey &&
    !SUPABASE_PROJECT_URL.includes('placeholder.supabase.co')
);

export const ADMIN_EMAIL = 'fanshans99@gmail.com';

export const isStrictAdmin = (
  user?: { email?: string | null } | null,
  profile?: { role?: string | null } | null
): boolean => {
  return (
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    profile?.role === 'admin'
  );
};

export interface VipSubscription {
  id: string;
  user_id: string;
  full_name: string;
  phone_number?: string;
  whatsapp?: string;
  active_email?: string;
  email?: string;
  job_status?: string;
  occupation?: string;
  promo_code: string | null;
  amount?: number;
  final_amount?: number;
  discount?: number;
  payment_proof_url?: string;
  proof_url?: string;
  status: 'waiting_confirmation' | 'pending' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  created_at: string;
  approved_at?: string | null;
}

if (!isSupabaseConfigured) {
  console.error(
    'Supabase environment variables missing: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY must be configured.'
  );
}

export const supabase = createClient(SUPABASE_PROJECT_URL, supabaseAnonKey);
