import React from 'react';
import {
  UserProfile,
  VipTabId,
  BatchPoMenu,
  DropoffTracker,
  BrainFoodClaim,
  VipPromoCode,
  NutritionLog,
  EbookItem,
} from '../../types/vip';

interface OverviewTabProps {
  profile: UserProfile;
  batchMenu: BatchPoMenu;
  trackers: DropoffTracker[];
  selectedCampusKey: string;
  onSelectCampus: (key: string) => void;
  brainFoodClaim: BrainFoodClaim | null;
  isClaimingBrainFood: boolean;
  onClaimBrainFood: () => void;
  onOpenBookingModal: () => void;
  onSwitchTab: (tab: VipTabId) => void;
  promoCodes: VipPromoCode[];
  onCopyPromo: (code: string) => void;
  onOpenVoucherHistory: () => void;
  nutritionLogs: NutritionLog[];
  ebook: EbookItem;
  onDownloadEbook: () => void;
  isDownloadingEbook: boolean;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  profile,
  batchMenu,
  trackers,
  selectedCampusKey,
  onSelectCampus,
  brainFoodClaim,
  isClaimingBrainFood,
  onClaimBrainFood,
  onOpenBookingModal,
  onSwitchTab,
  promoCodes,
  onCopyPromo,
  onOpenVoucherHistory,
  nutritionLogs,
  ebook,
  onDownloadEbook,
  isDownloadingEbook,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';
  const waGroupUrl = import.meta.env.VITE_WA_VIP_GROUP_URL || `https://wa.me/${waAdminNumber}?text=${encodeURIComponent('Halo Admin, saya ingin bergabung ke Grup WhatsApp Mahasiswa VIP Kukusyuk Surabaya!')}`;

  const activeTracker =
    trackers.find((t) => t.campus_key === selectedCampusKey) || trackers[0];

  const remainingSlots = Math.max(0, batchMenu.total_quota - batchMenu.booked_quota);
  const quotaPct = Math.min(100, Math.round((batchMenu.booked_quota / Math.max(1, batchMenu.total_quota)) * 100));

  // Today's calories & nutrition
  const todayStr = new Date().toISOString().split('T')[0];
  const todayLog = nutritionLogs.find((l) => l.log_date === todayStr);
  const todayCalories = todayLog?.calories ?? 1350;
  const targetCalories = profile.daily_calorie_target || 1800;
  const caloriePct = Math.min(100, Math.round((todayCalories / Math.max(1, targetCalories)) * 100));
  const remainingCalories = Math.max(0, targetCalories - todayCalories);

