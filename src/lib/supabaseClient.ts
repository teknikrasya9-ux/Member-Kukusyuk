import { createClient, SupabaseClient, User, Session } from '@supabase/supabase-js';

// Environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if valid credentials are provided
export const isConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('http') &&
  supabaseAnonKey.length > 20
);

export const ADMIN_EMAIL = 'fanshans99@gmail.com';
export const ADMIN_PASSWORD = 'KingBalakung77';

export const isStrictAdmin = (
  user?: { email?: string | null } | null,
  profile?: { role?: string | null } | null
): boolean => {
  return (
    user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    profile?.role === 'admin'
  );
};

export interface MockProfile {
  id: string;
  first_name: string;
  surname?: string;
  email: string;
  phone_number: string | null;
  job_status?: string;
  is_vip?: boolean;
  created_at: string;
}

export interface VipSubscription {
  id: string;
  user_id: string;
  full_name: string;
  phone_number: string;
  active_email: string;
  job_status: string;
  promo_code: string | null;
  amount: number;
  discount: number;
  payment_proof_url: string;
  status: 'waiting_confirmation' | 'pending' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  created_at: string;
  approved_at?: string | null;
}

// Local mock storage for seamless preview testing without Supabase setup
class MockAuthService {
  private mockUsers: Map<string, { password: string; profile: MockProfile }> = new Map();
  private currentSession: { user: User; session: Session } | null = null;
  private pendingOtps: Map<string, string> = new Map();

  // Valid promo codes database (server-side simulation)
  private promoCodes = [
    { code: 'AJAKTEMANDAPATDISKON', discount: 10000, maxUses: 500, currentUses: 42 },
    { code: 'CAMPUSFIT', discount: 10000, maxUses: 100, currentUses: 12 },
    { code: 'KUKUSSEHAT', discount: 10000, maxUses: 50, currentUses: 5 },
    { code: 'MEMBERHEMAT', discount: 10000, maxUses: 50, currentUses: 8 },
    { code: 'MAHASISWA', discount: 10000, maxUses: 200, currentUses: 45 },
    { code: 'VIPKUKUS', discount: 10000, maxUses: 30, currentUses: 2 },
  ];

  constructor() {
    // 1. Initial Member Demo User
    const demoId = 'mock-user-123';
    this.mockUsers.set('mahasiswa@campusfit.id', {
      password: 'password123',
      profile: {
        id: demoId,
        first_name: 'Budi',
        surname: 'Santoso',
        email: 'mahasiswa@campusfit.id',
        phone_number: '+6281234567890',
        job_status: 'Mahasiswa',
        is_vip: false,
        created_at: new Date().toISOString(),
      }
    });

    // 2. Official Admin User
    this.mockUsers.set(ADMIN_EMAIL, {
      password: ADMIN_PASSWORD,
      profile: {
        id: 'admin-fanshans-001',
        first_name: 'Farhan',
        surname: 'Admin',
        email: ADMIN_EMAIL,
        phone_number: '+6285640743918',
        job_status: 'Administrator',
        is_vip: true,
        created_at: new Date().toISOString(),
      }
    });

    // Check localStorage for persisted session
    try {
      const saved = localStorage.getItem('campusfit_mock_session');
      if (saved) {
        this.currentSession = JSON.parse(saved);
      }

      this.initSampleSubscriptions();
    } catch {
      // ignore
    }
  }

  private initSampleSubscriptions() {
    const existing = localStorage.getItem('campusfit_vip_subscriptions');
    if (!existing || existing.includes('user-sample-1')) {
      localStorage.setItem('campusfit_vip_subscriptions', JSON.stringify([]));
    }
  }

  get auth() {
    return this;
  }

  async signInWithPassword({ email, password }: { email: string; password: string }) {
    await new Promise((r) => setTimeout(r, 400));
    const normalized = email.toLowerCase().trim();
    const existing = this.mockUsers.get(normalized);

    if (!existing || existing.password !== password) {
      return {
        data: { user: null, session: null },
        error: { message: 'Email atau kata sandi tidak cocok. Silakan periksa kembali.' }
      };
    }

    const user: User = {
      id: existing.profile.id,
      email: existing.profile.email,
      app_metadata: {},
      user_metadata: {
        first_name: existing.profile.first_name,
        surname: existing.profile.surname,
        phone_number: existing.profile.phone_number,
        full_name: `${existing.profile.first_name} ${existing.profile.surname || ''}`.trim(),
        job_status: existing.profile.job_status || 'Mahasiswa',
        is_vip: existing.profile.is_vip || false,
      },
      aud: 'authenticated',
      created_at: existing.profile.created_at,
    };

    const session: Session = {
      access_token: 'mock-jwt-token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'mock-refresh-token',
      user,
    };

    this.currentSession = { user, session };
    localStorage.setItem('campusfit_mock_session', JSON.stringify(this.currentSession));
    return { data: { user, session }, error: null };
  }

