import React, { useState, useEffect, useMemo } from 'react';
import {
  UserProfile,
  DropoffTracker,
  BatchPoOrder,
  VipTabId,
} from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';
import { useAutoLocationAndTime } from '../../hooks/useAutoLocationAndTime';

interface DropoffTabProps {
  profile: UserProfile;
  trackers: DropoffTracker[];
  selectedCampusKey: string;
  latestOrder?: BatchPoOrder | null;
  onSelectSpotAndUpdateProfile: (tracker: DropoffTracker) => Promise<void>;
  onSwitchTab?: (tab: VipTabId) => void;
  onBackToOverview: () => void;
}

const OFFICIAL_SINGLE_DRIVER = {
  name: 'Mas Bagus Prasetyo',
  initials: 'MB',
  rating: 4.9,
  roleLabel: 'Driver Resmi Tunggal Kukusyuk Surabaya',
  vehicle: 'Motor Listrik Kukusyuk #01 • Plat L 4219 KU',
};

function resolveGoogleMapsQuery(dropoffText?: string | null): string {
  const raw = (dropoffText || '').trim();
  const lower = raw.toLowerCase();

  if (lower.includes('fisip') && lower.includes('unair')) {
    return 'FISIP Universitas Airlangga Kampus B Dharmawangsa Surabaya';
  }
  if (lower.includes('feb') && lower.includes('unair')) {
    return 'Fakultas Ekonomi dan Bisnis Universitas Airlangga Kampus B Surabaya';
  }
  if (lower.includes('fib') && lower.includes('unair')) {
    return 'Fakultas Ilmu Budaya Universitas Airlangga Kampus B Surabaya';
  }
  if (lower.includes('its') || lower.includes('sukolilo')) {
    return 'Rektorat Institut Teknologi Sepuluh Nopember Sukolilo Surabaya';
  }
  if (lower.includes('upn') || lower.includes('rungkut')) {
    return 'Fakultas Ekonomi dan Bisnis UPN Veteran Jawa Timur Surabaya';
  }
  if (lower.includes('unesa')) {
    return 'Rektorat Universitas Negeri Surabaya Lidah Wetan Surabaya';
  }
  if (raw) {
    return `${raw}, Surabaya, Jawa Timur`;
  }
  return 'Universitas Airlangga Kampus B Surabaya';
}

interface RealtimeDeliveryComputation {
  step: 0 | 1 | 2 | 3 | 4;
  progressPct: number;
  headlineStatus: string;
  subStatus: string;
  etaCountdownText: string;
  thermalTempC: number;
}