  // Streak calculation (fallback to 4 if empty initial state)
  const streakCount = nutritionLogs.length > 0 ? Math.min(7, nutritionLogs.length) : 4;
  const avgProtein =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + b.protein_g, 0) / nutritionLogs.length)
      : 120;
  const avgCarbs =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + b.carbs_g, 0) / nutritionLogs.length)
      : 180;
  const avgFiber =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + b.fiber_g, 0) / nutritionLogs.length)
      : 35;

  const firstName = (profile.full_name || 'Member').split(' ')[0];

  const freeOngkirCode =
    promoCodes.find((p) => p.code.toUpperCase().includes('ONGKIR'))?.code || 'FREEONGKIRSBY';
  const vipHematPromo =
    promoCodes.find((p) => !p.code.toUpperCase().includes('ONGKIR')) || {
      code: 'VIPHEMAT10',
      discount_amount: 10000,
      description: 'Min. order 2 box paket kukus',
    };

  const stepLabels = [
    `Menu Terjadwal (${activeTracker?.faculty_lobby || 'Lobi FISIP'})`,
    'Sedang Dikukus Segar (Dapur Dharmawangsa)',
    `Menuju Lobi Fakultas (Kurir: ${activeTracker?.courier_name || 'Mas Bagus'})`,
    'Siap Ambil di Meja Resepsionis / Satpam',
  ];

  const weekDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  return (
    <div id="tab-overview" className="vip-tab-content space-y-8 block">
      {/* BEGIN: HeroWelcomeBanner */}
      <section
        className="mb-8 rounded-3xl bg-gradient-to-r from-stone-900 via-stone-800 to-amber-950 p-6 md:p-8 text-white relative overflow-hidden shadow-xl border border-stone-700/60"
        data-purpose="hero-vip-welcome"
      >
        <div className="absolute -right-10 -bottom-10 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl pointer-events-none"></div>
        <div className="absolute left-1/3 -top-12 w-64 h-64 rounded-full bg-emerald-500/10 blur-2xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          {/* Left Hero Content */}
          <div className="max-w-xl space-y-4">
            <div className="inline-flex items-center space-x-2 bg-stone-800/80 border border-stone-700 px-3 py-1 rounded-full text-[11px] text-amber-300 font-medium tracking-wide">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
              <span>Fasilitas Member Aktif • Bulan ke-{profile.vip_month_count || 1} Berlangganan</span>
            </div>
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Selamat Datang di Klub VIP,
              <br />
              <span className="bg-gradient-to-r from-amber-400 to-emerald-400 bg-clip-text text-transparent">
                Kakak {profile.full_name}! 🎉
              </span>
            </h1>
            <p className="text-sm text-stone-300 leading-relaxed">
              Nikmati 8 fasilitas eksklusif Kukusyuk CampusFit untuk dukung fokus kuliah dan hidup sehatmu tanpa repot masak atau cuci piring di kos.
            </p>
            {/* Badges */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center text-xs bg-emerald-950/70 border border-emerald-500/40 text-emerald-300 px-3 py-1 rounded-lg font-medium">
                <i className="fa-solid fa-check mr-1.5 text-[10px]"></i> Bebas Ongkir Surabaya Aktif
              </span>
              <span className="inline-flex items-center text-xs bg-amber-950/70 border border-amber-500/40 text-amber-300 px-3 py-1 rounded-lg font-medium">
                <i className="fa-solid fa-check mr-1.5 text-[10px]"></i> Kuota Early Access PO Terbuka
              </span>
            </div>
            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-3">
              <button
                type="button"
                onClick={() => onSwitchTab('batch-po')}
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/25 transition-all text-xs flex items-center space-x-2 cursor-pointer"
              >
                <span>Pesan Batch VIP Minggu Ini</span>
                <i className="fa-solid fa-arrow-right text-[11px]"></i>
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab('dropoff')}
                className="bg-stone-800/80 hover:bg-stone-700/80 border border-stone-600 text-stone-200 font-medium px-4 py-2.5 rounded-xl text-xs transition-all flex items-center space-x-2 cursor-pointer"
              >
                <i className="fa-regular fa-clock"></i>
                <span>Jadwal Drop-off Hari Ini</span>
              </button>
            </div>
          </div>

          {/* Right Hero Image Preview */}
          <div className="relative shrink-0 flex items-center justify-center">
            <div className="relative w-64 h-64 md:w-72 md:h-72">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-500 to-emerald-400 opacity-20 blur-xl"></div>
              <img
                alt="Healthy steamed meal prep box Kukusyuk CampusFit"
                className="w-full h-full object-cover rounded-3xl shadow-2xl border-2 border-stone-600/80 rotate-1 hover:rotate-0 transition-transform duration-300"
                src={
                  batchMenu.image_url ||
                  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80'
                }
              />
              <div className="absolute -bottom-3 -left-3 bg-stone-900/95 backdrop-blur-md border border-emerald-500/40 text-stone-200 px-3.5 py-1.5 rounded-xl shadow-lg flex items-center space-x-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span className="font-semibold text-emerald-400">Fresh Steamed</span>
                <span className="text-stone-400 text-[10px]">11:30 WIB</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      {/* END: HeroWelcomeBanner */}

      {/* BEGIN: QuickFacilityCards */}
      <section className="mb-9" data-purpose="priority-facility-grid">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-bold text-stone-900">Akses Cepat Fasilitas Utama</h3>
            <p className="text-xs text-stone-500">
              Kelola pre-order, pelacakan drop-off lobi, dan jatah bonus bulanan Anda
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSwitchTab('promo')}
            className="text-xs font-semibold text-amber-600 hover:text-amber-700 cursor-pointer flex items-center space-x-1"
          >
            <span>Lihat Semua 8 Fasilitas</span>
            <i className="fa-solid fa-arrow-right text-[11px] ml-1"></i>
          </button>
        </div>

        {/* 3-Column Interactive Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Card A: 04. Batch PO Khusus Mingguan */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
            data-purpose="batch-po-card"
            id="batch-po"
          >
            <div>
              <div className="relative h-44 overflow-hidden group">
                <img
                  alt="Healthy steamed meal box"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  src={
                    batchMenu.image_url ||
                    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80'
                  }
                />
                <span className="absolute top-3 left-3 bg-stone-900/90 backdrop-blur-sm text-amber-400 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider border border-amber-400/30">
                  <i className="fa-solid fa-crown mr-1"></i> Early Access VIP
                </span>
                <span className="absolute bottom-3 right-3 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                  {batchMenu.batch_label}
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
                  <span>{batchMenu.period_label}</span>
                  <span className="text-amber-600 font-semibold">{batchMenu.closes_at}</span>
                </div>
                <h4 className="font-bold text-stone-900 text-sm leading-snug">{batchMenu.title}</h4>
                <p className="text-xs text-stone-500 mt-1 line-clamp-2">{batchMenu.description}</p>
                <div className="mt-4 pt-3 border-t border-stone-100">
                  <div className="flex justify-between items-center text-xs mb-1.5">
                    <span className="font-semibold text-stone-700">Sisa Kuota Batch VIP:</span>
                    <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full text-[11px]">
                      Sisa {remainingSlots} Slot (Dari {batchMenu.total_quota})
                    </span>
                  </div>
                  <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-amber-500 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${quotaPct}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-5 pt-0">
              <button
                type="button"
                onClick={onOpenBookingModal}
                disabled={remainingSlots <= 0}
                className="w-full bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white font-semibold text-xs py-2.5 rounded-xl shadow transition-colors flex items-center justify-center space-x-2 cursor-pointer"
              >
                <i className="fa-solid fa-basket-shopping"></i>
                <span>
                  {remainingSlots > 0 ? 'Booking Slot Sekarang (Prioritas)' : 'Kuota Batch Penuh'}
                </span>
              </button>
            </div>
          </div>

          {/* Card B: 06. Drop-off Lobi Fakultas Siang */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 shadow-sm p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
            data-purpose="lobby-dropoff-tracker"
            id="dropoff-tracker"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-700 px-2.5 py-1 rounded-full border border-stone-200">
                  <i className="fa-solid fa-location-crosshairs mr-1"></i> Live Tracker Kampus
                </span>
                <span className="text-xs text-emerald-600 font-bold flex items-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping mr-1.5"></span> Aktif
                </span>
              </div>
              <h4 className="font-bold text-stone-900 text-sm">Drop-off Lobi Fakultas Siang</h4>
              <p className="text-xs text-stone-500 mt-0.5">
                Pengantaran terjadwal tepat saat jam istirahat kuliah siang.
              </p>

              {/* Campus Selector Pills */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {trackers.map((t) => {
                  const isSel = t.campus_key === activeTracker?.campus_key;
                  return (
                    <button
                      key={t.campus_key}
                      type="button"
                      onClick={() => onSelectCampus(t.campus_key)}
                      className={
                        isSel
                          ? 'text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-emerald-600 text-white shadow-sm cursor-pointer'
                          : 'text-[10px] font-medium px-2 py-1 rounded-lg bg-stone-100 text-stone-600 hover:bg-stone-200 cursor-pointer transition'
                      }
                    >
                      {t.campus_label}
                      {isSel ? ' (Aktif)' : ''}
                    </button>
                  );
                })}
              </div>

              {/* Delivery Time Window */}
              <div className="mt-3.5 bg-amber-50/70 border border-amber-200 rounded-xl p-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 text-stone-800">
                  <i className="fa-regular fa-clock text-amber-600"></i>
                  <span className="font-semibold">Estimasi Tiba:</span>
                </div>
                <span className="font-bold text-amber-700">
                  {activeTracker?.eta_window || '11.30 - 12.00 WIB'}
                </span>
              </div>

              {/* Visual Stepper Progress */}
              <div className="mt-4 space-y-2.5 text-xs">
                {stepLabels.map((label, index) => {
                  const stepNum = index + 1;
                  const currentStep = activeTracker?.current_step || 3;
                  const isDone = stepNum < currentStep;
                  const isCurrent = stepNum === currentStep;

                  if (isDone) {
                    return (
                      <div key={stepNum} className="flex items-center space-x-2.5 text-emerald-700 font-medium">
                        <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-[10px] shrink-0">
                          <i className="fa-solid fa-check"></i>
                        </div>
                        <span>{label}</span>
                      </div>
                    );
                  }
                  if (isCurrent) {
                    return (
                      <div
                        key={stepNum}
                        className="flex items-center space-x-2.5 text-stone-800 font-bold bg-stone-50 p-1.5 rounded-lg border border-stone-200/80"
                      >
                        <div className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] shrink-0">
                          <i className="fa-solid fa-motorcycle"></i>
                        </div>
                        <span>{label}</span>
                      </div>
                    );
                  }
                  return (
                    <div key={stepNum} className="flex items-center space-x-2.5 text-stone-400">
                      <div className="w-5 h-5 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center text-[10px] shrink-0">
                        <i className="fa-solid fa-box"></i>
                      </div>
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
              <span className="text-[11px] text-stone-500">
                Kurir {activeTracker?.campus_label || 'Kampus'}:{' '}
                <b>{activeTracker?.courier_name || 'Mas Bagus'}</b>
              </span>
              <a
                className="text-xs text-emerald-700 font-bold hover:underline flex items-center"
                href={`https://wa.me/${activeTracker?.courier_wa || waAdminNumber}?text=${encodeURIComponent(
                  `Halo ${activeTracker?.courier_name || 'Mas Bagus'}, saya ${profile.full_name} menanyakan pengantaran drop-off ${activeTracker?.faculty_lobby || 'lobi fakultas'}.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fa-brands fa-whatsapp mr-1 text-emerald-600"></i> Chat Kurir
              </a>
            </div>
          </div>

          {/* Card C: 07. Bonus Brain Food Bulanan */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
            data-purpose="brain-food-card"
            id="brain-food"
          >
            <div>
              <div className="relative h-44 overflow-hidden group">
                <img
                  alt="Omega-3 Brain Food Trail Mix"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  src="https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=900&q=80"
                />
                <span className="absolute top-3 left-3 bg-emerald-700 text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider shadow">
                  <i className="fa-solid fa-gift mr-1"></i> Gratis Jatah Bulan Ini
                </span>
                <span className="absolute bottom-3 right-3 bg-stone-900/80 backdrop-blur-sm text-stone-200 text-[10px] px-2 py-0.5 rounded font-medium">
                  1x Klaim / Bulan
                </span>
              </div>
              <div className="p-5">
                <h4 className="font-bold text-stone-900 text-sm">Omega-3 Brain Food Trail Mix</h4>
                <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                  Kombinasi walnut panggang, almond renyah, kuaci biji labu, dan serpihan dark chocolate murni untuk bantu fokus ujian &amp; nugas tanpa gula berlebih.
                </p>
                <div className="mt-4 flex items-center space-x-2 text-[11px] text-stone-600 bg-stone-50 p-2 rounded-xl">
                  <i className="fa-solid fa-circle-info text-amber-500 text-xs"></i>
                  <span>Otomatis diselipkan ke dalam box kukusan saat PO minggu ini di-checkout.</span>
                </div>
              </div>
            </div>
            <div className="p-5 pt-0">
              {brainFoodClaim ? (
                <button
                  type="button"
                  disabled
                  className="w-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs py-2.5 rounded-xl flex items-center justify-center space-x-2 cursor-not-allowed"
                >
                  <i className="fa-solid fa-circle-check"></i>
                  <span>Sudah Diklaim Bulan Ini ✓</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClaimBrainFood}
                  disabled={isClaimingBrainFood}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-xs py-2.5 rounded-xl shadow transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <i className="fa-solid fa-circle-check"></i>
                  <span>
                    {isClaimingBrainFood ? 'Memproses Klaim...' : 'Klaim Bersama Pesanan Berikutnya'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
      {/* END: QuickFacilityCards */}

      {/* BEGIN: SmartAssistantsAndVouchers */}
      <section className="mb-9" data-purpose="smart-assistants-and-vouchers">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Widget 1: 02. Asisten Pribadi AI & Diet Bot */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between cursor-pointer hover:shadow-md transition-shadow"
            data-purpose="ai-assistant-widget"
            id="ai-assistant"
            onClick={() => onSwitchTab('ai')}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs">
                    <i className="fa-solid fa-robot"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-sm">Asisten Pribadi AI</h4>
                    <p className="text-[10px] text-stone-400">Diet &amp; Meal Bot WhatsApp</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Online
                </span>
              </div>

              <div className="bg-stone-50 p-3 rounded-xl border border-stone-100 mb-3.5">
                <div className="flex justify-between items-center text-xs mb-1">
                  <span className="text-stone-600 font-medium">Target Kalori Harian {firstName}:</span>
                  <span className="font-bold text-stone-800">
                    {todayCalories.toLocaleString('id-ID')} / {targetCalories.toLocaleString('id-ID')} kcal
                  </span>
                </div>
                <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${caloriePct}%` }}
                  ></div>
                </div>
                <p className="text-[10px] text-stone-500 mt-1.5">
                  Tersisa {remainingCalories} kcal untuk makan malam seimbang.
                </p>
              </div>

              <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3 text-xs space-y-2 mb-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-900 text-[11px] flex items-center">
                    <i className="fa-solid fa-sparkles mr-1 text-emerald-600"></i> Saran Ahli Gizi Kukusyuk:
                  </span>
                  <span className="text-[9px] text-stone-400">10:45 WIB</span>
                </div>
                <p className="text-stone-700 text-xs italic leading-relaxed">
                  &ldquo;Halo {firstName}! Hari ini menu makan siangmu Dada Ayam Jahe &amp; Ubi (420 kcal). Sangat pas sebelum kelas metodologi penelitian jam 1 siang supaya tidak kantuk!&rdquo;
                </p>
              </div>

              <div className="text-xs text-stone-600 space-y-2">
                <div className="flex items-center justify-between">
                  <span>Pengingat Makan Siang (11.45 WIB):</span>
                  <span
                    className={`font-semibold ${
                      profile.reminder_lunch_enabled !== false ? 'text-emerald-600' : 'text-stone-400'
                    }`}
                  >
                    <i className="fa-solid fa-bell mr-1"></i>
                    {profile.reminder_lunch_enabled !== false ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Pengingat Hidrasi Kuliah:</span>
                  <span
                    className={`font-semibold ${
                      profile.reminder_hydration_enabled !== false ? 'text-emerald-600' : 'text-stone-400'
                    }`}
                  >
                    <i className="fa-solid fa-bell mr-1"></i>
                    {profile.reminder_hydration_enabled !== false ? 'Aktif Tiap 2 Jam' : 'Nonaktif'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSwitchTab('ai');
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2.5 rounded-xl shadow transition-colors flex items-center justify-center space-x-2 cursor-pointer"
              >
                <i className="fa-solid fa-robot text-sm"></i>
                <span>Buka Fitur 02: Asisten AI &amp; Diet</span>
                <i className="fa-solid fa-arrow-right text-[10px] ml-1"></i>
              </button>
            </div>
          </div>

          {/* Widget 2: 03. Voucher Wallet & 01. Gratis Ongkir Pass */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between"
            data-purpose="voucher-wallet-widget"
            id="vouchers"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center text-xs">
                    <i className="fa-solid fa-wallet"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-sm">Dompet Voucher VIP</h4>
                    <p className="text-[10px] text-stone-400">01. Bebas Ongkir &amp; Diskon Khusus</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  {Math.max(2, promoCodes.length)} Kupon Aktif
                </span>
              </div>

              {/* Digital Pass 1: Free Delivery */}
              <div className="bg-gradient-to-r from-stone-900 to-stone-800 rounded-xl p-3.5 text-white mb-3 shadow relative overflow-hidden">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] tracking-wider uppercase text-amber-400 font-bold">FASILITAS 01</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                    Unlimited Ongkir
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-sm font-extrabold tracking-wider text-amber-300">{freeOngkirCode}</p>
                    <p className="text-[10px] text-stone-400">Radius s/d 15 km seluruh Surabaya</p>
                  </div>
                  <button
                    type="button"
                    className="bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium px-2.5 py-1 rounded-lg border border-white/20 transition-colors cursor-pointer"
                    onClick={() => onCopyPromo(freeOngkirCode)}
                  >
                    Salin
                  </button>
                </div>
              </div>

              {/* Digital Pass 2: VIP Discount */}
              <div className="bg-stone-50 border border-stone-200 rounded-xl p-3.5 mb-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] tracking-wider uppercase text-stone-500 font-bold">VOUCHER HEMAT VIP</span>
                  <span className="text-[10px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded font-semibold">
                    Potongan Rp {(vipHematPromo.discount_amount || 10000).toLocaleString('id-ID')}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-mono text-sm font-bold text-stone-900">{vipHematPromo.code}</p>
                    <p className="text-[10px] text-stone-500">{vipHematPromo.description}</p>
                  </div>
                  <button
                    type="button"
                    className="bg-stone-200 hover:bg-stone-300 text-stone-800 text-[11px] font-medium px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                    onClick={() => onCopyPromo(vipHematPromo.code)}
                  >
                    Salin
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-stone-400 text-center italic">
                Gunakan kode voucher saat checkout di WhatsApp atau website ordering.
              </p>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={onOpenVoucherHistory}
                className="w-full bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold text-xs py-2.5 rounded-xl transition-colors flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <i className="fa-solid fa-tag text-stone-600"></i>
                <span>Riwayat Penggunaan Voucher</span>
              </button>
            </div>
          </div>

          {/* Widget 3: 08. Meal & Calorie Streak Tracker */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between"
            data-purpose="calorie-streak-tracker-widget"
            id="calorie-tracker"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center text-xs">
                    <i className="fa-solid fa-fire"></i>
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-sm">Meal &amp; Streak Tracker</h4>
                    <p className="text-[10px] text-stone-400">08. Student Nutrition Planner</p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full">
                  🔥 {streakCount} Hari Streak!
                </span>
              </div>

              <div className="mb-4">
                <p className="text-[11px] font-medium text-stone-600 mb-2">
                  Konsistensi Makan Bersih Minggu Ini:
                </p>
                <div className="grid grid-cols-6 gap-1.5 text-center">
                  {weekDays.map((day, i) => {
                    const isChecked = i < Math.min(3, streakCount);
                    const isToday = i === 3;
                    if (isChecked) {
                      return (
                        <div key={day} className="bg-emerald-50 border border-emerald-300 p-1.5 rounded-xl">
                          <span className="text-[10px] text-stone-500 font-bold block">{day}</span>
                          <i className="fa-solid fa-circle-check text-emerald-600 text-xs mt-0.5"></i>
                        </div>
                      );
                    }
                    if (isToday) {
                      return (
                        <div key={day} className="bg-amber-100 border border-amber-400 p-1.5 rounded-xl shadow-xs">
                          <span className="text-[10px] text-amber-900 font-bold block">{day}</span>
                          <i className="fa-solid fa-spinner animate-spin text-amber-600 text-xs mt-0.5"></i>
                        </div>
                      );
                    }
                    return (
                      <div key={day} className="bg-stone-50 border border-stone-200 p-1.5 rounded-xl opacity-60">
                        <span className="text-[10px] text-stone-400 font-bold block">{day}</span>
                        <i className="fa-regular fa-circle text-stone-300 text-xs mt-0.5"></i>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-stone-50 p-3 rounded-xl border border-stone-100">
                <span className="text-[11px] font-semibold text-stone-700 block mb-2">
                  Makronutrisi Rata-rata / Hari:
                </span>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-2 rounded-lg border border-stone-200">
                    <span className="text-[10px] text-stone-400 block">Protein</span>
                    <span className="font-extrabold text-xs text-stone-800">{avgProtein}g</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-stone-200">
                    <span className="text-[10px] text-stone-400 block">Carbs</span>
                    <span className="font-extrabold text-xs text-stone-800">{avgCarbs}g</span>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-stone-200">
                    <span className="text-[10px] text-stone-400 block">Fiber</span>
                    <span className="font-extrabold text-xs text-stone-800">{avgFiber}g</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => onSwitchTab('tracker')}
                className="w-full bg-stone-900 hover:bg-stone-800 text-white font-semibold text-xs py-2.5 rounded-xl shadow transition-colors cursor-pointer"
              >
                Lihat Detail Nutrisi Bulanan
              </button>
            </div>
          </div>
        </div>
      </section>
      {/* END: SmartAssistantsAndVouchers */}

      {/* BEGIN: ExclusiveContentAndSupport */}
      <section className="mb-8" data-purpose="exclusive-content-and-support">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: 05. Hack Makanan Kos (E-Book Showcase) (7 cols) */}
          <div
            className="lg:col-span-7 bg-white rounded-3xl border border-stone-200/90 p-6 shadow-sm flex flex-col sm:flex-row items-center gap-6"
            data-purpose="student-ebook-card"
            id="ebook"
          >
            <div className="w-36 md:w-44 shrink-0 shadow-lg rounded-xl overflow-hidden border border-stone-200 hover:scale-105 transition-transform duration-300">
              <img
                alt={ebook.title}
                className="w-full h-auto object-cover"
                src={ebook.cover_url}
              />
            </div>
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  Fasilitas 05
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                  PDF {ebook.file_size_label} • Versi Terbaru
                </span>
              </div>
              <h4 className="font-extrabold text-stone-900 text-base md:text-lg leading-snug">
                {ebook.title}
              </h4>
              <p className="text-xs text-stone-500 leading-relaxed">{ebook.description}</p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onDownloadEbook}
                  disabled={isDownloadingEbook}
                  className="inline-flex items-center space-x-2 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 disabled:opacity-60 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  <i className="fa-solid fa-file-arrow-down"></i>
                  <span>
                    {isDownloadingEbook ? 'Menyiapkan PDF...' : 'Download PDF Lengkap (Gratis VIP)'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Right: VIP Community & Priority Support (5 cols) */}
          <div
            className="lg:col-span-5 glass-emerald rounded-3xl p-6 shadow-sm flex flex-col justify-between"
            data-purpose="priority-support-card"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide flex items-center">
                  <i className="fa-solid fa-shield-halved mr-1.5 text-emerald-600"></i> Priority Care Member
                </span>
                <span className="text-[10px] bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded-full">
                  Respon &lt; 5 Menit
                </span>
              </div>
              <h4 className="font-extrabold text-stone-900 text-base mb-1.5">
                Grup VIP Mahasiswa Sehat Surabaya
              </h4>
              <p className="text-xs text-stone-600 leading-relaxed mb-4">
                Gabung dengan 340+ mahasiswa UNAIR, ITS, UPN, dan UNESA sesama penggiat pola hidup sehat. Berbagi tips fitness, promo patungan, dan sharing info drop-off lobi kampus.
              </p>
              <div className="bg-white/80 rounded-xl p-3 border border-emerald-200/60 mb-4 space-y-1.5 text-xs text-stone-700">
                <div className="flex items-center space-x-2">
                  <i className="fa-solid fa-check text-emerald-600 text-[10px]"></i>
                  <span>Konsultasi pergantian menu sewaktu-waktu jika alergi</span>
                </div>
                <div className="flex items-center space-x-2">
                  <i className="fa-solid fa-check text-emerald-600 text-[10px]"></i>
                  <span>Prioritas utama jika ada keterlambatan cuaca/hujan</span>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <a
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs py-2.5 rounded-xl shadow transition-colors flex items-center justify-center space-x-2"
                href={waGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="fa-brands fa-whatsapp text-sm"></i>
                <span>Gabung Grup WhatsApp Mahasiswa VIP</span>
              </a>
              <a
                href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                  `Halo Admin VIP Care Kukusyuk, saya ${profile.full_name} (${profile.member_code || 'VIP'}) butuh bantuan prioritas.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-white/70 hover:bg-white text-stone-800 border border-emerald-300 font-semibold text-xs py-2 rounded-xl transition-colors flex items-center justify-center"
              >
                Hubungi Admin Khusus Member VIP
              </a>
            </div>
          </div>
        </div>
      </section>
      {/* END: ExclusiveContentAndSupport */}
    </div>
  );
};