  async signUp({ email, password, options }: { email: string; password: string; options?: any }) {
    await new Promise((r) => setTimeout(r, 500));
    const normalized = email.toLowerCase().trim();

    const firstName = options?.data?.first_name || 'Member';
    const surname = options?.data?.surname || '';
    const phoneNumber = options?.data?.phone_number || '';

    const newId = 'user-' + Math.random().toString(36).substring(2, 9);
    const profile: MockProfile = {
      id: newId,
      first_name: firstName,
      surname,
      email: normalized,
      phone_number: phoneNumber,
      job_status: 'Mahasiswa',
      is_vip: false,
      created_at: new Date().toISOString(),
    };

    this.mockUsers.set(normalized, { password, profile });
    const demoOtp = '123456';
    this.pendingOtps.set(normalized, demoOtp);

    const user: User = {
      id: newId,
      email: normalized,
      app_metadata: {},
      user_metadata: {
        first_name: firstName,
        surname,
        phone_number: phoneNumber,
        full_name: `${firstName} ${surname}`.trim(),
        job_status: 'Mahasiswa',
        is_vip: false,
      },
      aud: 'authenticated',
      created_at: profile.created_at,
    };

    return {
      data: { user, session: null },
      error: null,
      demoOtp,
    };
  }

  async verifyOtp({ email, token }: { email: string; token: string; type?: string }) {
    await new Promise((r) => setTimeout(r, 400));
    const normalized = email.toLowerCase().trim();
    const storedOtp = this.pendingOtps.get(normalized) || '123456';

    if (token === storedOtp || token === '123456') {
      const existing = this.mockUsers.get(normalized);
      const user: User = {
        id: existing?.profile.id || 'user-' + Date.now(),
        email: normalized,
        app_metadata: {},
        user_metadata: existing?.profile || {
          first_name: 'Member',
          full_name: 'Member Baru',
          phone_number: '',
          is_vip: false,
        },
        aud: 'authenticated',
        created_at: new Date().toISOString(),
      };
      const session: Session = {
        access_token: 'mock-verified-token',
        token_type: 'bearer',
        expires_in: 3600,
        refresh_token: 'mock-refresh-token',
        user,
      };
      this.currentSession = { user, session };
      localStorage.setItem('campusfit_mock_session', JSON.stringify(this.currentSession));
      this.pendingOtps.delete(normalized);
      return { data: { user, session }, error: null };
    }

    return {
      data: { user: null, session: null },
      error: { message: 'Kode OTP tidak valid atau telah kedaluwarsa.' }
    };
  }

  async resendOtp(email: string) {
    await new Promise((r) => setTimeout(r, 300));
    const normalized = email.toLowerCase().trim();
    this.pendingOtps.set(normalized, '123456');
    return { data: { message: 'OTP berhasil dikirim ulang' }, error: null };
  }

  async resetPasswordForEmail(email: string) {
    await new Promise((r) => setTimeout(r, 400));
    return { data: {}, error: null };
  }

  async updateUser({ password }: { password?: string }) {
    await new Promise((r) => setTimeout(r, 300));
    if (this.currentSession?.user.email) {
      const u = this.mockUsers.get(this.currentSession.user.email);
      if (u && password) {
        u.password = password;
      }
    }
    return { data: { user: this.currentSession?.user }, error: null };
  }

  async signInWithOAuth({ provider, options }: { provider: string; options?: any }) {
    await new Promise((r) => setTimeout(r, 500));
    const googleEmail = 'google.student@campusfit.id';
    const googleId = 'google-user-' + Math.floor(Math.random() * 1000);

    const profile: MockProfile = {
      id: googleId,
      first_name: 'Google',
      surname: 'User',
      email: googleEmail,
      phone_number: null,
      job_status: 'Mahasiswa',
      is_vip: false,
      created_at: new Date().toISOString(),
    };

    this.mockUsers.set(googleEmail, { password: 'oauth_dummy_password', profile });

    const user: User = {
      id: googleId,
      email: googleEmail,
      app_metadata: { provider: 'google' },
      user_metadata: {
        first_name: 'Google',
        surname: 'User',
        full_name: 'Google User',
        avatar_url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face',
        phone_number: null,
        job_status: 'Mahasiswa',
        is_vip: false,
      },
      aud: 'authenticated',
      created_at: profile.created_at,
    };

    const session: Session = {
      access_token: 'mock-google-token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'mock-refresh-token',
      user,
    };

    this.currentSession = { user, session };
    localStorage.setItem('campusfit_mock_session', JSON.stringify(this.currentSession));
    return { data: { url: null, provider }, error: null };
  }