function computeRealtimeDeliveryState(
  now: Date,
  order: BatchPoOrder | null,
  dropoffTarget: string
): RealtimeDeliveryComputation {
  if (!order) {
    return {
      step: 0,
      progressPct: 0,
      headlineStatus: 'Menunggu Pesanan Pelanggan',
      subStatus: 'Belum ada pesanan aktif yang dijadwalkan untuk pengantaran hari ini.',
      etaCountdownText: 'Aktif otomatis setelah memesan',
      thermalTempC: 0,
    };
  }

  const dbStatus = String(order.dropoff_status || '').toLowerCase();
  if (dbStatus.includes('selesai')) {
    return {
      step: 4,
      progressPct: 100,
      headlineStatus: 'Pesanan Selesai Diterima Pelanggan',
      subStatus: `Pesanan ${order.order_code} telah selesai diterima di ${dropoffTarget}.`,
      etaCountdownText: 'Pengantaran Selesai ✓',
      thermalTempC: 65,
    };
  }
  if (dbStatus.includes('terkirim')) {
    return {
      step: 3,
      progressPct: 100,
      headlineStatus: 'Pesanan Telah Tiba di Lokasi Drop-off',
      subStatus: `Pesanan ${order.order_code} sudah berada di ${dropoffTarget} dan siap diambil.`,
      etaCountdownText: 'Sudah Tiba di Lokasi ✓',
      thermalTempC: 67,
    };
  }

  const totalMinutes = now.getHours() * 60 + now.getMinutes();

  // Sebelum 09:30 WIB (570 menit) -> Menunggu jadwal masak pagi
  if (totalMinutes < 570) {
    const minsToCook = 570 - totalMinutes;
    const hrs = Math.floor(minsToCook / 60);
    const mins = minsToCook % 60;
    return {
      step: 1,
      progressPct: 18,
      headlineStatus: 'Pesanan Terjadwal • Persiapan Dapur Pagi',
      subStatus: `Pesanan ${order.order_code} sudah masuk antrean prioritas dapur. Proses kukus dimulai pukul 09:30 WIB.`,
      etaCountdownText:
        hrs > 0 ? `Mulai masak ${hrs}j ${mins}m lagi` : `Mulai masak ${mins} menit lagi`,
      thermalTempC: 72,
    };
  }

  // 09:30 - 11:14 WIB (570 s/d 674 menit) -> Tahap 1: Sedang Dikukus & Packing Higienis
  if (totalMinutes < 675) {
    const ratio = (totalMinutes - 570) / (675 - 570);
    const pct = Math.min(48, Math.max(22, Math.round(22 + ratio * 26)));
    const minsToDepart = 675 - totalMinutes;
    return {
      step: 1,
      progressPct: pct,
      headlineStatus: 'Sedang Dikukus & Packing Higienis',
      subStatus: `Dapur Kukusyuk sedang menyiapkan ${order.menu_summary} (${order.total_boxes} Boks) sebelum diserahkan ke driver.`,
      etaCountdownText: `Driver berangkat ±${minsToDepart} menit lagi`,
      thermalTempC: 76,
    };
  }

  // 11:15 - 11:49 WIB (675 s/d 709 menit) -> Tahap 2: Driver Menuju Lokasi Drop-off
  if (totalMinutes < 710) {
    const ratio = (totalMinutes - 675) / (710 - 675);
    const pct = Math.min(96, Math.max(52, Math.round(52 + ratio * 44)));
    const minsLeft = Math.max(1, 710 - totalMinutes);
    return {
      step: 2,
      progressPct: pct,
      headlineStatus: 'Driver Sedang Menuju Lokasi Drop-off',
      subStatus: `${OFFICIAL_SINGLE_DRIVER.name} sedang mengantar pesanan menuju ${dropoffTarget}.`,
      etaCountdownText: `±${minsLeft} Menit Lagi Tiba di Lobi`,
      thermalTempC: 69,
    };
  }

  // 11:50 - 12:29 WIB (710 s/d 749 menit) -> Tahap 3: Tiba di Lobi Fakultas
  if (totalMinutes < 750) {
    return {
      step: 3,
      progressPct: 100,
      headlineStatus: 'Tiba di Titik Drop-off Lobi',
      subStatus: `Pesanan atas nama ${order.dropoff_location || dropoffTarget} sudah siap diambil di meja drop-off lobi.`,
      etaCountdownText: 'Siap Diambil Sekarang ✓',
      thermalTempC: 67,
    };
  }

  // >= 12:30 WIB -> Tahap 4: Pengantaran Kloter Hari Ini Selesai
  return {
    step: 4,
    progressPct: 100,
    headlineStatus: 'Kloter Pengantaran Hari Ini Selesai',
    subStatus: `Siklus pengantaran siang (11:45 - 12:15 WIB) untuk pesanan ${order.order_code} telah selesai.`,
    etaCountdownText: 'Selesai Diantar Hari Ini ✓',
    thermalTempC: 66,
  };
}

