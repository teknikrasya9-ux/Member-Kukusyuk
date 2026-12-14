import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isStrictAdmin } from '../lib/supabaseClient';
import {
  UserProfile,
  VipTabId,
  BatchPoMenu,
  BatchPoOrder,
  DropoffTracker,
  BrainFoodClaim,
  VipPromoCode,
  VoucherUsage,
  NutritionLog,
  EbookItem,
} from '../types/vip';
import { SidebarVip } from '../components/vip/SidebarVip';
import { TopBarVip } from '../components/vip/TopBarVip';
import { OverviewTab } from '../components/vip/OverviewTab';
import { GratisOngkirTab } from '../components/vip/GratisOngkirTab';
import { AsistenAiTab } from '../components/vip/AsistenAiTab';
import { KodePromoTab } from '../components/vip/KodePromoTab';
import { BatchPoTab } from '../components/vip/BatchPoTab';
import { EbookKosTab } from '../components/vip/EbookKosTab';
import { DropoffTab } from '../components/vip/DropoffTab';
import { BrainFoodTab } from '../components/vip/BrainFoodTab';
import { MealTrackerTab } from '../components/vip/MealTrackerTab';
import { TermsModal } from '../components/TermsModal';

const SINGLE_DRIVER_INFO = {
  courier_name: 'Mas Bagus Prasetyo',
  courier_initials: 'MB',
  courier_rating: 4.9,
  courier_vehicle: 'Motor Listrik Kukusyuk #01 • Plat L 4219 KU',
  courier_wa: '6285640743918',
};

const DEFAULT_TRACKERS: DropoffTracker[] = [
  {
    id: 'tr-unair-fisip',
    campus_key: 'unair-b',
    campus_label: 'UNAIR B',
    faculty_lobby: 'Lobi FISIP, UNAIR Kampus B',
    eta_window: '11.45 - 12.00 WIB',
    eta_exact: '11:50',
    eta_countdown_label: 'Terjadwal Siang',
    delivery_time_badge: '11:50 WIB',
    batch_code: 'Batch Siang UNAIR B',
    current_step: 1,
    progress_percent: 0,
    current_street: 'Jl. Dharmawangsa',
    thermal_temp_c: 68,
    drop_spot_title: 'Meja Drop-off Satpam Lobi Utama',
    drop_spot_detail: 'Sisi kanan pintu masuk Gedung A FISIP',
    ...SINGLE_DRIVER_INFO,
    is_active: true,
  },
  {
    id: 'tr-unair-feb',
    campus_key: 'unair-feb',
    campus_label: 'FEB UNAIR B',
    faculty_lobby: 'Lobi FEB, UNAIR Kampus B',
    eta_window: '11.45 - 12.00 WIB',
    eta_exact: '11:50',
    eta_countdown_label: 'Terjadwal Siang',
    delivery_time_badge: '11:50 WIB',
    batch_code: 'Batch Siang UNAIR B',
    current_step: 1,
    progress_percent: 0,
    current_street: 'Jl. Dharmawangsa',
    thermal_temp_c: 68,
    drop_spot_title: 'Lobi Hall Utama FEB Dharmawangsa',
    drop_spot_detail: 'Meja resepsionis pintu utama FEB',
    ...SINGLE_DRIVER_INFO,
    is_active: true,
  },
  {
    id: 'tr-its',
    campus_key: 'its',
    campus_label: 'ITS Sukolilo',
    faculty_lobby: 'Gedung Pusat / Lobi ITS Sukolilo',
    eta_window: '11.45 - 12.05 WIB',
    eta_exact: '11:55',
    eta_countdown_label: 'Terjadwal Siang',
    delivery_time_badge: '11:55 WIB',
    batch_code: 'Batch Siang ITS',
    current_step: 1,
    progress_percent: 0,
    current_street: 'Jl. Raya ITS Sukolilo',
    thermal_temp_c: 68,
    drop_spot_title: 'Lobi Utama Kampus ITS Sukolilo',
    drop_spot_detail: 'Meja informasi lobi depan',
    ...SINGLE_DRIVER_INFO,
    is_active: true,
  },
  {
    id: 'tr-upn',
    campus_key: 'upn',
    campus_label: 'UPN Rungkut',
    faculty_lobby: 'Lobi FEB, UPN Veteran Jatim',
    eta_window: '11.45 - 12.05 WIB',
    eta_exact: '11:55',
    eta_countdown_label: 'Terjadwal Siang',
    delivery_time_badge: '11:55 WIB',
    batch_code: 'Batch Siang Rungkut',
    current_step: 1,
    progress_percent: 0,
    current_street: 'Jl. Rungkut Madya',
    thermal_temp_c: 68,
    drop_spot_title: 'Pos Satpam Lobi FEB UPN Veteran Jatim',
    drop_spot_detail: 'Meja drop-off sebelah kanan pintu utama FEB',
    ...SINGLE_DRIVER_INFO,
    is_active: true,
  },
];

