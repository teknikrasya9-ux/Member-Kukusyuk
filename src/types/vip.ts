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
  whatsapp?: string | null;
  nim?: string | null;
  pass_identifier?: string | null;
  campus_name?: string | null;
  faculty_lobby?: string | null;
  member_code?: string | null;
  membership_status: MembershipStatus;
  vip_plan_label?: string | null;
  vip_activated_at?: string | null;
  vip_expires_at?: string | null;
  vip_month_count?: number;
  role?: 'member' | 'admin';
  is_suspended?: boolean;
  suspended_reason?: string | null;
  weight_kg?: number;
  height_cm?: number;
  activity_level?: string;
  daily_calorie_target?: number;
  protein_target_g?: number;
  carbs_target_g?: number;
  fat_target_g?: number;
  fiber_target_g?: number;
  water_target_ml?: number;
  sodium_target_mg?: number;
  diet_goal_label?: string;
  auto_sync_schedule?: boolean;
  reminder_lunch_enabled?: boolean;
  reminder_hydration_enabled?: boolean;
  reminder_weekly_report?: boolean;
  created_at?: string;
}

export interface FreeShippingTransaction {
  id: string;
  user_id: string;
  delivered_at: string;
  slot_label: string;
  destination_title: string;
  destination_sub: string;
  menu_ordered: string;
  original_fee: number;
  vip_discount: number;
  paid_fee: number;
  status: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  area_desc: string;
  distance_km: string;
  eta_label: string;
  is_priority_hub: boolean;
  is_kos_cluster?: boolean;
  keywords: string[];
}

export interface AiStructuredCard {
  menu_name?: string | null;
  calories_kcal?: number | null;
  protein_g?: number | null;
  highlight_tag?: string | null;
  tip?: string | null;
  reminder_set?: string | null;
}

export interface AiChatMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  image_url?: string | null;
  structured_card?: AiStructuredCard | null;
  created_at: string;
}

export interface AiRecommendedMenu {
  id: string;
  title: string;
  description: string;
  image_url: string;
  top_badge: string;
  bottom_badge: string;
  calories_kcal: number;
  protein_g: number;
  third_metric_label: string;
  third_metric_value: string;
  batch_package: 'Diet' | 'Balance' | 'Bulking';
  sort_order: number;
  is_active: boolean;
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
  batch_code?: string;
  batch_label: string;
  period_label: string;
  closes_at: string;
  dropoff_date_label?: string;
  dropoff_location_label?: string;
  bundle_title?: string;
  bundle_bonus?: string;
  bundle_price?: number;
  bundle_savings?: number;
  timeline_step?: number; // 1..4
  title: string;
  description: string;
  image_url?: string;
  total_quota: number;
  booked_quota: number;
  is_active: boolean;
}

export interface BatchPoItem {
  id: string;
  batch_id: string;
  day_key: 'senin' | 'selasa' | 'rabu' | 'kamis' | 'jumat';
  day_label: string;
  badge_top: string;
  badge_diet: string;
  title: string;
  description: string;
  image_url: string;
  calories: number;
  protein_g: number;
  fat_g: number;
  carbs_g: number;
  vip_price: number;
  normal_price: number;
  discount_badge: string;
  sort_order: number;
}

export interface BatchCartItem {
  id: string;
  item_id?: string;
  day: string;
  name: string;
  price: number;
  qty: number;
  boxes_per_unit?: number;
  is_bundle?: boolean;
}

export interface BatchPoOrder {
  id: string;
  user_id: string;
  batch_id: string;
  order_code: string;
  period_label: string;
  menu_summary: string;
  subtitle_label: string;
  total_boxes: number;
  subtotal: number;
  discount_amount: number;
  total_paid: number;
  promo_code?: string | null;
  dropoff_location?: string;
  dropoff_status: string;
  items: BatchCartItem[];
  created_at: string;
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
  eta_exact?: string;
  eta_countdown_label?: string;
  delivery_time_badge: string;
  batch_code?: string;
  current_step: number; // 1 to 4
  progress_percent?: number;
  current_street?: string;
  thermal_temp_c?: number;
  drop_spot_title?: string;
  drop_spot_detail?: string;
  map_image_url?: string;
  courier_name: string;
  courier_initials: string;
  courier_rating?: number;
  courier_vehicle?: string;
  courier_wa: string;
  proof_photo_url?: string;
  pickup_instruction?: string;
  is_active: boolean;
}

