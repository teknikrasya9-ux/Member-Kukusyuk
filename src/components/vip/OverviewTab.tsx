import React from 'react';
import {
  UserProfile,
  VipTabId,
  BatchPoMenu,
  BatchPoOrder,
  NutritionLog,
} from '../../types/vip';

interface OverviewTabProps {
  profile: UserProfile;
  batchMenu: BatchPoMenu | null;
  latestOrder?: BatchPoOrder | null;
  onSwitchTab: (tab: VipTabId) => void;
  nutritionLogs: NutritionLog[];
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  profile,
  batchMenu,
  latestOrder,
  onSwitchTab,
  nutritionLogs,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';
  const waGroupUrl =
    import.meta.env.VITE_WA_VIP_GROUP_URL ||
    `https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
      'Halo Admin, saya ingin bergabung ke Grup WhatsApp Mahasiswa VIP Kukusyuk Surabaya!'
    )}`;

  // Today's calories & nutrition
  const todayStr = new Date().toISOString().split('T')[0];
  const todayLog = nutritionLogs.find((l) => l.log_date === todayStr);
  const todayCalories = todayLog?.calories ?? 0;
  const targetCalories = profile.daily_calorie_target || 1800;
  const caloriePct = Math.min(100, Math.round((todayCalories / Math.max(1, targetCalories)) * 100));
  const remainingCalories = Math.max(0, targetCalories - todayCalories);