const DEFAULT_EBOOK: EbookItem = {
  id: 'ebook-hack-kos',
  title: 'Panduan Resep Kukus Mahasiswa',
  description:
    'Panduan memasak sehat menggunakan peralatan sederhana anak kos dengan gizi terukur.',
  version_label: 'PDF VIP Edition',
  file_size_label: '4.2 MB',
  pages_count: 68,
  cover_url:
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
  storage_path: 'hack-makanan-kos-v2.pdf',
  chapters: [],
};

// Error Boundary agar tidak pernah terjadi layar hitam (black screen) pada tab mana pun
interface TabBoundaryState {
  hasError: boolean;
  errorMsg: string;
}

class VipTabErrorBoundary extends React.Component<
  { tabKey: string; onReset: () => void; children: React.ReactNode },
  TabBoundaryState
> {
  constructor(props: { tabKey: string; onReset: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error: Error): TabBoundaryState {
    return { hasError: true, errorMsg: error?.message || 'Terjadi kesalahan saat memuat halaman.' };
  }

  componentDidUpdate(prevProps: { tabKey: string }) {
    if (prevProps.tabKey !== this.props.tabKey && this.state.hasError) {
      this.setState({ hasError: false, errorMsg: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white rounded-2xl border border-stone-200 p-8 text-center shadow-sm space-y-3 my-4">
          <p className="text-base font-extrabold text-stone-900">
            Halaman gagal dimuat sementara
          </p>
          <p className="text-xs text-stone-500 max-w-md mx-auto">{this.state.errorMsg}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, errorMsg: '' });
              this.props.onReset();
            }}
            className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold cursor-pointer"
          >
            Muat Ulang Halaman
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const VipDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<VipTabId>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // User & Portal Data State (faculty_lobby bernilai null secara default sebelum memesan)
  const [profile, setProfile] = useState<UserProfile>({
    id: '',
    full_name: 'Member VIP',
    email: '',
    membership_status: 'active',
    vip_plan_label: 'Paket VIP',
    member_code: '#VIP-MEMBER',
    campus_name: null,
    faculty_lobby: null,
    vip_month_count: 1,
    role: 'member',
    daily_calorie_target: 1800,
    reminder_lunch_enabled: true,
    reminder_hydration_enabled: true,
    reminder_weekly_report: true,
  });

  // Dikelola Admin (tidak ada hardcoded Clean Protein Boost atau kode promo dummy)
  const [batchMenu, setBatchMenu] = useState<BatchPoMenu | null>(null);
  const [batchOrders, setBatchOrders] = useState<BatchPoOrder[]>([]);
  const [trackers, setTrackers] = useState<DropoffTracker[]>(DEFAULT_TRACKERS);
  const [selectedCampusKey, setSelectedCampusKey] = useState<string>('unair-b');
  const [brainFoodClaim, setBrainFoodClaim] = useState<BrainFoodClaim | null>(null);
  const [, setPromoCodes] = useState<VipPromoCode[]>([]);
  const [voucherUsages, setVoucherUsages] = useState<VoucherUsage[]>([]);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [ebook, setEbook] = useState<EbookItem>(DEFAULT_EBOOK);

  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [authUser, setAuthUser] = useState<{ email?: string | null } | null>(null);
  const [prefilledAiPrompt, setPrefilledAiPrompt] = useState<string | null>(null);
  const [carriedPromoCode, setCarriedPromoCode] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('promo')?.toUpperCase() || null;
    } catch {
      return null;
    }
  });

  // Toast State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(
    null
  );
  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Initial Load from Supabase
  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const user = userData?.user;
        if (!user) return;
        setAuthUser(user);

        // 1. Load Profile (faculty_lobby tetap NULL dari DB hingga user melakukan pesanan)
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        const meta = user.user_metadata || {};
        const effectiveRoleSource = {
          role:
            prof?.role === 'admin' || meta?.role === 'admin'
              ? 'admin'
              : prof?.role || 'member',
        };
        const isOfficialAdmin = isStrictAdmin(user, effectiveRoleSource);

        const loadedProfile: UserProfile = {
          id: user.id,
          full_name:
            prof?.full_name ||
            meta.full_name ||
            `${meta.first_name || ''} ${meta.surname || ''}`.trim() ||
            user.email?.split('@')[0] ||
            'Member VIP',
          email: prof?.email || user.email || '',
          phone_number: prof?.phone_number || meta.phone_number || null,
          campus_name: prof?.campus_name || meta.campus_name || null,
          faculty_lobby: prof?.faculty_lobby ?? null,
          member_code: prof?.member_code || '#VIP-CAMPUSFIT',
          membership_status: prof?.membership_status || 'active',
          vip_plan_label: prof?.vip_plan_label || 'Paket VIP',
          vip_activated_at: prof?.vip_activated_at || new Date().toISOString(),
          vip_expires_at:
            prof?.vip_expires_at || new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString(),
          vip_month_count: prof?.vip_month_count || 1,
          role: isOfficialAdmin ? 'admin' : 'member',
          daily_calorie_target: prof?.daily_calorie_target || 1850,
          protein_target_g: prof?.protein_target_g || 140,
          carbs_target_g: prof?.carbs_target_g || 210,
          fat_target_g: prof?.fat_target_g || 50,
          fiber_target_g: prof?.fiber_target_g || 25,
          weight_kg: prof?.weight_kg || 68,
          height_cm: prof?.height_cm || 175,
          activity_level: prof?.activity_level || 'Aktif Kuliah',
          nim: prof?.nim || null,
          pass_identifier: prof?.pass_identifier || 'PASS-SBY-VIP',
          whatsapp: prof?.whatsapp || prof?.phone_number || meta.phone_number || null,
          reminder_lunch_enabled: prof?.reminder_lunch_enabled ?? true,
          reminder_hydration_enabled: prof?.reminder_hydration_enabled ?? true,
          reminder_weekly_report: prof?.reminder_weekly_report ?? true,
        };
        setProfile(loadedProfile);

        // 2. Load active Batch PO Menu (dikelola Admin)
        try {
          const { data: menus } = await supabase
            .from('batch_po_menus')
            .select('*')
            .eq('is_active', true)
            .order('created_at', { ascending: false })
            .limit(1);
          if (menus && menus.length > 0) {
            setBatchMenu(menus[0] as BatchPoMenu);
          } else {
            setBatchMenu(null);
          }
        } catch {
          setBatchMenu(null);
        }

        // 3. Load User's Real Batch PO Orders
        try {
          const { data: ordersData } = await supabase
            .from('batch_po_orders')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
          setBatchOrders(((ordersData || []) as BatchPoOrder[]));
        } catch {
          setBatchOrders([]);
        }

        // 4. Load Drop-off Trackers (dinormalisasi ke 1 driver tunggal resmi)
        try {
          const { data: trackerList } = await supabase
            .from('dropoff_trackers')
            .select('*')
            .eq('is_active', true);
          if (trackerList && trackerList.length > 0) {
            const singleDriverTrackers = (trackerList as DropoffTracker[]).map((t) => ({
              ...t,
              ...SINGLE_DRIVER_INFO,
            }));
            setTrackers(singleDriverTrackers);
            setSelectedCampusKey(singleDriverTrackers[0].campus_key);
          }
        } catch {
          // keep single-driver defaults
        }

        // 5. Check Brain Food Claim for current YYYY-MM
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        try {
          const { data: claims } = await supabase
            .from('brain_food_claims')
            .select('*')
            .eq('user_id', user.id)
            .eq('claim_month', currentMonth)
            .limit(1);
          if (claims && claims.length > 0) {
            setBrainFoodClaim(claims[0] as BrainFoodClaim);
          }
        } catch {
          // ignore
        }

        // 6. Load Active VIP Promo Codes (100% diatur Admin)
        try {
          const { data: promos } = await supabase
            .from('promo_codes')
            .select('*')
            .eq('is_active', true);
          setPromoCodes(((promos || []) as VipPromoCode[]));
        } catch {
          setPromoCodes([]);
        }

        // 7. Load Voucher Usages
        try {
          const { data: usages } = await supabase
            .from('voucher_usages')
            .select('*')
            .eq('user_id', user.id)
            .order('used_at', { ascending: false });
          setVoucherUsages(((usages || []) as VoucherUsage[]));
        } catch {
          setVoucherUsages([]);
        }

        // 8. Load Nutrition Logs (last 7 days)
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0];
        try {
          const { data: logs } = await supabase
            .from('nutrition_logs')
            .select('*')
            .eq('user_id', user.id)
            .gte('log_date', sevenDaysAgo)
            .order('log_date', { ascending: false });
          if (logs && logs.length > 0) {
            setNutritionLogs(logs as NutritionLog[]);
          }
        } catch {
          // ignore
        }

        // 9. Load E-Book
        try {
          const { data: ebooks } = await supabase.from('ebooks').select('*').limit(1);
          if (ebooks && ebooks.length > 0) {
            setEbook(ebooks[0] as EbookItem);
          }
        } catch {
          // keep default
        }
      } catch (err) {
        console.error('Error loading VIP dashboard data:', err);
      }
    };

    loadDashboardData();
  }, []);

  const handleToggleReminder = async (
    field: 'reminder_lunch_enabled' | 'reminder_hydration_enabled' | 'reminder_weekly_report',
    value: boolean
  ) => {
    setProfile((prev) => ({ ...prev, [field]: value }));
    try {
      await supabase
        .from('profiles')
        .update({ [field]: value })
        .eq('id', profile.id);
      showToast('Pengaturan pengingat AI berhasil diperbarui.', 'success');
    } catch {
      showToast('Pengaturan disimpan secara lokal.', 'info');
    }
  };

  const handleUpdateProfile = async (updates: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...updates }));
    try {
      await supabase
        .from('profiles')
        .update(updates)
        .eq('id', profile.id);
      showToast('Data profil berhasil diperbarui!', 'success');
    } catch {
      showToast('Perubahan disimpan secara lokal.', 'info');
    }
  };

  const activeTracker = trackers.find((t) => t.campus_key === selectedCampusKey) || trackers[0];
  const latestOrder = batchOrders.length > 0 ? batchOrders[0] : null;
  const isFullAiLayout = activeTab === 'ai';

  return (
    <div className="bg-brand-cream text-stone-800 antialiased font-sans selection:bg-amber-100 selection:text-amber-900 min-h-screen flex">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-5 right-5 z-[100] animate-fadeIn">
          <div
            className={`px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold flex items-center space-x-2.5 ${
              toast.type === 'error'
                ? 'bg-rose-900 text-white border-rose-700'
                : toast.type === 'info'
                ? 'bg-stone-900 text-amber-300 border-stone-700'
                : 'bg-emerald-900 text-white border-emerald-700'
            }`}
          >
            <i
              className={`fa-solid ${
                toast.type === 'error'
                  ? 'fa-circle-exclamation text-rose-400'
                  : 'fa-circle-check text-emerald-400'
              }`}
            />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Left Sidebar */}
      <SidebarVip
        profile={profile}
        authUser={authUser}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <main
        className={`lg:ml-[280px] flex-1 min-h-screen overflow-x-hidden flex flex-col justify-between ${
          isFullAiLayout ? 'p-3 sm:p-4' : 'px-4 sm:px-6 lg:px-8 py-7'
        }`}
      >
        <div className={isFullAiLayout ? 'flex-1 flex flex-col' : ''}>
          {/* Top Navigation Bar (hidden in full-screen ChatGPT AI mode) */}
          {!isFullAiLayout && (
            <TopBarVip
              profile={profile}
              authUser={authUser}
              activeTracker={activeTracker}
              onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
              onOpenNotifications={() =>
                showToast('Semua fasilitas VIP aktif dan siap digunakan!', 'info')
              }
            />
          )}

          {/* Dynamic Content Hub Protected by Error Boundary */}
          <div id="vip-content-hub" className={isFullAiLayout ? 'flex-1 flex flex-col' : ''}>
            <VipTabErrorBoundary
              tabKey={activeTab}
              onReset={() => setActiveTab('overview')}
            >
              {activeTab === 'overview' ? (
                <OverviewTab
                  profile={profile}
                  batchMenu={batchMenu}
                  latestOrder={latestOrder}
                  onSwitchTab={setActiveTab}
                  nutritionLogs={nutritionLogs}
                />
              ) : activeTab === 'ongkir' ? (
                <GratisOngkirTab
                  profile={profile}
                  onBackToOverview={() => setActiveTab('overview')}
                />
              ) : activeTab === 'ai' ? (
                <AsistenAiTab
                  profile={profile}
                  nutritionLogs={nutritionLogs}
                  onUpdateProfile={handleUpdateProfile}
                  onToggleReminder={handleToggleReminder}
                  onOrderBatchPo={() => {
                    setActiveTab('batch-po');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onBackToOverview={() => setActiveTab('overview')}
                  onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
                  prefilledPrompt={prefilledAiPrompt}
                  onClearPrefilledPrompt={() => setPrefilledAiPrompt(null)}
                />
              ) : activeTab === 'promo' ? (
                <KodePromoTab
                  profile={profile}
                  voucherUsages={voucherUsages}
                  onApplyPromoToBatchPo={(code) => {
                    setCarriedPromoCode(code);
                    try {
                      const url = new URL(window.location.href);
                      url.searchParams.set('promo', code);
                      window.history.replaceState({}, '', url.toString());
                    } catch {
                      // ignore
                    }
                    setActiveTab('batch-po');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    showToast(`Kupon ${code} dipilih & diterapkan ke Keranjang Batch PO!`, 'success');
                  }}
                  onShowToast={showToast}
                  onBackToOverview={() => setActiveTab('overview')}
                />
              ) : activeTab === 'batch-po' ? (
                <BatchPoTab
                  profile={profile}
                  batchMenu={batchMenu}
                  onBatchQuotaUpdated={(newBooked) =>
                    setBatchMenu((prev) =>
                      prev ? { ...prev, booked_quota: newBooked } : prev
                    )
                  }
                  onOrderCreated={(newOrder, dropoffLocation) => {
                    setBatchOrders((prev) => [newOrder, ...prev]);
                    setProfile((prev) => ({ ...prev, faculty_lobby: dropoffLocation }));
                  }}
                  carriedPromoCode={carriedPromoCode}
                  onClearCarriedPromo={() => {
                    setCarriedPromoCode(null);
                    try {
                      const url = new URL(window.location.href);
                      url.searchParams.delete('promo');
                      window.history.replaceState({}, '', url.toString());
                    } catch {
                      // ignore
                    }
                  }}
                  onShowToast={showToast}
                />
              ) : activeTab === 'ebook' ? (
                <EbookKosTab
                  profile={profile}
                  ebook={ebook}
                  onShowToast={showToast}
                />
              ) : activeTab === 'dropoff' ? (
                <DropoffTab
                  profile={profile}
                  trackers={trackers}
                  selectedCampusKey={selectedCampusKey}
                  latestOrder={latestOrder}
                  onSelectSpotAndUpdateProfile={async (tracker) => {
                    setSelectedCampusKey(tracker.campus_key);
                    await handleUpdateProfile({ faculty_lobby: tracker.faculty_lobby });
                    showToast(`Titik drop-off diperbarui ke ${tracker.faculty_lobby}`, 'success');
                  }}
                  onSwitchTab={setActiveTab}
                  onBackToOverview={() => setActiveTab('overview')}
                />
              ) : activeTab === 'brain-food' ? (
                <BrainFoodTab
                  profile={profile}
                  claims={brainFoodClaim ? [brainFoodClaim] : []}
                  activeMenu={batchMenu}
                  onClaimSuccess={(newClaim) => {
                    setBrainFoodClaim(newClaim);
                  }}
                  onShowToast={showToast}
                />
              ) : (
                <MealTrackerTab
                  profile={profile}
                  nutritionLogs={nutritionLogs}
                  onUpdateProfile={handleUpdateProfile}
                  onAskDietitianAi={(prompt) => {
                    setPrefilledAiPrompt(prompt);
                    setActiveTab('ai');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onNavigateToBatchPo={() => {
                    setActiveTab('batch-po');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onShowToast={showToast}
                />
              )}
            </VipTabErrorBoundary>
          </div>
        </div>

        {/* Footer (hidden in full-screen AI layout) */}
        {!isFullAiLayout && (
          <footer
            className="pt-6 pb-4 mt-8 border-t border-stone-200 text-center md:flex md:justify-between md:items-center text-xs text-stone-400"
            data-purpose="portal-footer"
          >
            <p>© 2026 Kukusyuk CampusFit Surabaya. Solusi Makanan Sehat Kukus Anak Kos.</p>
            <div className="flex justify-center space-x-4 mt-2 md:mt-0">
              <button
                type="button"
                onClick={() => setIsTermsModalOpen(true)}
                className="hover:text-stone-600 transition-colors cursor-pointer"
              >
                Syarat &amp; Ketentuan VIP
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('dropoff')}
                className="hover:text-stone-600 transition-colors cursor-pointer"
              >
                Lokasi Drop-Off Real-Time
              </button>
              <a
                className="hover:text-stone-600 transition-colors"
                href={`https://wa.me/${import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918'}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Pusat Bantuan
              </a>
            </div>
          </footer>
        )}
      </main>

      {/* Conditional Floating Admin Button (ONLY visible if strict admin) */}
      {isStrictAdmin(authUser, profile) && (
        <div className="fixed bottom-6 right-6 z-50">
          <button
            type="button"
            onClick={() => navigate('/admin/dashboard')}
            className="inline-flex items-center space-x-2.5 px-4 py-2.5 rounded-full bg-stone-900 text-white border-2 border-stone-900 shadow-xl hover:scale-105 hover:bg-stone-800 transition-all cursor-pointer group"
            title="Akses Admin Panel Kukusyuk CampusFit"
          >
            <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
              <i className="fa-solid fa-shield-halved" />
            </span>
            <span className="text-xs font-bold tracking-wide">Admin Panel</span>
            <span className="text-[9px] bg-amber-400 text-stone-950 px-1.5 py-0.5 rounded font-black tracking-wider uppercase">
              KONTROL
            </span>
          </button>
        </div>
      )}

      {/* Terms Modal */}
      <TermsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        onAgree={() => setIsTermsModalOpen(false)}
      />
    </div>
  );
};
