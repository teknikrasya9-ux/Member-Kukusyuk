import React, { useState, useEffect } from 'react';
import { UserProfile, DropoffTracker, DropoffDelivery } from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';

interface DropoffTabProps {
  profile: UserProfile;
  trackers: DropoffTracker[];
  selectedCampusKey: string;
  onSelectSpotAndUpdateProfile: (tracker: DropoffTracker) => Promise<void>;
  onBackToOverview: () => void;
}

const DEFAULT_DELIVERIES: DropoffDelivery[] = [
  {
    id: 'del-today',
    user_id: 'default',
    delivery_date: new Date().toISOString(),
    day_title: 'Hari Ini',
    menu_name: 'Clean Protein Boost Jahe Madu',
    calories: 445,
    protein_g: 38,
    portions: 1,
    menu_image_url:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80',
    arrival_note: 'Estimasi Tiba: 11:50 WIB',
    pickup_note: 'Menunggu Kedatangan Kurir',
    courier_name: 'Mas Bagus (#03)',
    status: 'Sedang Jalan',
  },
  {
    id: 'del-1',
    user_id: 'default',
    delivery_date: new Date(Date.now() - 86400000).toISOString(),
    day_title: 'Rabu, 20 Nov',
    menu_name: 'Tahu Tempe Steam & Telur Omega',
    arrival_note: 'Tiba: 11:45 WIB di Resepsionis Lobi',
    pickup_note: 'Diambil Member (12:02 WIB)',
    courier_name: 'Mas Bagus',
    status: 'Selesai',
    proof_photo_url:
      'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
    pickup_instruction: 'Tersimpan rapi di meja resepsionis lobi utama bersama satpam bertugas.',
  },
  {
    id: 'del-2',
    user_id: 'default',
    delivery_date: new Date(Date.now() - 2 * 86400000).toISOString(),
    day_title: 'Selasa, 19 Nov',
    menu_name: 'Salmon Ponzu Steamed Bowl',
    arrival_note: 'Tiba: 11:52 WIB di Meja Lobi',
    pickup_note: 'Diambil Member (12:10 WIB)',
    courier_name: 'Mas Bagus',
    status: 'Selesai',
    proof_photo_url:
      'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=80',
    pickup_instruction: 'Dititipkan di loker drop-off Kukusyuk samping pintu masuk utama.',
  },
  {
    id: 'del-3',
    user_id: 'default',
    delivery_date: new Date(Date.now() - 3 * 86400000).toISOString(),
    day_title: 'Senin, 18 Nov',
    menu_name: 'Dada Ayam Herbal & Nasi Merah',
    arrival_note: 'Tiba: 11:48 WIB di Meja Lobi',
    pickup_note: 'Diambil Member (12:05 WIB)',
    courier_name: 'Mas Bagus',
    status: 'Selesai',
    proof_photo_url:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
    pickup_instruction: 'Sebutkan nama pemesan atau tunjukkan ID Card VIP ke satpam lobi.',
  },
];

