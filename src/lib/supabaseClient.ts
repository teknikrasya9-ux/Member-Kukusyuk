import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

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

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);