export interface DropoffDelivery {
  id: string;
  user_id: string;
  delivery_date: string;
  day_title: string;
  menu_name: string;
  calories?: number;
  protein_g?: number;
  portions?: number;
  menu_image_url?: string;
  arrival_note: string;
  pickup_note: string;
  courier_name: string;
  status: 'Selesai' | 'Sedang Jalan';
  proof_photo_url?: string;
  pickup_instruction?: string;
}

export interface BrainFoodClaim {
  id: string;
  user_id: string;
  claim_month: string; // 'YYYY-MM'
  item_name: string;
  variant_name?: string;
  dropoff_option?: string;
  dropoff_label?: string;
  auto_combine_po?: boolean;
  delivery_note?: string;
  status: 'claimed' | 'delivered' | 'Selesai Dikonsumsi' | 'Siap Diklaim';
  claimed_at: string;
}

export interface VipPromoCode {
  id: string;
  code: string;
  category?: 'harian' | 'bulanan' | 'grup' | 'snack' | 'merchant' | 'membership';
  title: string;
  description: string;
  discount_type?: 'flat' | 'percent' | 'item';
  discount_amount: number;
  min_spend?: number;
  min_qty?: number;
  max_discount?: number | null;
  max_uses_per_user?: number | null;
  value_headline?: string;
  value_sublabel?: string;
  terms_row_1_label?: string;
  terms_row_1_value?: string;
  terms_row_2_label?: string;
  terms_row_2_value?: string;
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
  menu_summary?: string;
  status?: string;
  used_at: string;
}

export interface NutritionLog {
  id: string;
  user_id: string;
  log_date: string; // 'YYYY-MM-DD'
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g?: number;
  fiber_g: number;
  sodium_mg?: number;
  water_ml?: number;
  meal_note?: string;
}

export interface MealEntry {
  id: string;
  user_id: string;
  entry_date: string; // 'YYYY-MM-DD'
  meal_slot: 'Sarapan' | 'Makan Siang' | 'Snack' | 'Makan Malam';
  time_label: string;
  title: string;
  subtitle?: string;
  image_url?: string;
  badge_label?: string;
  is_auto_logged?: boolean;
  is_consumed: boolean;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  sodium_mg: number;
  created_at?: string;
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
  version?: string;
  version_label: string;
  author_name?: string;
  author_bio?: string;
  format_label?: string;
  file_size_label: string;
  pages_count: number;
  rating?: number;
  reader_count?: number;
  cover_url: string;
  storage_path: string;
  audio_storage_path?: string;
  bundle_zip_path?: string;
  chapters: EbookChapter[];
}

export interface EbookResource {
  id: string;
  ebook_id?: string;
  title: string;
  subtitle: string;
  icon_name: string;
  storage_path: string;
  sort_order: number;
}

export interface EbookReview {
  id: string;
  reviewer_name: string;
  campus_label: string;
  avatar_initial: string;
  avatar_bg_class?: string;
  quote: string;
  rating: number;
}

export interface SystemSettings {
  id: string;
  orders_open: boolean;
  maintenance_mode: boolean;
  maintenance_message: string;
  vip_normal_price: number;
  vip_promo_price: number;
  wa_admin_number: string;
  wa_vip_group_url: string;
  announcement_banner: string;
  feature_flags: Record<string, boolean>;
  updated_at?: string;
}

export interface AdminFinanceStats {
  total_vip_revenue: number;
  month_vip_revenue: number;
  promo_50k_count: number;
  normal_60k_count: number;
  total_batch_revenue: number;
  active_vip_count: number;
  pending_count: number;
  monthly_chart: Array<{ month: string; revenue: number; count: number }>;
}

export interface AdminAuditLog {
  id: string;
  admin_email: string;
  action: string;
  target_label: string;
  details?: string;
  created_at: string;
}