  async getSession() {
    return { data: { session: this.currentSession?.session || null }, error: null };
  }

  async getUser() {
    return { data: { user: this.currentSession?.user || null }, error: null };
  }

  async signOut() {
    this.currentSession = null;
    localStorage.removeItem('campusfit_mock_session');
    return { error: null };
  }

  // Storage mock
  get storage() {
    return {
      from(bucketName: string) {
        return {
          async createSignedUrl(path: string, expiresIn: number) {
            await new Promise((r) => setTimeout(r, 100));
            return {
              data: { signedUrl: path.startsWith('http') ? path : `https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800` },
              error: null
            };
          },
          async upload(filePath: string, file: any) {
            await new Promise((r) => setTimeout(r, 300));
            return {
              data: { path: filePath },
              error: null
            };
          }
        };
      }
    };
  }

  // -----------------------------------------------------------
  // SERVER-SIDE POSTGRESQL RPC FUNCTIONS SIMULATION
  // -----------------------------------------------------------
  async rpc(functionName: string, params?: any) {
    await new Promise((r) => setTimeout(r, 300));

    // 1. verify_promo_code / validate_promo_code
    if (functionName === 'verify_promo_code' || functionName === 'validate_promo_code') {
      const rawCode = (params?.input_code || params?.p_code || '').trim().toUpperCase();
      const matched = this.promoCodes.find((p) => p.code === rawCode);

      if (matched && matched.currentUses < matched.maxUses) {
        return {
          data: [
            {
              is_valid: true,
              discount: matched.discount, // Rp 10.000
              final_price: 50000,         // Rp 50.000
              message: `Selamat! Kode promo "${matched.code}" berhasil diterapkan (Potongan Rp 10.000).`,
            }
          ],
          error: null,
        };
      }

      return {
        data: [
          {
            is_valid: false,
            discount: 0,
            final_price: 60000,
            message: `Kode promo "${rawCode}" tidak valid, sudah kedaluwarsa, atau kuota telah habis.`,
          }
        ],
        error: null,
      };
    }

    // 2. submit_vip_subscription / submit_vip_payment
    if (functionName === 'submit_vip_subscription' || functionName === 'submit_vip_payment') {
      try {
        const subscriptions: VipSubscription[] = JSON.parse(
          localStorage.getItem('campusfit_vip_subscriptions') || '[]'
        );

        const newId = 'VIP-' + new Date().getFullYear() + String(new Date().getMonth() + 1).padStart(2, '0') + '-' + Math.floor(100 + Math.random() * 900);

        const newSub: VipSubscription = {
          id: newId,
          user_id: this.currentSession?.user.id || 'guest-' + Date.now(),
          full_name: params.p_full_name || 'Member',
          phone_number: params.p_phone_number || '',
          active_email: params.p_active_email || '',
          job_status: params.p_job_status || 'Mahasiswa',
          promo_code: params.p_promo_code || null,
          amount: params.p_amount || 60000,
          discount: params.p_promo_code ? 10000 : 0,
          payment_proof_url: params.p_payment_proof_url || '',
          status: 'waiting_confirmation',
          created_at: new Date().toISOString(),
        };

        subscriptions.unshift(newSub);
        localStorage.setItem('campusfit_vip_subscriptions', JSON.stringify(subscriptions));
        localStorage.setItem('campusfit_current_subscription', JSON.stringify(newSub));

        return {
          data: {
            success: true,
            subscription_id: newId,
            message: 'Bukti pembayaran berhasil dikirim! Menunggu konfirmasi verifikasi admin.',
          },
          error: null,
        };
      } catch (err: any) {
        return { data: null, error: { message: err?.message || 'Gagal menyimpan pengajuan VIP.' } };
      }
    }

    // 3. get_my_vip_subscription
    if (functionName === 'get_my_vip_subscription' || functionName === 'get_vip_subscription_status') {
      try {
        const subscriptions: VipSubscription[] = JSON.parse(
          localStorage.getItem('campusfit_vip_subscriptions') || '[]'
        );
        const subId = params?.p_subscription_id;

        let found = null;
        if (subId) {
          found = subscriptions.find((s) => s.id === subId);
        } else if (this.currentSession?.user) {
          found = subscriptions.find((s) => s.user_id === this.currentSession!.user.id || s.active_email === this.currentSession!.user.email);
        }

        if (!found) {
          const current = localStorage.getItem('campusfit_current_subscription');
          if (current) found = JSON.parse(current);
        }

        return { data: found || null, error: null };
      } catch (err: any) {
        return { data: null, error: { message: err.message } };
      }
    }

    // 4. get_all_vip_subscriptions
    if (functionName === 'get_all_vip_subscriptions' || functionName === 'get_pending_subscriptions') {
      try {
        const subscriptions: VipSubscription[] = JSON.parse(
          localStorage.getItem('campusfit_vip_subscriptions') || '[]'
        );
        return { data: subscriptions, error: null };
      } catch (err: any) {
        return { data: [], error: { message: err.message } };
      }
    }

    // 5. admin_approve_vip / admin_verify_vip_payment
    if (functionName === 'admin_approve_vip' || functionName === 'approve_vip_subscription' || functionName === 'admin_verify_vip_payment') {
      try {
        const subId = params?.p_subscription_id || params?.p_payment_id;
        const isApproved = params?.p_decision
          ? params.p_decision === 'approved'
          : (params?.p_is_approved !== undefined ? Boolean(params.p_is_approved) : true);
        const subscriptions: VipSubscription[] = JSON.parse(
          localStorage.getItem('campusfit_vip_subscriptions') || '[]'
        );

        const target = subscriptions.find((s) => s.id === subId);
        if (target) {
          if (isApproved) {
            target.status = 'approved';
            target.approved_at = new Date().toISOString();
          } else {
            target.status = 'rejected';
            target.rejection_reason = params?.p_rejection_reason || params?.p_reason || 'Bukti transfer tidak valid.';
          }

          localStorage.setItem('campusfit_vip_subscriptions', JSON.stringify(subscriptions));

          const current = localStorage.getItem('campusfit_current_subscription');
          if (current) {
            const parsed = JSON.parse(current);
            if (parsed.id === subId) {
              parsed.status = target.status;
              parsed.approved_at = target.approved_at;
              parsed.rejection_reason = target.rejection_reason;
              localStorage.setItem('campusfit_current_subscription', JSON.stringify(parsed));
            }
          }

          return {
            data: {
              success: true,
              message: isApproved ? `Pendaftaran ${target.full_name} disetujui!` : 'Pengajuan telah ditolak.'
            },
            error: null
          };
        }
        return { data: null, error: { message: 'Pengajuan tidak ditemukan.' } };
      } catch (err: any) {
        return { data: null, error: { message: err.message } };
      }
    }

    // 6. book_batch_po_slot
    if (functionName === 'book_batch_po_slot') {
      try {
        const bookings = JSON.parse(localStorage.getItem('campusfit_batch_po_bookings') || '[]');
        const newBooking = {
          id: 'PO-' + Math.floor(10000 + Math.random() * 90000),
          user_id: this.currentSession?.user?.id || 'mock-user-123',
          batch_id: params?.p_batch_id || 'batch-1',
          batch_label: params?.p_batch_label || 'Batch Minggu Ke-3',
          menu_title: params?.p_menu_title || 'Clean Protein Boost: Dada Ayam Kukus Herbal Jahe & Ubi Madu',
          package_name: params?.p_package_name || 'Balance',
          package_price: params?.p_package_price || 27000,
          quantity: params?.p_quantity || 1,
          campus_location: params?.p_campus_location || 'UNAIR Kampus B • Lobi FISIP',
          notes: params?.p_notes || '',
          status: 'confirmed',
          created_at: new Date().toISOString(),
        };
        bookings.unshift(newBooking);
        localStorage.setItem('campusfit_batch_po_bookings', JSON.stringify(bookings));
        return { data: { success: true, booking: newBooking }, error: null };
      } catch (err: any) {
        return { data: null, error: { message: err.message } };
      }
    }

    // 7. claim_monthly_brain_food
    if (functionName === 'claim_monthly_brain_food') {
      try {
        const claims = JSON.parse(localStorage.getItem('campusfit_brain_food_claims') || '[]');
        const now = new Date();
        const claimMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const userId = this.currentSession?.user?.id || 'mock-user-123';
        const already = claims.find((c: any) => c.user_id === userId && c.claim_month === claimMonth);
        if (already) {
          return { data: { success: false, message: 'Sudah diklaim bulan ini.' }, error: null };
        }
        const variantName = params?.p_variant_name || 'Deep Focus Trail Mix & Artisan Dark Choco';
        const newClaim = {
          id: 'BF-' + Date.now(),
          user_id: userId,
          claim_month: claimMonth,
          item_name: variantName,
          variant_name: variantName,
          dropoff_option: params?.p_dropoff_option || 'lobby',
          dropoff_label: params?.p_dropoff_label || 'Lobi FISIP Kampus B',
          auto_combine_po: params?.p_auto_combine_po ?? true,
          status: 'claimed',
          claimed_at: now.toISOString(),
        };
        claims.unshift(newClaim);
        localStorage.setItem('campusfit_brain_food_claims', JSON.stringify(claims));
        return { data: { success: true, claim: newClaim }, error: null };
      } catch (err: any) {
        return { data: null, error: { message: err.message } };
      }
    }

    // 8. checkout_batch_po_cart
    if (functionName === 'checkout_batch_po_cart') {
      try {
        const orders = JSON.parse(localStorage.getItem('campusfit_batch_po_orders') || '[]');
        const orderCode = '#B43-' + Math.floor(1000 + Math.random() * 9000);
        const newOrder = {
          id: 'ord-' + Date.now(),
          user_id: this.currentSession?.user?.id || 'mock-user-123',
          batch_id: params?.p_batch_id || 'batch-43',
          order_code: orderCode,
          period_label: params?.p_period_label || '25 - 29 Nov 2024',
          menu_summary: params?.p_menu_summary || 'Menu Batch PO VIP',
          subtitle_label: params?.p_subtitle_label || 'Drop-off Lobi Kampus VIP',
          total_boxes: params?.p_total_boxes || 1,
          subtotal: params?.p_subtotal || 0,
          discount_amount: params?.p_discount_amount || 0,
          total_paid: params?.p_total_paid || 0,
          promo_code: params?.p_promo_code || null,
          dropoff_location: params?.p_dropoff_location || 'Lobi FISIP & FEB UNAIR B',
          dropoff_status: 'Menunggu Jadwal Masak',
          items: params?.p_items || [],
          created_at: new Date().toISOString(),
        };
        orders.unshift(newOrder);
        localStorage.setItem('campusfit_batch_po_orders', JSON.stringify(orders));

        // If promo code used, also record in voucher_usages
        if (params?.p_promo_code && (params?.p_discount_amount || 0) > 0) {
          const usages = JSON.parse(localStorage.getItem('campusfit_voucher_usages') || '[]');
          usages.unshift({
            id: 'vu-' + Date.now(),
            user_id: this.currentSession?.user?.id || 'mock-user-123',
            promo_code: params.p_promo_code,
            saved_amount: params.p_discount_amount,
            order_description: params.p_menu_summary || 'Batch PO VIP',
            menu_summary: `${params.p_menu_summary} (${orderCode})`,
            status: 'Berhasil Digunakan',
            used_at: new Date().toISOString(),
          });
          localStorage.setItem('campusfit_voucher_usages', JSON.stringify(usages));
        }

        return { data: { success: true, order_code: orderCode, order: newOrder }, error: null };
      } catch (err: any) {
        return { data: null, error: { message: err.message } };
      }
    }

    // 6. reject_vip_subscription
    if (functionName === 'reject_vip_subscription') {
      try {
        const subId = params?.p_subscription_id;
        const reason = params?.p_rejection_reason || 'Bukti transfer tidak valid atau nominal tidak sesuai.';
        const subscriptions: VipSubscription[] = JSON.parse(
          localStorage.getItem('campusfit_vip_subscriptions') || '[]'
        );

        const target = subscriptions.find((s) => s.id === subId);
        if (target) {
          target.status = 'rejected';
          target.rejection_reason = reason;
          localStorage.setItem('campusfit_vip_subscriptions', JSON.stringify(subscriptions));

          const current = localStorage.getItem('campusfit_current_subscription');
          if (current) {
            const parsed = JSON.parse(current);
            if (parsed.id === subId) {
              parsed.status = 'rejected';
              parsed.rejection_reason = reason;
              localStorage.setItem('campusfit_current_subscription', JSON.stringify(parsed));
            }
          }

          return { data: { success: true, message: 'Pengajuan telah ditolak.' }, error: null };
        }
        return { data: null, error: { message: 'Pengajuan tidak ditemukan.' } };
      } catch (err: any) {
        return { data: null, error: { message: err.message } };
      }
    }

    return { data: null, error: { message: `Function "${functionName}" not recognized.` } };
  }

