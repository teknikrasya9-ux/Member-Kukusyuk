import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isStrictAdmin } from '../lib/supabaseClient';
import {
  UserProfile,
  VipTabId,
  BatchPoMenu,
  BatchPoBooking,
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
import { DetailTabs } from '../components/vip/DetailTabs';
import { GratisOngkirTab } from '../components/vip/GratisOngkirTab';
import { AsistenAiTab } from '../components/vip/AsistenAiTab';
import { KodePromoTab } from '../components/vip/KodePromoTab';
import { BatchPoTab } from '../components/vip/BatchPoTab';
import { EbookKosTab } from '../components/vip/EbookKosTab';
import { DropoffTab } from '../components/vip/DropoffTab';
import { BrainFoodTab } from '../components/vip/BrainFoodTab';
import { MealTrackerTab } from '../components/vip/MealTrackerTab';
import { TermsModal } from '../components/TermsModal';

const DEFAULT_BATCH_MENU: BatchPoMenu = {
  id: 'batch-minggu-3',
  batch_label: 'Batch Minggu Ke-3',
  period_label: 'Periode: 20 - 24 Nov',
  closes_at: 'Tutup: Besok 21.00',
  title: 'Clean Protein Boost: Dada Ayam Kukus Herbal Jahe & Ubi Madu',
  description:
    'Porsi tinggi serat dan protein tanpa minyak berlebih, dikemas dalam eco container higienis siap santap di kampus.',
  image_url:
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
  total_quota: 50,
  booked_quota: 38,
  is_active: true,
};

const DEFAULT_TRACKERS: DropoffTracker[] = [
  {
    id: 'tr-unair-fisip',
    campus_key: 'unair-b',
    campus_label: 'UNAIR B',
    faculty_lobby: 'Lobi FISIP, Kampus B',
    eta_window: '11.45 - 12.00 WIB',
    eta_exact: '11:50',
    eta_countdown_label: '±15 Menit Lagi Menuju Lobi',
    delivery_time_badge: 'Hari Ini 11:45',
    batch_code: '#KL-0824 | Batch Siang UNAIR B',
    current_step: 2,
    progress_percent: 78,
    current_street: 'Jl. Kertajaya Indah',
    thermal_temp_c: 68,
    drop_spot_title: 'Meja Drop-off Satpam Lobi Utama',
    drop_spot_detail: 'Sisi kanan pintu masuk lift Gedung A FISIP',
    courier_name: 'Mas Bagus Prasetyo',
    courier_initials: 'MB',
    courier_rating: 4.9,
    courier_vehicle: 'Motor Listrik Kukusyuk #03 • Plat L 4219 KU',
    courier_wa: '6285640743918',
    is_active: true,
  },
  {
    id: 'tr-unair-feb',
    campus_key: 'unair-feb',
    campus_label: 'FEB UNAIR B',
    faculty_lobby: 'Lobi FEB, Kampus B',
    eta_window: '11.45 - 12.00 WIB',
    eta_exact: '11:52',
    eta_countdown_label: '±18 Menit Lagi Menuju Lobi',
    delivery_time_badge: 'Hari Ini 11:52',
    batch_code: '#KL-0824 | Batch Siang UNAIR B',
    current_step: 2,
    progress_percent: 72,
    current_street: 'Jl. Dharmawangsa',
    thermal_temp_c: 69,
    drop_spot_title: 'Lobi Hall Utama FEB Dharmawangsa',
    drop_spot_detail: 'Meja resepsionis sebelah kiri pintu kaca utama',
    courier_name: 'Mas Bagus Prasetyo',
    courier_initials: 'MB',
    courier_rating: 4.9,
    courier_vehicle: 'Motor Listrik Kukusyuk #03 • Plat L 4219 KU',
    courier_wa: '6285640743918',
    is_active: true,
  },
  {
    id: 'tr-unair-fib',
    campus_key: 'unair-fib',
    campus_label: 'FIB UNAIR B',
    faculty_lobby: 'Lobi FIB, Kampus B',
    eta_window: '11.45 - 12.00 WIB',
    eta_exact: '11:55',
    eta_countdown_label: '±20 Menit Lagi Menuju Lobi',
    delivery_time_badge: 'Hari Ini 11:55',
    batch_code: '#KL-0824 | Batch Siang UNAIR B',
    current_step: 2,
    progress_percent: 65,
    current_street: 'Jl. Airlangga',
    thermal_temp_c: 68,
    drop_spot_title: 'Gazebo & Lobi FIB Kampus B',
    drop_spot_detail: 'Meja informasi lobi depan FIB',
    courier_name: 'Mas Dimas',
    courier_initials: 'MD',
    courier_rating: 4.9,
    courier_vehicle: 'Motor Listrik Kukusyuk #05 • Plat L 5102 KU',
    courier_wa: '6285640743918',
    is_active: true,
  },
  {
    id: 'tr-upn',
    campus_key: 'upn',
    campus_label: 'UPN Rungkut',
    faculty_lobby: 'Lobi FEB, UPN Veteran Jatim',
    eta_window: '11.35 - 12.05 WIB',
    eta_exact: '11:48',
    eta_countdown_label: '±14 Menit Lagi Menuju Lobi',
    delivery_time_badge: 'Hari Ini 11:48',
    batch_code: '#KL-0825 | Batch Siang Rungkut',
    current_step: 3,
    progress_percent: 92,
    current_street: 'Jl. Rungkut Madya',
    thermal_temp_c: 70,
    drop_spot_title: 'Pos Satpam Lobi FEB UPN Veteran Jatim',
    drop_spot_detail: 'Meja drop-off sebelah kanan pintu utama FEB',
    courier_name: 'Mas Rizky',
    courier_initials: 'MR',
    courier_rating: 4.9,
    courier_vehicle: 'Motor Listrik Kukusyuk #07 • Plat L 6318 KU',
    courier_wa: '6285640743918',
    is_active: true,
  },
];

const DEFAULT_PROMO_CODES: VipPromoCode[] = [
  {
    id: 'p-freeongkir',
    code: 'FREEONGKIRSBY',
    title: 'FASILITAS 01 • UNLIMITED ONGKIR',
    description: 'Potongan ongkir 100% s/d Rp 18.000 radius 15 km seluruh Surabaya',
    discount_amount: 18000,
    badge_label: 'Unlimited Ongkir',
    valid_until: 'Selama VIP Aktif',
    is_vip_only: true,
    is_active: true,
  },
  {
    id: 'p-viphemat10',
    code: 'VIPHEMAT10',
    title: 'Voucher 1 • Potongan Langsung',
    description: 'Potongan Rp 10.000 untuk minimal pembelian 2 box kukus sehat',
    discount_amount: 10000,
    badge_label: 'Diskon Rp 10.000',
    valid_until: '31 Des 2026',
    is_vip_only: true,
    is_active: true,
  },
  {
    id: 'p-kosbareng',
    code: 'VIPKOSBARENG',
    title: 'Voucher 2 • Patungan Kos',
    description: 'Potongan Rp 25.000 untuk pesanan bundling 5 box bareng teman kos/jurusan',
    discount_amount: 25000,
    badge_label: 'Diskon Rp 25.000',
    valid_until: '31 Des 2026',
    is_vip_only: true,
    is_active: true,
  },
];

const DEFAULT_EBOOK: EbookItem = {
  id: 'ebook-hack-kos',
  title: 'E-Book: Hack Makanan Kos — Panduan Resep Hemat, Sehat & Praktis',
  description:
    'Panduan lengkap 50+ trik masak kukus modal rice cooker kecil di kamar kos. Hemat budget bulanan mahasiswa, anti kolesterol, dan kaya protein hewani & nabati.',
  version_label: 'PDF Version 2.4',
  file_size_label: '4.2 MB',
  pages_count: 68,
  cover_url:
    'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80',
  storage_path: 'hack-makanan-kos-v2.pdf',
  chapters: [
    { number: 1, title: 'Belanja Pasar Tradisional Surabaya Hemat Rp 50rb/minggu', icon_color: 'emerald' },
    { number: 2, title: '15 Resep Kukus Dada Ayam Anti Kering & Hambar', icon_color: 'amber' },
    { number: 3, title: 'Food Prep Awet 5 Hari Tanpa Kulkas Kos Rusak', icon_color: 'emerald' },
    { number: 4, title: 'Rahasia Kalori Mahasiswa Sibuk Skripsi & Magang', icon_color: 'amber' },
  ],
};

export const VipDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<VipTabId>('overview');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // User & Portal Data State
  const [profile, setProfile] = useState<UserProfile>({
    id: '',
    full_name: 'Member VIP',
    email: '',
    membership_status: 'active',
    vip_plan_label: 'Paket 50K',
    member_code: '#MHS-SBY-8821',
    campus_name: 'UNAIR Kampus B',
    faculty_lobby: 'Lobi FEB, UPN Veteran Jatim',
    vip_month_count: 2,
    role: 'member',
    daily_calorie_target: 1800,
    reminder_lunch_enabled: true,
    reminder_hydration_enabled: true,
    reminder_weekly_report: true,
  });

  const [batchMenu, setBatchMenu] = useState<BatchPoMenu>(DEFAULT_BATCH_MENU);
  const [batchBookings, setBatchBookings] = useState<BatchPoBooking[]>([]);
  const [trackers, setTrackers] = useState<DropoffTracker[]>(DEFAULT_TRACKERS);
  const [selectedCampusKey, setSelectedCampusKey] = useState<string>('unair-b');
  const [brainFoodClaim, setBrainFoodClaim] = useState<BrainFoodClaim | null>(null);
  const [promoCodes, setPromoCodes] = useState<VipPromoCode[]>(DEFAULT_PROMO_CODES);
  const [voucherUsages, setVoucherUsages] = useState<VoucherUsage[]>([]);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [ebook, setEbook] = useState<EbookItem>(DEFAULT_EBOOK);

  // Action Loading States
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [modalPkg, setModalPkg] = useState<{ name: 'Diet' | 'Balance' | 'Bulking'; price: number }>({
    name: 'Balance',
    price: 27000,
  });
  const [modalQty, setModalQty] = useState(1);
  const [modalCampus, setModalCampus] = useState('UNAIR Kampus B • Lobi FISIP');
  const [modalNotes, setModalNotes] = useState('');
  const [isBookingLoading, setIsBookingLoading] = useState(false);

  const [isVoucherHistoryOpen, setIsVoucherHistoryOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isClaimingBrainFood, setIsClaimingBrainFood] = useState(false);
  const [isDownloadingEbook, setIsDownloadingEbook] = useState(false);
  const [isLoggingNutrition, setIsLoggingNutrition] = useState(false);
  const [authUser, setAuthUser] = useState<{ email?: string | null } | null>(null);
  const [prefilledAiPrompt, setPrefilledAiPrompt] = useState<string | null>(null);
  const [preselectedBatchPkg, setPreselectedBatchPkg] = useState<'Diet' | 'Balance' | 'Bulking'>('Balance');
  const [carriedPromoCode, setCarriedPromoCode] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('promo')?.toUpperCase() || null;
    } catch {
      return null;
    }
  });

  // Toast State (Replaces native alert())
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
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

        // 1. Load Profile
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
          campus_name: prof?.campus_name || meta.campus_name || 'UNAIR Kampus B',
          faculty_lobby: prof?.faculty_lobby || meta.faculty_lobby || 'Lobi FEB, UPN Veteran Jatim',
          member_code: prof?.member_code || '#MHS-SBY-8821',
          membership_status: prof?.membership_status || 'active',
          vip_plan_label: prof?.vip_plan_label || 'Paket 50K',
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
          activity_level: prof?.activity_level || 'Aktif + Gym 3x/mgg',
          nim: prof?.nim || '042111333045',
          pass_identifier: prof?.pass_identifier || 'PASS-SBY-VIP-88219',
          whatsapp: prof?.whatsapp || prof?.phone_number || meta.phone_number || null,
          reminder_lunch_enabled: prof?.reminder_lunch_enabled ?? true,
          reminder_hydration_enabled: prof?.reminder_hydration_enabled ?? true,
          reminder_weekly_report: prof?.reminder_weekly_report ?? true,
        };
        setProfile(loadedProfile);
        if (loadedProfile.faculty_lobby) {
          setModalCampus(loadedProfile.faculty_lobby);
        }

        // 2. Load active Batch PO Menu
        try {
          const { data: menus } = await supabase
            .from('batch_po_menus')
            .select('*')
            .eq('is_active', true)
            .limit(1);
          if (menus && menus.length > 0) {
            setBatchMenu(menus[0] as BatchPoMenu);
          }
        } catch {
          // keep default
        }

        // 3. Load User's Batch PO Bookings
        try {
          const { data: bookings } = await supabase
            .from('batch_po_bookings')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
          if (bookings && bookings.length > 0) {
            setBatchBookings(bookings as BatchPoBooking[]);
          }
        } catch {
          // ignore
        }

        // 4. Load Drop-off Trackers
        try {
          const { data: trackerList } = await supabase
            .from('dropoff_trackers')
            .select('*')
            .eq('is_active', true);
          if (trackerList && trackerList.length > 0) {
            setTrackers(trackerList as DropoffTracker[]);
            setSelectedCampusKey(trackerList[0].campus_key);
          }
        } catch {
          // keep default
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

        // 6. Load VIP Promo Codes
        try {
          const { data: promos } = await supabase
            .from('promo_codes')
            .select('*')
            .eq('is_vip_only', true);
          if (promos && promos.length > 0) {
            setPromoCodes(promos as VipPromoCode[]);
          }
        } catch {
          // keep default
        }

        // 7. Load Voucher Usages
        try {
          const { data: usages } = await supabase
            .from('voucher_usages')
            .select('*')
            .eq('user_id', user.id)
            .order('used_at', { ascending: false });
          if (usages && usages.length > 0) {
            setVoucherUsages(usages as VoucherUsage[]);
          }
        } catch {
          // ignore
        }

        // 8. Load Nutrition Logs (last 7 days)
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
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

  // Handlers
  const handleCopyPromo = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Kode ${code} berhasil disalin ke clipboard!`, 'success');
    } catch {
      showToast(`Salin kode: ${code}`, 'info');
    }
  };

  const handleBookBatchSlot = async (payload: {
    packageName: 'Diet' | 'Balance' | 'Bulking';
    packagePrice: number;
    quantity: number;
    campusLocation: string;
    notes: string;
  }) => {
    setIsBookingLoading(true);
    try {
      const { data, error } = await supabase.rpc('book_batch_po_slot', {
        p_batch_id: batchMenu.id,
        p_batch_label: batchMenu.batch_label,
        p_menu_title: batchMenu.title,
        p_package_name: payload.packageName,
        p_package_price: payload.packagePrice,
        p_quantity: payload.quantity,
        p_campus_location: payload.campusLocation,
        p_notes: payload.notes,
      });

      if (error) throw error;

      // Update local quota & bookings list
      setBatchMenu((prev) => ({
        ...prev,
        booked_quota: Math.min(prev.total_quota, prev.booked_quota + payload.quantity),
      }));

      const newBooking: BatchPoBooking = data?.booking || {
        id: 'PO-' + Math.floor(10000 + Math.random() * 90000),
        user_id: profile.id,
        batch_id: batchMenu.id,
        batch_label: batchMenu.batch_label,
        menu_title: batchMenu.title,
        package_name: payload.packageName,
        package_price: payload.packagePrice,
        quantity: payload.quantity,
        campus_location: payload.campusLocation,
        notes: payload.notes,
        status: 'confirmed',
        created_at: new Date().toISOString(),
      };
      setBatchBookings((prev) => [newBooking, ...prev]);
      setIsBookingModalOpen(false);
      showToast(
        `Slot Batch PO (${payload.quantity}x Paket ${payload.packageName}) berhasil dikunci!`,
        'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Gagal melakukan booking slot PO.', 'error');
    } finally {
      setIsBookingLoading(false);
    }
  };

  const handleClaimBrainFood = async () => {
    setIsClaimingBrainFood(true);
    try {
      const { data, error } = await supabase.rpc('claim_monthly_brain_food');
      if (error) throw error;

      const now = new Date();
      const claimMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      setBrainFoodClaim(
        data?.claim || {
          id: 'BF-' + Date.now(),
          user_id: profile.id,
          claim_month: claimMonth,
          item_name: 'Omega-3 Brain Food Trail Mix',
          status: 'claimed',
          claimed_at: now.toISOString(),
        }
      );
      showToast('Bonus Brain Food bulan ini berhasil diklaim! Akan diselipkan di box PO Anda.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Gagal mengklaim bonus Brain Food.', 'error');
    } finally {
      setIsClaimingBrainFood(false);
    }
  };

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
      showToast('Profil nutrisi & target kalori berhasil disimpan!', 'success');
    } catch {
      showToast('Target nutrisi diperbarui secara lokal.', 'info');
    }
  };

  const handleDownloadEbook = async () => {
    setIsDownloadingEbook(true);
    try {
      const { data, error } = await supabase.storage
        .from('vip-ebooks')
        .createSignedUrl(ebook.storage_path || 'hack-makanan-kos-v2.pdf', 300);

      if (!error && data?.signedUrl) {
        window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
        showToast('Membuka PDF E-Book Hack Makanan Kos...', 'success');
      } else {
        showToast('E-Book siap diunduh melalui portal member VIP.', 'info');
      }
    } catch {
      showToast('E-Book siap diunduh.', 'info');
    } finally {
      setIsDownloadingEbook(false);
    }
  };

  const handleLogNutrition = async (payload: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fiber_g: number;
    meal_note: string;
  }) => {
    setIsLoggingNutrition(true);
    const todayStr = new Date().toISOString().split('T')[0];
    const newEntry: NutritionLog = {
      id: 'log-' + Date.now(),
      user_id: profile.id,
      log_date: todayStr,
      ...payload,
    };

    try {
      await supabase.from('nutrition_logs').upsert({
        user_id: profile.id,
        log_date: todayStr,
        calories: payload.calories,
        protein_g: payload.protein_g,
        carbs_g: payload.carbs_g,
        fiber_g: payload.fiber_g,
        meal_note: payload.meal_note,
      });

      setNutritionLogs((prev) => {
        const filtered = prev.filter((l) => l.log_date !== todayStr);
        return [newEntry, ...filtered];
      });
      showToast('Log kalori & makronutrisi hari ini berhasil disimpan!', 'success');
    } catch {
      setNutritionLogs((prev) => [newEntry, ...prev]);
      showToast('Log kalori hari ini disimpan!', 'success');
    } finally {
      setIsLoggingNutrition(false);
    }
  };

  const activeTracker = trackers.find((t) => t.campus_key === selectedCampusKey) || trackers[0];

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
            ></i>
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
      <main className="lg:ml-[280px] flex-1 min-h-screen px-4 sm:px-6 lg:px-8 py-7 overflow-x-hidden flex flex-col justify-between">
        <div>
          {/* Top Navigation Bar */}
          <TopBarVip
            profile={profile}
            authUser={authUser}
            activeTracker={activeTracker}
            onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
            onOpenNotifications={() =>
              showToast('Semua fasilitas VIP aktif. Batch Minggu Ke-3 terbuka untuk booking!', 'info')
            }
          />

          {/* Dynamic Content Hub */}
          <div id="vip-content-hub">
            {activeTab === 'overview' ? (
              <OverviewTab
                profile={profile}
                batchMenu={batchMenu}
                trackers={trackers}
                selectedCampusKey={selectedCampusKey}
                onSelectCampus={setSelectedCampusKey}
                brainFoodClaim={brainFoodClaim}
                isClaimingBrainFood={isClaimingBrainFood}
                onClaimBrainFood={handleClaimBrainFood}
                onOpenBookingModal={() => setIsBookingModalOpen(true)}
                onSwitchTab={setActiveTab}
                promoCodes={promoCodes}
                onCopyPromo={handleCopyPromo}
                onOpenVoucherHistory={() => setIsVoucherHistoryOpen(true)}
                nutritionLogs={nutritionLogs}
                ebook={ebook}
                onDownloadEbook={handleDownloadEbook}
                isDownloadingEbook={isDownloadingEbook}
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
                onOrderBatchPo={(pkg) => {
                  setPreselectedBatchPkg(pkg);
                  setActiveTab('batch-po');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBackToOverview={() => setActiveTab('overview')}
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
                  setBatchMenu((prev) => ({ ...prev, booked_quota: newBooked }))
                }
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
                onSelectSpotAndUpdateProfile={async (tracker) => {
                  setSelectedCampusKey(tracker.campus_key);
                  await handleUpdateProfile({ faculty_lobby: tracker.faculty_lobby });
                  showToast(`Titik drop-off diubah ke ${tracker.faculty_lobby}`, 'success');
                }}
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
            ) : activeTab === 'tracker' ? (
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
            ) : (
              <DetailTabs
                activeTab={activeTab}
                profile={profile}
                onBackToOverview={() => setActiveTab('overview')}
                onCopyPromo={handleCopyPromo}
                promoCodes={promoCodes}
                voucherUsages={voucherUsages}
                onToggleReminder={handleToggleReminder}
                batchMenu={batchMenu}
                batchBookings={batchBookings}
                onSubmitBatchBooking={handleBookBatchSlot}
                isBookingLoading={isBookingLoading}
                ebook={ebook}
                onDownloadEbook={handleDownloadEbook}
                isDownloadingEbook={isDownloadingEbook}
                trackers={trackers}
                selectedCampusKey={selectedCampusKey}
                onSelectCampus={setSelectedCampusKey}
                brainFoodClaim={brainFoodClaim}
                onClaimBrainFood={handleClaimBrainFood}
                isClaimingBrainFood={isClaimingBrainFood}
                nutritionLogs={nutritionLogs}
                onLogNutrition={handleLogNutrition}
                isLoggingNutrition={isLoggingNutrition}
                preselectedBatchPkg={preselectedBatchPkg}
              />
            )}
          </div>
        </div>

        {/* Footer */}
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
              Jadwal Pengantaran Kampus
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
              <i className="fa-solid fa-shield-halved"></i>
            </span>
            <span className="text-xs font-bold tracking-wide">Admin Panel</span>
            <span className="text-[9px] bg-amber-400 text-stone-950 px-1.5 py-0.5 rounded font-black tracking-wider uppercase">
              KONTROL
            </span>
          </button>
        </div>
      )}

      {/* Modal: Booking Batch PO Slot */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2.5 py-0.5 rounded-full">
                  Early Access VIP
                </span>
                <h3 className="text-lg font-extrabold text-stone-900 mt-1">Booking Slot Batch PO</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsBookingModalOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 cursor-pointer"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-stone-700">Pilih Paket Nutrisi:</label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { name: 'Diet', price: 20000 },
                    { name: 'Balance', price: 27000 },
                    { name: 'Bulking', price: 33000 },
                  ] as const
                ).map((pkg) => {
                  const isSel = modalPkg.name === pkg.name;
                  return (
                    <button
                      key={pkg.name}
                      type="button"
                      onClick={() => setModalPkg(pkg)}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer transition ${
                        isSel
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <div className="text-xs font-bold">{pkg.name}</div>
                      <div className={`text-[11px] font-extrabold ${isSel ? 'text-amber-400' : 'text-emerald-700'}`}>
                        Rp {(pkg.price / 1000).toFixed(0)}rb
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Jumlah Box</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={modalQty}
                  onChange={(e) => setModalQty(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-bold text-stone-900"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">Total Estimasi</label>
                <div className="w-full rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-extrabold text-emerald-800">
                  Rp {(modalPkg.price * modalQty).toLocaleString('id-ID')}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Lokasi Kampus / Lobi</label>
              <select
                value={modalCampus}
                onChange={(e) => setModalCampus(e.target.value)}
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-900"
              >
                <option value="UNAIR Kampus B • Lobi FISIP">UNAIR Kampus B • Lobi FISIP</option>
                <option value="ITS Sukolilo • Gedung Pusat">ITS Sukolilo • Gedung Pusat</option>
                <option value="UPN Veteran Jatim • Lobi FEB">UPN Veteran Jatim • Lobi FEB</option>
                <option value="UNESA Lidah Wetan • Rektorat">UNESA Lidah Wetan • Rektorat</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">Catatan (Opsional)</label>
              <input
                type="text"
                value={modalNotes}
                onChange={(e) => setModalNotes(e.target.value)}
                placeholder="Misal: Sambal dipisah / ekstra brokoli"
                className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-900"
              />
            </div>

            <button
              type="button"
              disabled={isBookingLoading}
              onClick={() =>
                handleBookBatchSlot({
                  packageName: modalPkg.name,
                  packagePrice: modalPkg.price,
                  quantity: modalQty,
                  campusLocation: modalCampus,
                  notes: modalNotes,
                })
              }
              className="w-full bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-bold text-xs py-3 rounded-xl shadow-lg cursor-pointer"
            >
              {isBookingLoading ? 'Menyimpan Booking...' : 'Konfirmasi Booking Slot VIP'}
            </button>
          </div>
        </div>
      )}

      {/* Modal: Riwayat Penggunaan Voucher */}
      {isVoucherHistoryOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-stone-900">Riwayat Penggunaan Voucher</h3>
              <button
                type="button"
                onClick={() => setIsVoucherHistoryOpen(false)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center text-stone-600 cursor-pointer"
              >
                <i className="fa-solid fa-xmark text-sm"></i>
              </button>
            </div>
            {voucherUsages.length === 0 ? (
              <div className="p-6 text-center bg-stone-50 rounded-2xl border border-stone-200 text-xs text-stone-500">
                <i className="fa-solid fa-ticket text-2xl text-amber-500 mb-2 block"></i>
                Belum ada riwayat penggunaan voucher. Salin kode <strong>FREEONGKIRSBY</strong> atau{' '}
                <strong>VIPHEMAT10</strong> saat memesan!
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {voucherUsages.map((u) => (
                  <div key={u.id} className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                    <div className="flex justify-between font-bold text-stone-900">
                      <span className="font-mono text-emerald-700">{u.promo_code}</span>
                      <span className="text-emerald-600">
                        Hemat Rp {u.saved_amount.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="text-[11px] text-stone-500 mt-0.5">{u.order_description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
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