export const DropoffTab: React.FC<DropoffTabProps> = ({
  profile,
  trackers,
  selectedCampusKey,
  onSelectSpotAndUpdateProfile,
  onBackToOverview,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [deliveries, setDeliveries] = useState<DropoffDelivery[]>(DEFAULT_DELIVERIES);
  const [proofModal, setProofModal] = useState<{
    title: string;
    photoUrl: string;
    instruction: string;
    spotLabel: string;
  } | null>(null);

  const activeTracker =
    trackers.find((t) => t.campus_key === selectedCampusKey) || trackers[0];

  useEffect(() => {
    const loadDeliveries = async () => {
      if (!profile.id) return;
      try {
        const { data } = await supabase
          .from('dropoff_deliveries')
          .select('*')
          .eq('user_id', profile.id)
          .order('delivery_date', { ascending: false })
          .limit(4);
        if (data && data.length > 0) {
          setDeliveries(data as DropoffDelivery[]);
        }
      } catch {
        // keep defaults
      }
    };
    loadDeliveries();
  }, [profile.id]);

  const currentStep = activeTracker?.current_step || 2;
  const progressPct = activeTracker?.progress_percent ?? 78;
  const thermalTemp = activeTracker?.thermal_temp_c ?? 68;
  const activeDelivery = deliveries[0] || DEFAULT_DELIVERIES[0];

  const openSpotProofModal = (customTitle?: string, photo?: string, instruction?: string) => {
    setProofModal({
      title: customTitle || `Foto Meja Drop-off ${activeTracker?.faculty_lobby || 'Lobi Fakultas'}`,
      photoUrl:
        photo ||
        activeTracker?.proof_photo_url ||
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
      instruction:
        instruction ||
        activeTracker?.pickup_instruction ||
        `Sebutkan nama “${profile.full_name}” atau tunjukkan notifikasi aplikasi ini ke Pak Satpam bertugas di lobi. Tidak ada biaya tambahan.`,
      spotLabel: activeTracker?.drop_spot_title || 'Pos Satpam Lobi Utama • Meja Drop-off',
    });
  };

  return (
    <div id="tab-dropoff" className="w-full flex flex-col gap-6 font-sans text-on-surface">
      {/* Top Action Breadcrumbs & Drop-off Spot Switcher */}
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
            06. Drop-off Lobi 12.00
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Batch Pulse */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary-container/30 text-on-secondary-container text-xs font-bold">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary"></span>
            </span>
            <span>Kloter Makan Siang: Tiba {activeTracker?.eta_window || '11.45 - 12.00 WIB'}</span>
          </div>

          {/* Location Dropdown Trigger */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-container-high text-on-surface hover:bg-surface-container-highest transition-colors text-xs cursor-pointer"
            >
              <span className="material-symbols-outlined text-primary text-[18px]">location_on</span>
              <span className="font-bold truncate max-w-[200px] sm:max-w-xs">
                {profile.faculty_lobby || activeTracker?.faculty_lobby || 'Lobi FISIP, Kampus B'}
              </span>
              <span className="material-symbols-outlined text-outline text-[16px]">expand_more</span>
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-surface-container-lowest rounded-xl shadow-xl p-2 z-30 border border-stone-200">
                <div className="text-[11px] font-bold uppercase tracking-wider text-outline px-2 py-1">
                  Pilih Titik Drop-off Kampus:
                </div>
                {trackers.map((t) => {
                  const isSelected = t.campus_key === activeTracker?.campus_key;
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
                        <span className="material-symbols-outlined text-primary text-[16px] shrink-0">check</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Page Title & Delivery Promises Banner */}
      <div className="flex flex-col gap-3 bg-surface-container-lowest p-6 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-primary-fixed/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-primary text-on-primary">
                VIP Lunch Delivery Priority
              </span>
              <span className="text-[11px] font-semibold text-outline">
                {activeTracker?.campus_label || profile.campus_name || 'UNAIR Kampus B Dharmawangsa'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
              Live Tracker Pengantaran Lobi
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant max-w-2xl mt-1">
              Pantau pesanan sehatmu yang diantar tepat waktu di jam istirahat kuliah tanpa repot bayar ongkir atau antre di gerbang kampus.
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end justify-center shrink-0">
            <span className="text-[11px] font-bold text-outline uppercase tracking-wider">Estimasi Siap Ambil</span>
            <span className="font-display text-3xl text-primary font-bold">
              {activeTracker?.eta_exact || '11:50'}{' '}
              <span className="text-sm font-normal text-on-surface-variant">WIB</span>
            </span>
            <span className="text-[11px] text-tertiary font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]">timer</span>{' '}
              {activeTracker?.eta_countdown_label || '±15 Menit Lagi Menuju Lobi'}
            </span>
          </div>
        </div>

        {/* 3 Quick Benefit Chips */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 z-10">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface">
            <span className="material-symbols-outlined text-primary text-[20px]">pace</span>
            <div className="flex flex-col">
              <span className="text-xs font-bold leading-tight">Target Waktu 12.00 WIB</span>
              <span className="text-[11px] text-outline">Tepat Lonceng Istirahat Selesai Kuliah</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface">
            <span className="material-symbols-outlined text-tertiary text-[20px]">heat</span>
            <div className="flex flex-col">
              <span className="text-xs font-bold leading-tight">Steamer Thermal Bag</span>
              <span className="text-[11px] text-outline">Hangat Terjaga Optimal 90 Menit</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-surface-container-low text-on-surface">
            <span className="material-symbols-outlined text-secondary text-[20px]">verified_user</span>
            <div className="flex flex-col">
              <span className="text-xs font-bold leading-tight">Jaminan Steril &amp; Higienis</span>
              <span className="text-[11px] text-outline">Seal Tamper-Proof Khusus Nama Mahasiswa</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Operational Grid (7 cols Left / 5 cols Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Stepper Timeline & Map (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">route</span>
                <h2 className="font-display text-lg font-bold text-on-surface">
                  Status Pengantaran Real-Time
                </h2>
              </div>
              <span className="text-[11px] bg-primary-fixed/30 text-on-primary-fixed font-bold px-3 py-1 rounded-full">
                {activeTracker?.batch_code || `#KL-0824 | Batch Siang ${activeTracker?.campus_label || 'UNAIR B'}`}
              </span>
            </div>

            {/* 4-Step Vertical Stepper */}
            <div className="relative pl-6 flex flex-col gap-5 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-surface-container-highest">
              {/* Step 1 */}
              <div className={`relative flex items-start gap-4 ${currentStep < 1 ? 'opacity-60' : ''}`}>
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
                      1. Sedang Dikukus &amp; Packing Higienis
                    </span>
                    <span className="text-[11px] text-primary font-bold">10:30 - 11:00 WIB</span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                    Menu <span className="font-semibold text-on-surface">{activeDelivery.menu_name}</span> selesai dimasak dan dipacking di wadah food-grade microwave-safe dengan segel anti-tumpah.
                  </p>
                  <div className="mt-2 flex items-center gap-1.5 text-primary text-[12px] font-semibold">
                    <span className="material-symbols-outlined text-[16px]">task_alt</span> Lolos QC Suhu 82°C Dapur Kukusyuk
                  </div>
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
                    currentStep === 2 ? 'bg-surface-container-lowest shadow-md border border-stone-200/70' : 'bg-surface-container-low'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold ${currentStep === 2 ? 'text-secondary' : 'text-on-surface'}`}>
                        2. Menuju Lobi Kampus
                      </span>
                      {currentStep === 2 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-secondary-container/40 text-on-secondary-container font-bold uppercase animate-bounce">
                          Dalam Perjalanan
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-secondary font-bold">11:25 WIB • Live</span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface mt-1">
                    Kurir sedang meluncur menuju {activeTracker?.faculty_lobby || 'Lobi Kampus'}. Estimasi tiba di pos drop-off 15 menit lagi.
                  </p>

                  {/* Live Progress Simulation Bar */}
                  {currentStep >= 2 && (
                    <div className="mt-3 flex flex-col gap-1.5">
                      <div className="flex justify-between text-[11px] text-on-surface-variant">
                        <span>Posisi: {activeTracker?.current_street || 'Jl. Kertajaya Indah'}</span>
                        <span className="font-bold text-secondary">{progressPct}% Perjalanan</span>
                      </div>
                      <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-secondary h-full rounded-full transition-all duration-700"
                          style={{ width: `${progressPct}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Step 3 */}
              <div className={`relative flex items-start gap-4 ${currentStep < 3 ? 'opacity-75' : ''}`}>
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
                    <span className="text-xs font-bold text-on-surface">3. Tiba di Lobi Fakultas</span>
                    <span className="text-[11px] text-outline font-semibold">
                      Estimasi {activeTracker?.eta_exact || '11.50'} WIB
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                    Makanan diletakkan di meja drop-off / pos resepsionis dengan label nama{' '}
                    <span className="font-semibold text-on-surface">
                      &ldquo;{profile.full_name} - {profile.member_code || '#MHS-SBY-8821'}&rdquo;
                    </span>
                    .
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className={`relative flex items-start gap-4 ${currentStep < 4 ? 'opacity-60' : ''}`}>
                <div
                  className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                    currentStep >= 4 ? 'bg-primary text-on-primary' : 'bg-surface-container-highest text-outline'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">done_all</span>
                </div>
                <div className="flex-1 bg-surface-container-low p-4 rounded-xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-on-surface">4. Selesai Diambil oleh Member</span>
                    <span className="text-[11px] text-outline font-semibold">Target 12.00 - 12.15 WIB</span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                    Konfirmasi nama ke satpam lobi atau tunjukkan ID Card VIP di aplikasi. Nikmati makan siang sehatmu selagi hangat!
                  </p>
                </div>
              </div>
            </div>

            {/* Thermal Guarantee Sensor Widget */}
            <div className="mt-2 flex flex-col sm:flex-row items-center justify-between gap-3 p-4 bg-primary-fixed/20 rounded-xl text-on-primary-fixed">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary shrink-0">
                  <span className="material-symbols-outlined text-[20px]">thermostat</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-primary-fixed">
                    Sensor Suhu Thermal Bag: {thermalTemp}°C
                  </span>
                  <span className="text-[12px] text-on-primary-fixed/80">
                    Penyimpanan tertutup kedap uap • Bebas kontaminasi debu jalanan
                  </span>
                </div>
              </div>
              <span className="px-3 py-1 bg-primary text-on-primary text-[11px] font-bold rounded-lg shrink-0">
                Kondisi: Optimal
              </span>
            </div>
          </div>

          {/* Titik Letak Pesanan (Drop Zone Spot) */}
          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm flex flex-col gap-2.5">
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">pin_drop</span>
                <span className="text-xs font-bold text-on-surface">Titik Letak Pesanan (Drop Zone Spot)</span>
              </div>
              <span className="text-[11px] text-outline font-semibold">
                {activeTracker?.faculty_lobby || 'UNAIR Kampus B - Gedung A FISIP'}
              </span>
            </div>
            <div
              className="w-full h-52 bg-cover bg-center rounded-xl relative overflow-hidden flex items-end p-3 shadow-inner bg-stone-200"
              style={{
                backgroundImage: `url('${
                  activeTracker?.map_image_url ||
                  'https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=1000&q=80'
                }')`,
              }}
            >
              <div className="bg-surface-container-lowest/95 backdrop-blur-md p-3 rounded-xl shadow-lg flex items-center gap-3 max-w-sm">
                <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">meeting_room</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-surface">
                    {activeTracker?.drop_spot_title || 'Meja Drop-off Satpam Lobi Utama'}
                  </span>
                  <span className="text-[11px] text-outline">
                    {activeTracker?.drop_spot_detail || 'Sisi kanan pintu masuk lift Gedung A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Courier Card & Mini Order Summary (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Courier Profile Card */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between pb-1">
              <h2 className="font-display text-lg font-bold text-on-surface">Kurir Resmi Kukusyuk</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-secondary-container/30 text-secondary text-[11px] font-bold flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px]">electric_moped</span> Armada Listrik
              </span>
            </div>

            <div className="flex items-center gap-4 p-3 bg-surface-container-low rounded-xl">
              <div className="relative">
                <div className="w-14 h-14 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center font-display text-xl font-bold shadow-sm">
                  {activeTracker?.courier_initials || 'MB'}
                </div>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-secondary flex items-center justify-center text-on-secondary shadow">
                  <span className="material-symbols-outlined text-[12px]">verified</span>
                </div>
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-display text-base font-bold text-on-surface truncate">
                    {activeTracker?.courier_name || 'Mas Bagus Prasetyo'}
                  </span>
                  <div className="flex items-center gap-0.5 text-amber-500 font-bold text-xs">
                    <span className="material-symbols-outlined text-[16px]">star</span>{' '}
                    {activeTracker?.courier_rating || 4.9}
                  </div>
                </div>
                <span className="text-xs text-on-surface-variant">
                  Dedicated Courier {activeTracker?.campus_label || 'Surabaya'}
                </span>
                <span className="text-[11px] text-outline mt-0.5">
                  {activeTracker?.courier_vehicle || 'Motor Listrik Kukusyuk #03 • Plat L 4219 KU'}
                </span>
              </div>
            </div>

            {/* Safe Drop-off Note */}
            <div className="p-4 bg-surface-container rounded-xl flex items-start gap-3">
              <span className="material-symbols-outlined text-primary text-[20px] shrink-0 mt-0.5">security</span>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-on-surface">Aman Ditinggal Selama Kuliah</span>
                <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                  Jika kamu masih ada sesi presentasi atau kelas sampai jam 12.30, kurir akan menitipkan box makanan di meja satpam lobi dengan label nama{' '}
                  <span className="font-semibold text-on-surface">{profile.full_name}</span> tetap aman terkunci.
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2.5 pt-1">
              <a
                href={`https://wa.me/${activeTracker?.courier_wa || waAdminNumber}?text=${encodeURIComponent(
                  `Halo ${activeTracker?.courier_name || 'Mas Bagus'}, saya ${profile.full_name} (VIP ${
                    profile.campus_name || 'Surabaya'
                  }), posisi drop-off di ${profile.faculty_lobby || activeTracker?.faculty_lobby} sudah sampai mana ya?`
                )}`}
                rel="noopener noreferrer"
                target="_blank"
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-on-primary text-xs sm:text-sm font-bold shadow-sm hover:opacity-95 transition-all"
              >
                <span className="material-symbols-outlined text-[20px]">chat</span>
                Chat Kurir via WhatsApp
              </a>

              <button
                type="button"
                onClick={() => openSpotProofModal()}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-surface-container-high text-on-surface text-xs sm:text-sm font-bold hover:bg-surface-container-highest transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px] text-tertiary">photo_camera</span>
                Lihat Foto Titik Drop-off Lobi
              </button>
            </div>

            <div className="pt-1 text-center">
              <p className="text-[11px] text-outline">
                Ada kendala pengantaran? Hubungi Koordinator Lapangan:{' '}
                <a
                  href={`https://wa.me/${waAdminNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-bold hover:underline"
                >
                  +{waAdminNumber}
                </a>
              </p>
            </div>
          </div>

          {/* Mini Order Summary Card */}
          <div className="bg-surface-container-lowest p-4 rounded-2xl shadow-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-surface-container-high overflow-hidden shrink-0">
                <img
                  src={
                    activeDelivery.menu_image_url ||
                    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80'
                  }
                  alt={activeDelivery.menu_name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-on-surface truncate">{activeDelivery.menu_name}</span>
                <span className="text-[11px] text-outline">
                  Kalori: {activeDelivery.calories || 445} kkal • Protein: {activeDelivery.protein_g || 38}g
                </span>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] bg-primary-fixed/40 text-on-primary-fixed font-bold shrink-0">
              {activeDelivery.portions || 1} Porsi
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Section: Weekly Drop-off History */}
      <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2">
          <div>
            <h2 className="font-display text-lg font-bold text-on-surface">Riwayat Pengantaran Minggu Ini</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Laporan ketepatan waktu drop-off lobi di {profile.campus_name || 'Surabaya'}
            </p>
          </div>
          <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-secondary-container/20 text-on-secondary-container self-start sm:self-auto">
            <span className="material-symbols-outlined text-secondary text-[24px]">verified</span>
            <div className="flex flex-col">
              <span className="text-[10px] text-outline font-bold uppercase tracking-wide">
                Ketepatan Waktu Drop-off
              </span>
              <span className="text-xs font-bold text-secondary">99.4% (Rata-rata 11:49 WIB)</span>
            </div>
          </div>
        </div>

        {/* 4-Card Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {deliveries.slice(0, 4).map((del) => {
            const isDone = del.status === 'Selesai';
            return (
              <div
                key={del.id}
                className={`p-4 rounded-xl flex flex-col justify-between gap-3 transition-shadow ${
                  isDone
                    ? 'bg-surface-container-low hover:shadow-md'
                    : 'bg-surface-container-lowest shadow-md border border-stone-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-on-surface">{del.day_title}</span>
                  {isDone ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-on-primary">
                      Selesai
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary-container text-on-secondary-container animate-pulse">
                      Sedang Jalan
                    </span>
                  )}
                </div>

                <div className="flex flex-col">
                  <span className="text-xs font-semibold text-on-surface line-clamp-1">{del.menu_name}</span>
                  <span
                    className={`text-[11px] mt-0.5 ${
                      isDone ? 'text-on-surface-variant' : 'text-secondary font-bold'
                    }`}
                  >
                    {del.arrival_note}
                  </span>
                  <span
                    className={`text-[11px] font-bold mt-1 flex items-center gap-1 ${
                      isDone ? 'text-primary' : 'text-outline'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[13px]">
                      {isDone ? 'check_circle' : 'pending'}
                    </span>
                    {del.pickup_note}
                  </span>
                </div>

                <div className="pt-2 flex items-center justify-between text-outline">
                  <span className="text-[11px]">Kurir: {del.courier_name}</span>
                  {isDone ? (
                    <button
                      type="button"
                      onClick={() =>
                        openSpotProofModal(
                          `Bukti Foto: ${del.day_title}`,
                          del.proof_photo_url,
                          del.pickup_instruction
                        )
                      }
                      className="text-[11px] font-bold text-primary hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">image</span> Bukti Foto
                    </button>
                  ) : (
                    <span className="text-[11px] text-secondary font-bold">Live Tracking Aktif</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Bukti Foto Drop-off Spot Lobi */}
      {proofModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/60 backdrop-blur-sm p-4">
          <div className="bg-surface-container-lowest rounded-2xl max-w-lg w-full p-6 shadow-2xl relative flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[24px]">verified</span>
                <h3 className="font-display text-lg font-bold text-on-surface">{proofModal.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setProofModal(null)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-outline hover:text-on-surface transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="w-full h-64 rounded-xl overflow-hidden bg-surface-container relative">
              <img src={proofModal.photoUrl} alt={proofModal.title} className="w-full h-full object-cover" />
              <div className="absolute bottom-2 left-2 bg-stone-950/80 text-white px-2.5 py-1 rounded-md text-[11px] font-mono">
                📍 {proofModal.spotLabel}
              </div>
            </div>

            <div className="text-on-surface-variant text-xs leading-relaxed">
              <p>
                <span className="font-bold text-on-surface">Instruksi Pengambilan:</span> {proofModal.instruction}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setProofModal(null)}
                className="px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