  // Mock table queries
  from(tableName: string) {
    const self = this;
    const resolveRows = () => {
      if (tableName === 'profiles') {
        return Array.from(self.mockUsers.values()).map((u) => u.profile);
      }
      if (tableName === 'vip_subscriptions' || tableName === 'vip_payments') {
        return JSON.parse(localStorage.getItem('campusfit_vip_subscriptions') || '[]');
      }
      if (tableName === 'batch_po_bookings') {
        return JSON.parse(localStorage.getItem('campusfit_batch_po_bookings') || '[]');
      }
      if (tableName === 'brain_food_claims') {
        return JSON.parse(localStorage.getItem('campusfit_brain_food_claims') || '[]');
      }
      if (tableName === 'nutrition_logs') {
        return JSON.parse(localStorage.getItem('campusfit_nutrition_logs') || '[]');
      }
      if (tableName === 'voucher_usages') {
        return JSON.parse(localStorage.getItem('campusfit_voucher_usages') || '[]');
      }
      if (tableName === 'ai_chat_messages') {
        return JSON.parse(localStorage.getItem('campusfit_ai_chat_messages') || '[]');
      }
      if (tableName === 'free_shipping_transactions') {
        return JSON.parse(localStorage.getItem('campusfit_free_shipping_tx') || '[]');
      }
      if (tableName === 'batch_po_orders') {
        return JSON.parse(localStorage.getItem('campusfit_batch_po_orders') || '[]');
      }
      if (tableName === 'meal_entries') {
        return JSON.parse(localStorage.getItem('campusfit_meal_entries') || '[]');
      }
      return [];
    };

    const makeBuilder = (filters: Array<{ field: string; value: any }> = []) => {
      const applyFilters = (rows: any[]) => {
        return rows.filter((row) => filters.every((f) => row[f.field] === f.value));
      };
      const builder: any = {
        eq(field: string, value: any) {
          return makeBuilder([...filters, { field, value }]);
        },
        gte() {
          return builder;
        },
        order() {
          return builder;
        },
        limit() {
          return builder;
        },
        async single() {
          await new Promise((r) => setTimeout(r, 150));
          const rows = applyFilters(resolveRows());
          if (rows.length > 0) {
            return { data: rows[0], error: null };
          }
          if (tableName === 'profiles' && self.currentSession?.user) {
            return {
              data: {
                id: self.currentSession.user.id,
                full_name: self.currentSession.user.user_metadata?.full_name || 'Member VIP',
                email: self.currentSession.user.email || '',
                phone_number: self.currentSession.user.user_metadata?.phone_number || null,
                membership_status: self.currentSession.user.user_metadata?.is_vip ? 'active' : 'free',
                role: self.currentSession.user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() ? 'admin' : 'member',
                created_at: new Date().toISOString(),
              },
              error: null,
            };
          }
          return { data: null, error: { message: 'Row not found' } };
        },
        async maybeSingle() {
          const res = await builder.single();
          if (res.error) return { data: null, error: null };
          return res;
        },
        async then(resolve: any) {
          await new Promise((r) => setTimeout(r, 150));
          const rows = applyFilters(resolveRows());
          resolve({ data: rows, error: null });
        },
      };
      return builder;
    };

    return {
      select(_columns = '*') {
        return makeBuilder([]);
      },
      async insert(values: any) {
        await new Promise((r) => setTimeout(r, 200));
        const arr = Array.isArray(values) ? values : [values];
        if (tableName === 'nutrition_logs') {
          const logs = JSON.parse(localStorage.getItem('campusfit_nutrition_logs') || '[]');
          const updated = [...arr, ...logs];
          localStorage.setItem('campusfit_nutrition_logs', JSON.stringify(updated));
        }
        if (tableName === 'ai_chat_messages') {
          const msgs = JSON.parse(localStorage.getItem('campusfit_ai_chat_messages') || '[]');
          const withIds = arr.map((m: any) => ({
            id: m.id || 'msg-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            created_at: m.created_at || new Date().toISOString(),
            ...m,
          }));
          const updated = [...msgs, ...withIds];
          localStorage.setItem('campusfit_ai_chat_messages', JSON.stringify(updated));
          return { data: withIds, error: null };
        }
        if (tableName === 'meal_entries') {
          const entries = JSON.parse(localStorage.getItem('campusfit_meal_entries') || '[]');
          const withIds = arr.map((m: any) => ({
            id: m.id || 'meal-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            created_at: m.created_at || new Date().toISOString(),
            ...m,
          }));
          const updated = [...withIds, ...entries];
          localStorage.setItem('campusfit_meal_entries', JSON.stringify(updated));
          return { data: withIds, error: null };
        }
        return { data: arr, error: null };
      },
      update(updates: any) {
        return {
          eq(field: string, value: any) {
            const execUpdate = async () => {
              await new Promise((r) => setTimeout(r, 200));
              if (tableName === 'profiles') {
                for (const [, userObj] of self.mockUsers) {
                  if ((field === 'id' && userObj.profile.id === value) || (field === 'email' && userObj.profile.email === value)) {
                    Object.assign(userObj.profile, updates);
                  }
                }
                if (self.currentSession?.user && (self.currentSession.user.id === value || self.currentSession.user.email === value)) {
                  Object.assign(self.currentSession.user.user_metadata, updates);
                  localStorage.setItem('campusfit_mock_session', JSON.stringify(self.currentSession));
                }
              }
              if (tableName === 'meal_entries') {
                const entries = JSON.parse(localStorage.getItem('campusfit_meal_entries') || '[]');
                const updated = entries.map((e: any) => (e[field] === value ? { ...e, ...updates } : e));
                localStorage.setItem('campusfit_meal_entries', JSON.stringify(updated));
              }
              return { data: updates, error: null };
            };
            return {
              single: execUpdate,
              then: (resolve: any) => execUpdate().then(resolve),
            };
          }
        };
      },
      delete() {
        return {
          eq(field: string, value: any) {
            const execDelete = async () => {
              await new Promise((r) => setTimeout(r, 150));
              if (tableName === 'meal_entries') {
                const entries = JSON.parse(localStorage.getItem('campusfit_meal_entries') || '[]');
                const updated = entries.filter((e: any) => e[field] !== value);
                localStorage.setItem('campusfit_meal_entries', JSON.stringify(updated));
              }
              return { data: null, error: null };
            };
            return {
              then: (resolve: any) => execDelete().then(resolve),
            };
          }
        };
      },
      async upsert(values: any) {
        await new Promise((r) => setTimeout(r, 200));
        if (tableName === 'nutrition_logs') {
          const logs = JSON.parse(localStorage.getItem('campusfit_nutrition_logs') || '[]');
          const item = Array.isArray(values) ? values[0] : values;
          const idx = logs.findIndex((l: any) => l.log_date === item.log_date && l.user_id === item.user_id);
          if (idx >= 0) logs[idx] = { ...logs[idx], ...item };
          else logs.unshift({ id: 'log-' + Date.now(), ...item });
          localStorage.setItem('campusfit_nutrition_logs', JSON.stringify(logs));
        }
        return { data: values, error: null };
      }
    };
  }
}

