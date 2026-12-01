export type MembershipStatus = 'free' | 'pending' | 'active' | 'rejected' | 'expired';

export type VipTabId =
  | 'overview'
  | 'ongkir'
  | 'ai'
  | 'promo'
  | 'batch-po'
  | 'ebook'
  | 'dropoff'
  | 'brain-food'
  | 'tracker';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string | null;
  campus_name?: string | null;
  faculty_lobby?: string | null;
  member_code?: string | null;
  membership_status: MembershipStatus;
  vip_plan_label?: string | null;
  vip_activated_at?: string | null;
  vip_expires_at?: string | null;
  vip_month_count?: number;
  role?: 'member' | 'admin';
  daily_calorie_target?: number;
  reminder_lunch_enabled?: boolean;
  reminder_hydration_enabled?: boolean;
  reminder_weekly_report?: boolean;
  created_at?: string;
}

export interface VipPayment {
  id: string;
  user_id: string;
  full_name?: string;
  phone_number?: string;
  active_email?: string;
  job_status?: string;
  promo_code?: string | null;
  amount: number;
  discount?: number;
  payment_proof_url: string;
  status: 'pending' | 'waiting_confirmation' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  created_at: string;
  approved_at?: string | null;
}

export interface BatchPoMenu {
  id: string;
  batch_label: string;
  period_label: string;
  closes_at: string;
  title: string;
  description: string;
  image_url?: string;
  total_quota: number;
  booked_quota: number;
  is_active: boolean;
}

export interface BatchPoBooking {
  id: string;
  user_id: string;
  batch_id: string;
  batch_label?: string;
  menu_title?: string;
  package_name: 'Diet' | 'Balance' | 'Bulking';
  package_price: number;
  quantity: number;
  campus_location: string;
  notes?: string;
  status: 'confirmed' | 'completed' | 'cancelled';
  created_at: string;
}

export interface DropoffTracker {
  id: string;
  campus_key: string;
  campus_label: string;
  faculty_lobby: string;
  eta_window: string;
  delivery_time_badge: string;
  current_step: number; // 1 to 4
  courier_name: string;
  courier_initials: string;
  courier_wa: string;
  is_active: boolean;
}

export interface BrainFoodClaim {
  id: string;
  user_id: string;
  claim_month: string; // 'YYYY-MM'
  item_name: string;
  status: 'claimed' | 'delivered';
  claimed_at: string;
}

export interface VipPromoCode {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_amount: number;
  badge_label: string;
  valid_until: string;
  is_vip_only: boolean;
  is_active: boolean;
}

export interface VoucherUsage {
  id: string;
  user_id: string;
  promo_code: string;
  saved_amount: number;
  order_description: string;
  used_at: string;
}

export interface NutritionLog {
  id: string;
  user_id: string;
  log_date: string; // 'YYYY-MM-DD'
  calories: number;
  protein_g: number;
  carbs_g: number;
  fiber_g: number;
  meal_note?: string;
}

export interface EbookChapter {
  number: number;
  title: string;
  icon_color?: 'emerald' | 'amber';
}

export interface EbookItem {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  version_label: string;
  file_size_label: string;
  pages_count: number;
  cover_url: string;
  storage_path: string;
  chapters: EbookChapter[];
}