  // Streak & Macro averages from real logs
  const streakCount = nutritionLogs.length;
  const avgProtein =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + (b.protein_g || 0), 0) / nutritionLogs.length)
      : 0;
  const avgCarbs =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + (b.carbs_g || 0), 0) / nutritionLogs.length)
      : 0;
  const avgFiber =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + (b.fiber_g || 0), 0) / nutritionLogs.length)
      : 0;

  const firstName = (profile.full_name || 'Member').split(' ')[0];

  const vipDaysLeft = profile.vip_expires_at
    ? Math.max(
        1,
        Math.ceil(
          (new Date(profile.vip_expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        )
      )
    : 30;

  // Drop-off location ONLY exists when user has placed an order or has non-null faculty_lobby in DB
  const activeDropoffLocation =
    latestOrder?.dropoff_location || profile.faculty_lobby || null;

  const remainingSlots = batchMenu
    ? Math.max(0, (batchMenu.total_quota || 0) - (batchMenu.booked_quota || 0))
    : null;

  const weekDays = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  return (
    <div id="tab-overview" className="vip-tab-content space-y-7 block">
      {/* BEGIN: HeroWelcomeBanner (Clean 12-Col Layout without Clean Protein Boost / Voucher / Brain Food) */}
      <section
        className="rounded-3xl bg-gradient-to-br from-stone-950 via-stone-900 to-amber-950 p-6 lg:p-8 text-white relative overflow-hidden shadow-xl border border-stone-700/70"
        data-purpose="hero-vip-welcome"
      >
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.16) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div className="absolute -right-12 -bottom-12 w-80 h-80 rounded-full bg-amber-500/15 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 -top-16 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left (7/12): Welcome Greeting & Primary Actions */}
          <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center space-x-2 bg-stone-800/90 border border-stone-700 px-3 py-1 rounded-full text-[11px] text-amber-300 font-medium tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span>
                    Fasilitas Member Aktif • Bulan ke-{profile.vip_month_count || 1} Berlangganan
                  </span>
                </div>
                <span className="inline-flex items-center bg-white/10 border border-white/15 px-2.5 py-1 rounded-full text-[10px] font-mono font-bold text-stone-200">
                  {profile.member_code || '#VIP-CAMPUSFIT'}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Selamat Datang di Klub VIP,
                <br />
                <span className="bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 bg-clip-text text-transparent">
                  Kakak {profile.full_name}! 🎉
                </span>
              </h1>

              <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-2xl">
                Nikmati fasilitas eksklusif Kukusyuk CampusFit untuk mendukung fokus kuliah dan hidup sehatmu tanpa repot masak atau cuci piring di kos.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="inline-flex items-center text-[11px] bg-emerald-950/80 border border-emerald-500/40 text-emerald-300 px-2.5 py-1 rounded-lg font-medium">
                  <i className="fa-solid fa-check mr-1.5 text-[10px]" /> Bebas Ongkir Surabaya Aktif
                </span>
                <span className="inline-flex items-center text-[11px] bg-stone-800/90 border border-stone-600/70 text-stone-200 px-2.5 py-1 rounded-lg font-medium">
                  <i className="fa-solid fa-robot mr-1.5 text-[10px] text-emerald-400" /> NutriBot AI 24/7
                </span>
                {batchMenu && (
                  <span className="inline-flex items-center text-[11px] bg-amber-950/80 border border-amber-500/40 text-amber-300 px-2.5 py-1 rounded-lg font-medium">
                    <i className="fa-solid fa-bolt mr-1.5 text-[10px]" />{' '}
                    {batchMenu.batch_label || 'Batch PO Aktif'} ({remainingSlots} Slot Tersedia)
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onSwitchTab('batch-po')}
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 font-bold px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/25 transition-all text-xs flex items-center space-x-2 cursor-pointer"
              >
                <span>Pesan Batch VIP Minggu Ini</span>
                <i className="fa-solid fa-arrow-right text-[11px]" />
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab('ai')}
                className="bg-stone-800/90 hover:bg-stone-700/90 border border-stone-600 text-stone-100 font-medium px-4 py-2.5 rounded-xl text-xs transition-all flex items-center space-x-2 cursor-pointer"
              >
                <i className="fa-solid fa-robot text-emerald-400" />
                <span>Konsultasi NutriBot AI</span>
              </button>
            </div>
          </div>

          {/* Right (5/12): VIP Membership Pass & Active Order / Nutrition Summary */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            {/* VIP Healthy Pass Card */}
            <div className="rounded-2xl bg-white/[0.07] backdrop-blur-md border border-white/15 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center shrink-0 shadow-md">
                  <i className="fa-solid fa-crown text-base" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                      VIP Healthy Pass
                    </span>
                    <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-1.5 py-0.2 rounded font-bold">
                      AKTIF
                    </span>
                  </div>
                  <p className="text-xs font-bold text-white truncate mt-0.5">
                    {profile.vip_plan_label || 'Membership VIP CampusFit'}
                  </p>
                  <p className="text-[11px] text-stone-400 truncate">
                    {activeDropoffLocation
                      ? `Titik Antar: ${activeDropoffLocation}`
                      : 'Titik Drop-off: Otomatis aktif saat memesan'}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0 bg-stone-950/60 border border-white/10 px-3 py-2 rounded-xl">
                <span className="block text-base font-black text-amber-300 leading-none">
                  {vipDaysLeft} Hari
                </span>
                <span className="text-[10px] text-stone-400 font-medium">Masa Aktif</span>
              </div>
            </div>

            {/* 2 Quick Live Status Cards */}
            <div className="grid grid-cols-2 gap-3 flex-1">
              <button
                type="button"
                onClick={() => onSwitchTab('tracker')}
                className="text-left rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 p-3.5 transition-all flex flex-col justify-between cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-stone-300">Kalori Hari Ini</span>
                  <i className="fa-solid fa-fire text-amber-400 text-xs group-hover:scale-110 transition-transform" />
                </div>
                <div className="mt-2">
                  <p className="text-sm font-extrabold text-white leading-tight">
                    {todayCalories.toLocaleString('id-ID')}{' '}
                    <span className="text-[10px] font-normal text-stone-400">
                      / {targetCalories} kcal
                    </span>
                  </p>
                  <div className="w-full bg-stone-800 h-1.5 rounded-full overflow-hidden mt-2">
                    <div
                      className="bg-emerald-400 h-1.5 rounded-full transition-all"
                      style={{ width: `${caloriePct}%` }}
                    />
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSwitchTab(latestOrder ? 'dropoff' : 'batch-po')}
                className="text-left rounded-2xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 p-3.5 transition-all flex flex-col justify-between cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-stone-300">Status Pesanan</span>
                  <i className="fa-solid fa-box-open text-emerald-400 text-xs group-hover:scale-110 transition-transform" />
                </div>
                <div className="mt-2">
                  {latestOrder ? (
                    <>
                      <p className="text-xs font-extrabold text-emerald-300 truncate">
                        {latestOrder.order_code} • {latestOrder.total_boxes || 1} Boks
                      </p>
                      <p className="text-[10px] text-stone-300 truncate mt-0.5">
                        {latestOrder.dropoff_location || activeDropoffLocation || 'Terjadwal'}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xs font-bold text-stone-200">Belum Ada Pesanan</p>
                      <p className="text-[10px] text-amber-300 mt-0.5">Klik untuk pesan PO →</p>
                    </>
                  )}
                </div>
              </button>
            </div>
          </div>
        </div>
      </section>
      {/* END: HeroWelcomeBanner */}

      {/* Conditional Active Order Drop-off Banner (ONLY appears automatically AFTER user places an order!) */}
      {latestOrder && activeDropoffLocation && (
        <section
          className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          data-purpose="active-order-dropoff-banner"
        >
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <i className="fa-solid fa-motorcycle text-lg" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Pengantaran Pesanan Aktif
                </span>
                <span className="text-xs font-mono font-bold text-stone-700">
                  {latestOrder.order_code}
                </span>
              </div>
              <h3 className="text-sm font-extrabold text-stone-900 mt-0.5">
                Drop-off: {activeDropoffLocation}
              </h3>
              <p className="text-xs text-stone-500">
                {latestOrder.menu_summary} ({latestOrder.total_boxes || 1} Boks)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSwitchTab('dropoff')}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-colors shrink-0 cursor-pointer"
          >
            Lacak Pengantaran Real-Time →
          </button>
        </section>
      )}

      {/* Main 3-Column Overview Grid: AI Assistant + Meal & Streak Tracker + VIP Priority Care */}
      <section data-purpose="overview-core-widgets">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {/* Widget 1: Asisten Pribadi AI & Diet Bot */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between cursor-pointer hover:shadow-md transition-shadow"
            data-purpose="ai-assistant-widget"
            id="ai-assistant"
            onClick={() => onSwitchTab('ai')}
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs">
                    <i className="fa-solid fa-robot" />
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-sm">Asisten Pribadi AI</h4>
                    <p className="text-[10px] text-stone-400">NutriBot Full Chat &amp; Diet Planner</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Online 24/7
                </span>
              </div>

              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-100 mb-3.5">
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="text-stone-600 font-medium">Target Kalori {firstName}:</span>
                  <span className="font-bold text-stone-800">
                    {todayCalories.toLocaleString('id-ID')} / {targetCalories.toLocaleString('id-ID')} kcal
                  </span>
                </div>
                <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${caloriePct}%` }}
                  />
                </div>
                <p className="text-[10px] text-stone-500 mt-1.5">
                  Sisa kuota kalori hari ini: {remainingCalories.toLocaleString('id-ID')} kcal.
                </p>
              </div>

              <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-3 text-xs space-y-1.5 mb-3">
                <span className="font-bold text-emerald-900 text-[11px] flex items-center">
                  <i className="fa-solid fa-wand-magic-sparkles mr-1.5 text-emerald-600" /> Konsultasi Gizi Instan
                </span>
                <p className="text-stone-700 text-xs leading-relaxed">
                  Tanyakan rekomendasi porsi makan siang kuliah, analisis foto makanan kos, atau hitung kebutuhan protein harianmu bersama NutriBot.
                </p>
              </div>

              <div className="text-xs text-stone-600 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span>Pengingat Makan Siang:</span>
                  <span
                    className={`font-semibold ${
                      profile.reminder_lunch_enabled !== false ? 'text-emerald-600' : 'text-stone-400'
                    }`}
                  >
                    <i className="fa-solid fa-bell mr-1" />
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
                    <i className="fa-solid fa-bell mr-1" />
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
                <i className="fa-solid fa-robot text-sm" />
                <span>Buka Chat NutriBot AI</span>
                <i className="fa-solid fa-arrow-right text-[10px] ml-1" />
              </button>
            </div>
          </div>

          {/* Widget 2: Meal & Calorie Streak Tracker */}
          <div
            className="bg-white rounded-2xl border border-stone-200/90 p-5 shadow-sm flex flex-col justify-between"
            data-purpose="calorie-streak-tracker-widget"
            id="calorie-tracker"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-700 flex items-center justify-center text-xs">
                    <i className="fa-solid fa-fire" />
                  </div>
                  <div>
                    <h4 className="font-bold text-stone-900 text-sm">Meal &amp; Streak Tracker</h4>
                    <p className="text-[10px] text-stone-400">Student Nutrition Planner</p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-orange-600 bg-orange-50 px-2.5 py-0.5 rounded-full">
                  🔥 {streakCount} Hari Log
                </span>
              </div>

              <div className="mb-4">
                <p className="text-[11px] font-medium text-stone-600 mb-2">
                  Konsistensi Catatan Nutrisi Minggu Ini:
                </p>
                <div className="grid grid-cols-6 gap-1.5 text-center">
                  {weekDays.map((day, i) => {
                    const isChecked = i < streakCount;
                    if (isChecked) {
                      return (
                        <div key={day} className="bg-emerald-50 border border-emerald-300 p-1.5 rounded-xl">
                          <span className="text-[10px] text-stone-600 font-bold block">{day}</span>
                          <i className="fa-solid fa-circle-check text-emerald-600 text-xs mt-0.5" />
                        </div>
                      );
                    }
                    return (
                      <div key={day} className="bg-stone-50 border border-stone-200 p-1.5 rounded-xl opacity-75">
                        <span className="text-[10px] text-stone-400 font-bold block">{day}</span>
                        <i className="fa-regular fa-circle text-stone-300 text-xs mt-0.5" />
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-stone-50 p-3.5 rounded-xl border border-stone-100">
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
                Buka Meal &amp; Calorie Tracker
              </button>
            </div>
          </div>

          {/* Widget 3: VIP Community & Priority Support */}
          <div
            className="glass-emerald rounded-2xl p-5 shadow-sm flex flex-col justify-between"
            data-purpose="priority-support-card"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wide flex items-center">
                  <i className="fa-solid fa-shield-halved mr-1.5 text-emerald-600" /> Priority Care Member
                </span>
                <span className="text-[10px] bg-emerald-200 text-emerald-900 font-bold px-2 py-0.5 rounded-full">
                  Respon &lt; 5 Menit
                </span>
              </div>
              <h4 className="font-extrabold text-stone-900 text-base mb-1.5">
                Grup VIP Mahasiswa Sehat Surabaya
              </h4>
              <p className="text-xs text-stone-600 leading-relaxed mb-4">
                Gabung bersama komunitas mahasiswa UNAIR, ITS, UPN, dan UNESA penggiat pola makan bersih. Dapatkan info pembukaan batch PO mingguan &amp; bantuan prioritas langsung dari tim Kukusyuk.
              </p>
              <div className="bg-white/80 rounded-xl p-3 border border-emerald-200/60 mb-4 space-y-1.5 text-xs text-stone-700">
                <div className="flex items-center space-x-2">
                  <i className="fa-solid fa-check text-emerald-600 text-[10px]" />
                  <span>Konsultasi pergantian menu jika memiliki alergi</span>
                </div>
                <div className="flex items-center space-x-2">
                  <i className="fa-solid fa-check text-emerald-600 text-[10px]" />
                  <span>Prioritas pengantaran &amp; bebas ongkir area Surabaya</span>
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
                <i className="fa-brands fa-whatsapp text-sm" />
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
    </div>
  );
};