export const DropoffTab: React.FC<DropoffTabProps> = ({
  profile,
  trackers,
  selectedCampusKey,
  latestOrder: latestOrderProp,
  onSelectSpotAndUpdateProfile,
  onSwitchTab,
  onBackToOverview,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  const [now, setNow] = useState<Date>(() => new Date());
  const [fetchedOrder, setFetchedOrder] = useState<BatchPoOrder | null>(null);
  const [isLoadingOrder, setIsLoadingOrder] = useState<boolean>(true);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const [mapMode, setMapMode] = useState<'dropoff' | 'user_gps'>('dropoff');

  const {
    locationLabel: detectedUserLocation,
    coordinates: userCoordinates,
    fullDateTimeText,
    exactTimeWithSeconds,
  } = useAutoLocationAndTime({ fallbackLocation: 'Surabaya' });

  // Sinkronisasi jam real-time setiap 1 detik
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Ambil pesanan aktif pelanggan & hapus data riwayat pengantaran lama di DB
  useEffect(() => {
    let mounted = true;
    const syncCustomerOrderAndPurgeHistory = async () => {
      if (!profile.id) {
        setIsLoadingOrder(false);
        return;
      }

      setIsLoadingOrder(true);
      try {
        // Hapus data riwayat pengantaran lama (dropoff_deliveries) sesuai spesifikasi
        try {
          await supabase.from('dropoff_deliveries').delete().eq('user_id', profile.id);
        } catch {
          // ignore if empty or restricted
        }

        const { data: orderRows } = await supabase
          .from('batch_po_orders')
          .select('*')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (mounted) {
          if (orderRows && orderRows.length > 0) {
            setFetchedOrder(orderRows[0] as BatchPoOrder);
          } else {
            setFetchedOrder(null);
          }
        }
      } catch {
        if (mounted) setFetchedOrder(null);
      } finally {
        if (mounted) setIsLoadingOrder(false);
      }
    };

    syncCustomerOrderAndPurgeHistory();
    return () => {
      mounted = false;
    };
  }, [profile.id, latestOrderProp?.id]);

  const activeOrder = latestOrderProp || fetchedOrder;
  const activeTracker =
    trackers.find((t) => t.campus_key === selectedCampusKey) || trackers[0] || null;

  // Lokasi drop-off berdasarkan pesanan pelanggan (NULL sebelum memesan)
  const customerDropoffLocation =
    activeOrder?.dropoff_location || profile.faculty_lobby || null;

  const displayDropoffLabel =
    customerDropoffLocation || 'Belum Ada Lokasi (Otomatis saat memesan)';

  const realtimeState = useMemo(
    () =>
      computeRealtimeDeliveryState(
        now,
        activeOrder,
        customerDropoffLocation || 'Lobi Kampus Tujuan'
      ),
    [now, activeOrder, customerDropoffLocation]
  );

  // Sinkronisasi Query Google Maps (Titik Drop-off Pesanan vs GPS Pengguna)
  const effectiveMapQuery = useMemo(() => {
    if (mapMode === 'user_gps') {
      if (userCoordinates) {
        return `${userCoordinates.latitude},${userCoordinates.longitude}`;
      }
      if (detectedUserLocation && !detectedUserLocation.toLowerCase().includes('mendeteksi')) {
        return `${detectedUserLocation}, Indonesia`;
      }
    }
    return resolveGoogleMapsQuery(customerDropoffLocation || activeTracker?.faculty_lobby);
  }, [mapMode, userCoordinates, detectedUserLocation, customerDropoffLocation, activeTracker?.faculty_lobby]);

  const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    effectiveMapQuery
  )}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  const googleMapsDirectUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    effectiveMapQuery
  )}`;

  const currentStep = realtimeState.step;

  return (
    <div id="tab-dropoff" className="w-full flex flex-col gap-6 font-sans text-on-surface">
      {/* Top Action Breadcrumbs & Real-Time Clock Sync Ribbon */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-2xl shadow-sm">
        <div className="flex flex-wrap items-center gap-2 text-on-surface-variant text-xs font-bold">
          <button
            type="button"
            onClick={onBackToOverview}
            className="hover:text-primary transition-colors cursor-pointer"
          >
            Portal Mahasiswa
          </button>
          <span className="text-outline-variant">/</span>
          <button
            type="button"
            onClick={onBackToOverview}
            className="hover:text-primary transition-colors cursor-pointer"
          >
            VIP Dashboard
          </button>
          <span className="text-outline-variant">/</span>
          <span className="text-primary font-bold bg-primary-fixed/40 px-2.5 py-0.5 rounded-full text-[11px]">
            06. Lokasi Drop-Off Real-Time
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Real-Time Sync Indicator */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary-container/30 text-on-secondary-container text-xs font-bold tabular-nums">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
            </span>
            <span>Sinkron Real-Time: {exactTimeWithSeconds}</span>
          </div>

          {/* Drop-off Spot Selector (only updates when user has order or chooses target) */}
          {activeOrder && trackers.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface hover:bg-surface-container-highest transition-colors text-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-primary text-[18px]">location_on</span>
                <span className="font-bold truncate max-w-[200px] sm:max-w-xs">
                  {displayDropoffLabel}
                </span>
                <span className="material-symbols-outlined text-outline text-[16px]">expand_more</span>
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-surface-container-lowest rounded-xl shadow-xl p-2 z-30 border border-stone-200">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-outline px-2 py-1">
                    Ubah Titik Drop-off Pesanan:
                  </div>
                  {trackers.map((t) => {
                    const isSelected = customerDropoffLocation === t.faculty_lobby;
                    return (
                      <button
                        key={t.campus_key}
                        type="button"
                        onClick={async () => {
                          setDropdownOpen(false);
                          await onSelectSpotAndUpdateProfile(t);
                        }}
                        className={`w-full text-left flex items-center justify-between p-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-primary-fixed/20 text-on-primary-fixed'
                            : 'hover:bg-surface-container text-on-surface'
                        }`}
                      >
                        <span className="truncate pr-2">{t.faculty_lobby}</span>
                        {isSelected && (
                          <span className="material-symbols-outlined text-primary text-[16px] shrink-0">
                            check
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Page Header & Real-Time Customer Status Summary */}
      <div className="flex flex-col gap-3 bg-surface-container-lowest p-6 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-primary-fixed/20 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 z-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-primary text-on-primary">
                {activeOrder ? `Order Aktif ${activeOrder.order_code}` : 'Menunggu Pesanan'}
              </span>
              <span className="text-[11px] font-semibold text-outline">{fullDateTimeText}</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
              {realtimeState.headlineStatus}
            </h1>
            <p className="text-xs sm:text-sm text-on-surface-variant max-w-2xl mt-1 leading-relaxed">
              {realtimeState.subStatus}
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end justify-center shrink-0 bg-surface-container-low px-4 py-3 rounded-xl">
            <span className="text-[10px] font-bold text-outline uppercase tracking-wider">
              Target Drop-off Siang
            </span>
            <span className="font-display text-2xl sm:text-3xl text-primary font-bold">
              11:50 <span className="text-xs font-normal text-on-surface-variant">WIB</span>
            </span>
            <span className="text-[11px] text-tertiary font-bold flex items-center gap-1 mt-0.5">
              <span className="material-symbols-outlined text-[14px]">schedule</span>
              {realtimeState.etaCountdownText}
            </span>
          </div>
        </div>
      </div>

      {/* Main Operational Grid (7 cols Left: Real-Time Tracker + Google Maps / 5 cols Right: Customer Order + Single Driver) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Real-Time Delivery Status + Interactive Google Maps */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Status Pengantaran Berdasarkan Data Pesanan Pelanggan */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-surface-container-high">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">route</span>
                <h2 className="font-display text-lg font-bold text-on-surface">
                  Status Pengantaran Pelanggan
                </h2>
              </div>
              <span
                className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                  activeOrder
                    ? 'bg-secondary-container text-on-secondary-container'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                {activeOrder ? `Sinkron Pesanan ${activeOrder.order_code}` : 'Belum Ada Pesanan'}
              </span>
            </div>

            {isLoadingOrder ? (
              <div className="py-10 text-center text-xs text-on-surface-variant">
                Memeriksa data pesanan aktif pelanggan...
              </div>
            ) : !activeOrder ? (
              /* Clean State Before Customer Places an Order */
              <div className="p-6 rounded-2xl bg-surface-container-low border border-dashed border-stone-300 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-surface-container-highest text-on-surface-variant flex items-center justify-center mx-auto">
                  <span className="material-symbols-outlined text-2xl">inventory_2</span>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-on-surface">
                    Belum Ada Pesanan Aktif atas Nama {profile.full_name}
                  </h3>
                  <p className="text-xs text-on-surface-variant max-w-md mx-auto mt-1 leading-relaxed">
                    Titik lobi drop-off saat ini masih kosong (<code className="font-mono">NULL</code>) dan akan otomatis terisi serta dilacak secara real-time segera setelah Anda menyelesaikan pemesanan menu di <strong>Batch PO Minggu Ini</strong>.
                  </p>
                </div>
                {onSwitchTab && (
                  <button
                    type="button"
                    onClick={() => onSwitchTab('batch-po')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold shadow-sm hover:bg-primary transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">shopping_bag</span>
                    Buat Pesanan Batch PO Sekarang
                  </button>
                )}
              </div>
            ) : (
              /* 4-Step Real-Time Synced Stepper Based on Customer Order & Current Time */
              <>
                <div className="relative pl-6 flex flex-col gap-4 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-surface-container-highest">
                  {/* Step 1 */}
                  <div className="relative flex items-start gap-4">
                    <div
                      className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                        currentStep > 1
                          ? 'bg-primary text-on-primary'
                          : currentStep === 1
                          ? 'bg-secondary-container text-on-secondary-container ring-4 ring-secondary-container/40 animate-pulse'
                          : 'bg-surface-container-highest text-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {currentStep > 1 ? 'check' : 'soup_kitchen'}
                      </span>
                    </div>
                    <div className="flex-1 bg-surface-container-low p-4 rounded-xl">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface">
                          1. Persiapan &amp; Kukus Higienis Dapur
                        </span>
                        <span className="text-[11px] text-primary font-bold">09:30 - 11:15 WIB</span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        Menu pesanan <span className="font-semibold text-on-surface">{activeOrder.menu_summary}</span> ({activeOrder.total_boxes} Boks) dikukus segar dan dikemas khusus untuk <strong>{profile.full_name}</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className={`relative flex items-start gap-4 ${currentStep < 2 ? 'opacity-70' : ''}`}>
                    <div
                      className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                        currentStep > 2
                          ? 'bg-primary text-on-primary'
                          : currentStep === 2
                          ? 'bg-secondary-container text-on-secondary-container ring-4 ring-secondary-container/40 animate-pulse'
                          : 'bg-surface-container-highest text-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {currentStep > 2 ? 'check' : 'moped'}
                      </span>
                    </div>
                    <div
                      className={`flex-1 p-4 rounded-xl ${
                        currentStep === 2
                          ? 'bg-surface-container-lowest shadow-md border border-stone-200/80'
                          : 'bg-surface-container-low'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-xs font-bold text-on-surface">
                          2. Pengantaran oleh {OFFICIAL_SINGLE_DRIVER.name}
                        </span>
                        <span className="text-[11px] text-secondary font-bold">11:15 - 11:50 WIB</span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        Driver menuju lokasi drop-off pelanggan: <strong>{customerDropoffLocation}</strong>.
                      </p>

                      <div className="mt-3 flex flex-col gap-1.5">
                        <div className="flex justify-between text-[11px] text-on-surface-variant">
                          <span>Progres Pengantaran Real-Time</span>
                          <span className="font-bold text-secondary">{realtimeState.progressPct}%</span>
                        </div>
                        <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-secondary h-full rounded-full transition-all duration-700"
                            style={{ width: `${realtimeState.progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className={`relative flex items-start gap-4 ${currentStep < 3 ? 'opacity-70' : ''}`}>
                    <div
                      className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                        currentStep > 3
                          ? 'bg-primary text-on-primary'
                          : currentStep === 3
                          ? 'bg-secondary-container text-on-secondary-container ring-4 ring-secondary-container/40 animate-pulse'
                          : 'bg-surface-container-highest text-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {currentStep > 3 ? 'check' : 'desk'}
                      </span>
                    </div>
                    <div className="flex-1 bg-surface-container-low p-4 rounded-xl">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface">3. Tiba di Lokasi Drop-off</span>
                        <span className="text-[11px] text-outline font-semibold">11:50 - 12:30 WIB</span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        Box makanan berlabel <strong>&ldquo;{profile.full_name} ({activeOrder.order_code})&rdquo;</strong> siap diambil di <strong>{customerDropoffLocation}</strong>.
                      </p>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className={`relative flex items-start gap-4 ${currentStep < 4 ? 'opacity-65' : ''}`}>
                    <div
                      className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                        currentStep >= 4
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-highest text-outline'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">done_all</span>
                    </div>
                    <div className="flex-1 bg-surface-container-low p-4 rounded-xl">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-on-surface">
                          4. Pengantaran Selesai Diterima
                        </span>
                        <span className="text-[11px] text-outline font-semibold">≥ 12:30 WIB</span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        Pesanan telah diserahterimakan di lokasi tujuan pelanggan.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Thermal Sensor Strip */}
                <div className="mt-1 flex flex-col sm:flex-row items-center justify-between gap-3 p-3.5 bg-primary-fixed/20 rounded-xl text-on-primary-fixed">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-on-primary shrink-0">
                      <span className="material-symbols-outlined text-[18px]">thermostat</span>
                    </div>
                    <div>
                      <span className="text-xs font-bold block">
                        Suhu Thermal Bag Driver: {realtimeState.thermalTempC}°C
                      </span>
                      <span className="text-[11px] opacity-80">
                        Segel higienis terjaga selama perjalanan ke {customerDropoffLocation}
                      </span>
                    </div>
                  </div>
                  <span className="px-3 py-1 bg-primary text-on-primary text-[11px] font-bold rounded-lg shrink-0">
                    Hangat Optimal
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Interactive Google Maps Sync Card */}
          <div className="bg-surface-container-lowest p-5 rounded-2xl shadow-sm flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">map</span>
                <div>
                  <h3 className="font-display text-base font-bold text-on-surface">
                    Peta Lokasi Drop-off (Google Maps)
                  </h3>
                  <p className="text-[11px] text-on-surface-variant truncate max-w-md">
                    Titik Peta: {effectiveMapQuery}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 bg-surface-container p-1 rounded-xl self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setMapMode('dropoff')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    mapMode === 'dropoff'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Titik Lobi Kampus
                </button>
                <button
                  type="button"
                  onClick={() => setMapMode('user_gps')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    mapMode === 'user_gps'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  Lokasi Saya (GPS)
                </button>
              </div>
            </div>

            <div className="w-full h-72 rounded-xl overflow-hidden border border-stone-200 bg-stone-100 relative">
              <iframe
                title="Peta Lokasi Drop-off Google Maps"
                src={googleMapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-on-surface-variant text-[11px] flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-primary">my_location</span>
                Lokasi perangkat Anda: <strong>{detectedUserLocation}</strong>
              </span>
              <a
                href={googleMapsDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-primary font-bold hover:underline"
              >
                <span>Buka Navigasi di Google Maps</span>
                <span className="material-symbols-outlined text-[15px]">open_in_new</span>
              </a>
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Single Dedicated Driver Card + Customer Order Data Card */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Single Dedicated Driver Card */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1">
              <h2 className="font-display text-lg font-bold text-on-surface">Driver Resmi Kukusyuk</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-container/30 text-secondary text-[11px] font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">electric_moped</span> 1 Driver Aktif
              </span>
            </div>

            <div className="flex items-center gap-4 p-3.5 bg-surface-container-low rounded-xl">
              <div className="relative">
                <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center font-display text-xl font-bold shadow-sm">
                  {OFFICIAL_SINGLE_DRIVER.initials}
                </div>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-secondary flex items-center justify-center text-white shadow">
                  <span className="material-symbols-outlined text-[12px]">verified</span>
                </div>
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-on-surface truncate">
                    {OFFICIAL_SINGLE_DRIVER.name}
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-500 font-bold text-xs">
                    <span className="material-symbols-outlined text-[16px]">star</span>{' '}
                    {OFFICIAL_SINGLE_DRIVER.rating}
                  </div>
                </div>
                <span className="text-xs text-on-surface-variant font-medium">
                  {OFFICIAL_SINGLE_DRIVER.roleLabel}
                </span>
                <span className="text-[11px] text-outline mt-0.5">
                  {OFFICIAL_SINGLE_DRIVER.vehicle}
                </span>
              </div>
            </div>

            <div className="p-4 bg-surface-container rounded-xl flex items-start gap-3">
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">
                security
              </span>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-on-surface">Prosedur Titip Lobi Aman</span>
                <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                  Driver meletakkan pesanan dengan segel nama <strong>{profile.full_name}</strong> di meja resepsionis / pos satpam lobi kampus sehingga aman diambil selesai kelas.
                </p>
              </div>
            </div>

            <a
              href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                `Halo ${OFFICIAL_SINGLE_DRIVER.name}, saya ${profile.full_name} (${
                  activeOrder ? `Order ${activeOrder.order_code}` : 'Member VIP'
                }), ingin konfirmasi pengantaran drop-off ke ${
                  customerDropoffLocation || 'lobi kampus'
                }.`
              )}`}
              rel="noopener noreferrer"
              target="_blank"
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-bold shadow-sm hover:opacity-95 transition-all"
            >
              <span className="material-symbols-outlined text-[20px]">chat</span>
              Hubungi Driver ({OFFICIAL_SINGLE_DRIVER.name}) via WhatsApp
            </a>
          </div>

          {/* Data Pelanggan & Ringkasan Pesanan Aktif */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col gap-3.5">
            <div className="flex items-center justify-between border-b border-surface-container-high pb-2.5">
              <span className="font-display text-base font-bold text-on-surface">
                Data Pengantaran Pelanggan
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                {profile.member_code || '#VIP-MEMBER'}
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-3">
                <span className="text-on-surface-variant">Nama Penerima:</span>
                <span className="font-bold text-on-surface text-right">{profile.full_name}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-on-surface-variant">Kontak Pelanggan:</span>
                <span className="font-semibold text-on-surface text-right">
                  {profile.whatsapp || profile.phone_number || profile.email || '-'}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-on-surface-variant">Titik Drop-off:</span>
                <span className="font-bold text-primary text-right">
                  {customerDropoffLocation || 'NULL (Belum Memesan)'}
                </span>
              </div>
              <div className="flex justify-between gap-3 pt-2 border-t border-surface-container">
                <span className="text-on-surface-variant">Pesanan Aktif:</span>
                <span className="font-bold text-on-surface text-right">
                  {activeOrder
                    ? `${activeOrder.menu_summary} (${activeOrder.total_boxes} Boks)`
                    : 'Belum ada pesanan'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