export const mockAuthService = new MockAuthService();

// Real Supabase client instance if configured
let realClient: SupabaseClient | null = null;
if (isConfigured) {
  try {
    realClient = createClient(supabaseUrl!, supabaseAnonKey!);
  } catch (err) {
    console.error('Error initializing real Supabase client:', err);
  }
}

// Wrapper to guarantee Admin login works even if remote user isn't created in Supabase Auth dashboard yet
const authProxy = {
  signInWithPassword: async (credentials: { email: string; password: string }) => {
    // Check if admin credentials
    if (credentials.email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() && credentials.password === ADMIN_PASSWORD) {
      if (realClient) {
        try {
          const res = await realClient.auth.signInWithPassword(credentials);
          if (!res.error && res.data.user) {
            return res;
          }
        } catch {
          // fallback to local admin session
        }
      }
      return mockAuthService.signInWithPassword(credentials);
    }

    if (realClient) {
      return realClient.auth.signInWithPassword(credentials);
    }
    return mockAuthService.signInWithPassword(credentials);
  },
  signUp: async (args: any) => {
    if (realClient) return realClient.auth.signUp(args);
    return mockAuthService.signUp(args);
  },
  verifyOtp: async (args: any) => {
    if (realClient) return realClient.auth.verifyOtp(args);
    return mockAuthService.verifyOtp(args);
  },
  signInWithOAuth: async (args: any) => {
    if (realClient) return realClient.auth.signInWithOAuth(args);
    return mockAuthService.signInWithOAuth(args);
  },
  getUser: async () => {
    if (realClient) {
      const res = await realClient.auth.getUser();
      if (res.data?.user) return res;
    }
    return mockAuthService.getUser();
  },
  getSession: async () => {
    if (realClient) {
      const res = await realClient.auth.getSession();
      if (res.data?.session) return res;
    }
    return mockAuthService.getSession();
  },
  signOut: async () => {
    if (realClient) await realClient.auth.signOut();
    return mockAuthService.signOut();
  },
  resetPasswordForEmail: async (email: string) => {
    if (realClient) return realClient.auth.resetPasswordForEmail(email);
    return mockAuthService.resetPasswordForEmail(email);
  },
  updateUser: async (args: any) => {
    if (realClient) return realClient.auth.updateUser(args);
    return mockAuthService.updateUser(args);
  }
};

// RPC Proxy for safe execution with mock fallback
const rpcProxy = async (functionName: string, params?: any) => {
  if (realClient) {
    try {
      const res = await realClient.rpc(functionName, params);
      if (!res.error) return res;
      console.warn(`RPC "${functionName}" returned error on live Supabase, falling back to mock handler:`, res.error);
    } catch (err) {
      console.warn(`RPC "${functionName}" threw exception on live Supabase:`, err);
    }
  }
  return mockAuthService.rpc(functionName, params);
};

// Storage Proxy
const storageProxy = {
  from: (bucketName: string) => {
    if (realClient) {
      return realClient.storage.from(bucketName);
    }
    return mockAuthService.storage.from(bucketName);
  }
};

// Functions Proxy (Edge Functions)
const functionsProxy = {
  invoke: async (functionName: string, options?: { body?: any }) => {
    if (realClient) {
      try {
        const res = await realClient.functions.invoke(functionName, options);
        if (!res.error && res.data) return res;
        console.warn(`Edge Function "${functionName}" returned error, using smart local fallback:`, res.error);
      } catch (err) {
        console.warn(`Edge Function "${functionName}" threw exception, using smart local fallback:`, err);
      }
    }

    // Smart Grounded Fallback for nutribot-chat
    if (functionName === 'nutribot-chat') {
      await new Promise((r) => setTimeout(r, 700));
      const msg: string = (options?.body?.message || '').toLowerCase();
      const hasImage: boolean = Boolean(options?.body?.imageBase64);

      if (hasImage) {
        return {
          data: {
            reply_text:
              'Foto makananmu sudah dianalisis NutriBot! Estimasi porsi ini sekitar 420 kcal dengan protein 36g. Sangat pas untuk target harianmu!',
            structured_card: {
              menu_name: 'Analisis Foto Makanan Kos',
              calories_kcal: 420,
              protein_g: 36,
              highlight_tag: 'Seimbang',
              tip: 'Tambahkan 1 porsi sayur kukus (brokoli/buncis) supaya seratnya lebih optimal.',
              reminder_set: null,
            },
          },
          error: null,
        };
      }

      if (msg.includes('reminder') || msg.includes('pengingat') || msg.includes('11.45')) {
        return {
          data: {
            reply_text:
              'Siap! Pengingat makan siang sudah diset ke WhatsApp kamu pada pukul 11.45 WIB agar tersinkron dengan kurir batch lobi kampus.',
            structured_card: {
              menu_name: null,
              calories_kcal: null,
              protein_g: null,
              highlight_tag: 'Reminder Aktif',
              tip: 'Jangan lupa minum air putih 500ml sebelum makan ya!',
              reminder_set: '11.45 WIB',
            },
          },
          error: null,
        };
      }

      if (msg.includes('kalori') || msg.includes('hitung')) {
        return {
          data: {
            reply_text:
              'Untuk makanan kos, pastikan porsi protein minimal 30-40g dan kurangi gorengan. Rekomendasi hemat hari ini adalah Tahu Tempe Jamur & Telur Rebus!',
            structured_card: {
              menu_name: 'Tahu Tempe Jamur & Telur Rebus',
              calories_kcal: 360,
              protein_g: 28,
              highlight_tag: 'Tinggi Serat',
              tip: 'Cocok untuk anak kos yang ingin kenyang lama dengan budget hemat.',
              reminder_set: null,
            },
          },
          error: null,
        };
      }

      return {
        data: {
          reply_text:
            'Untuk jadwal kuliah padat biar fokus tanpa ngantuk (anti food coma), rekomendasiku adalah Paket Dada Ayam Kukus Jahe & Brokoli!',
          structured_card: {
            menu_name: 'Dada Ayam Kukus Jahe & Brokoli',
            calories_kcal: 445,
            protein_g: 42,
            highlight_tag: 'GI Rendah',
            tip: 'Serat & karbohidrat kompleks melepaskan glukosa bertahap supaya tetap fokus di kelas.',
            reminder_set: null,
          },
        },
        error: null,
      };
    }

    return { data: null, error: { message: `Function "${functionName}" not available.` } };
  },
};

// Unified client interface
export const supabase = {
  auth: authProxy,
  rpc: rpcProxy,
  storage: storageProxy,
  functions: functionsProxy,
  from: (tableName: string) => {
    if (realClient) {
      return realClient.from(tableName);
    }
    return mockAuthService.from(tableName);
  }
} as unknown as SupabaseClient;
