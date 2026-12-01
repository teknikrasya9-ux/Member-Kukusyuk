import React, { useState, useEffect } from 'react';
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
} from '../../types/vip';

interface DetailTabsProps {
  activeTab: Exclude<VipTabId, 'overview'>;
  profile: UserProfile;
  onBackToOverview: () => void;
  onCopyPromo: (code: string) => void;
  promoCodes: VipPromoCode[];
  voucherUsages: VoucherUsage[];
  onToggleReminder: (
    field: 'reminder_lunch_enabled' | 'reminder_hydration_enabled' | 'reminder_weekly_report',
    value: boolean
  ) => void;
  batchMenu: BatchPoMenu;
  batchBookings: BatchPoBooking[];
  onSubmitBatchBooking: (payload: {
    packageName: 'Diet' | 'Balance' | 'Bulking';
    packagePrice: number;
    quantity: number;
    campusLocation: string;
    notes: string;
  }) => Promise<void>;
  isBookingLoading: boolean;
  ebook: EbookItem;
  onDownloadEbook: () => void;
  isDownloadingEbook: boolean;
  trackers: DropoffTracker[];
  selectedCampusKey: string;
  onSelectCampus: (key: string) => void;
  brainFoodClaim: BrainFoodClaim | null;
  onClaimBrainFood: () => void;
  isClaimingBrainFood: boolean;
  nutritionLogs: NutritionLog[];
  onLogNutrition: (payload: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fiber_g: number;
    meal_note: string;
  }) => Promise<void>;
  isLoggingNutrition: boolean;
  preselectedBatchPkg?: 'Diet' | 'Balance' | 'Bulking';
}

const TabHeader: React.FC<{
  facilityNum: string;
  badgeText: string;
  badgeColor?: 'amber' | 'emerald' | 'orange';
  title: string;
  subtitle: string;
  onBack: () => void;
}> = ({ facilityNum, badgeText, badgeColor = 'emerald', title, subtitle, onBack }) => {
  const badgeStyle =
    badgeColor === 'amber'
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : badgeColor === 'orange'
      ? 'text-orange-600 bg-orange-50 border-orange-200'
      : 'text-emerald-700 bg-emerald-50 border-emerald-200';

  return (
    <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <div className="flex items-center space-x-2 mb-2">
          <span className="text-[11px] font-extrabold uppercase px-2.5 py-1 rounded bg-amber-100 text-amber-800">
            Fasilitas {facilityNum}
          </span>
          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}>
            {badgeText}
          </span>
        </div>
        <h2 className="text-2xl font-extrabold text-stone-900 tracking-tight">{title}</h2>
        <p className="text-sm text-stone-500 mt-1">{subtitle}</p>
      </div>
      <button
        type="button"
        onClick={onBack}
        className="self-start md:self-auto px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center space-x-2 transition-all cursor-pointer"
      >
        <i className="fa-solid fa-arrow-left"></i>
        <span>Kembali ke Overview</span>
      </button>
    </div>
  );
};

export const DetailTabs: React.FC<DetailTabsProps> = ({
  activeTab,
  profile,
  onBackToOverview,
  onCopyPromo,
  promoCodes,
  voucherUsages,
  onToggleReminder,
  batchMenu,
  batchBookings,
  onSubmitBatchBooking,
  isBookingLoading,
  ebook,
  onDownloadEbook,
  isDownloadingEbook,
  trackers,
  selectedCampusKey,
  onSelectCampus,
  brainFoodClaim,
  onClaimBrainFood,
  isClaimingBrainFood,
  nutritionLogs,
  onLogNutrition,
  isLoggingNutrition,
  preselectedBatchPkg,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  // Local state for Tab 04 Batch PO direct booking form
  const [selectedPkg, setSelectedPkg] = useState<{ name: 'Diet' | 'Balance' | 'Bulking'; price: number }>({
    name: 'Balance',
    price: 27000,
  });

  useEffect(() => {
    if (preselectedBatchPkg === 'Diet') setSelectedPkg({ name: 'Diet', price: 20000 });
    else if (preselectedBatchPkg === 'Bulking') setSelectedPkg({ name: 'Bulking', price: 33000 });
    else if (preselectedBatchPkg === 'Balance') setSelectedPkg({ name: 'Balance', price: 27000 });
  }, [preselectedBatchPkg]);
  const [boxQty, setBoxQty] = useState(1);
  const [campusLoc, setCampusLoc] = useState(profile.faculty_lobby || 'UNAIR Kampus B • Lobi FISIP');
  const [poNotes, setPoNotes] = useState('');

  // Local state for Tab 08 quick nutrition log form
  const [calInput, setCalInput] = useState('450');
  const [protInput, setProtInput] = useState('38');
  const [carbInput, setCarbInput] = useState('45');
  const [fibInput, setFibInput] = useState('12');
  const [mealNote, setMealNote] = useState('Dada Ayam Kukus Herbal + Ubi Madu');

  // ------------------------------------------------------------------
  // 01. GRATIS ONGKIR SURABAYA
  // ------------------------------------------------------------------
  if (activeTab === 'ongkir') {
    const totalSavedMonth = voucherUsages.reduce((sum, v) => sum + (v.saved_amount || 0), 0) || 96000;
    return (
      <div id="tab-ongkir" className="vip-tab-content space-y-6 block">
        <TabHeader
          facilityNum="01"
          badgeText="Unlimited Free Delivery"
          title="Gratis Ongkir Surabaya Khusus Mahasiswa VIP"
          subtitle="Bebas ongkir tanpa minimum order harian ke seluruh area radius 15 KM kampus Surabaya."
          onBack={onBackToOverview}
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-gradient-to-br from-stone-900 via-stone-800 to-stone-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center space-x-2">
                <i className="fa-solid fa-motorcycle text-amber-400 text-xl"></i>
                <span className="font-mono font-bold text-amber-400 text-xs tracking-wider">
                  KODE ONGKIR VIP AKTIF
                </span>
              </div>
              <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full">
                Ready To Use
              </span>
            </div>
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <div className="font-mono text-2xl font-black text-amber-300 tracking-wider">FREEONGKIRSBY</div>
                <div className="text-xs text-stone-300 mt-0.5">
                  Potongan ongkir 100% sampai Rp 18.000 / pengantaran
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCopyPromo('FREEONGKIRSBY')}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-900 font-bold text-xs flex items-center justify-center space-x-1.5 shadow cursor-pointer"
              >
                <i className="fa-solid fa-copy"></i>
                <span>Salin Kode</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-stone-800/80 p-3 rounded-xl border border-stone-700">
                <div className="text-stone-400 text-[10px]">Radius Jangkauan</div>
                <div className="font-bold text-white mt-1">15 KM dari Dapur Pusat</div>
              </div>
              <div className="bg-stone-800/80 p-3 rounded-xl border border-stone-700">
                <div className="text-stone-400 text-[10px]">Kampus Tercover</div>
                <div className="font-bold text-white mt-1">UNAIR A/B/C, ITS, UPN, UNESA</div>
              </div>
              <div className="bg-stone-800/80 p-3 rounded-xl border border-stone-700">
                <div className="text-stone-400 text-[10px]">Hemat Bulan Ini</div>
                <div className="font-bold text-emerald-400 mt-1">
                  Rp {totalSavedMonth.toLocaleString('id-ID')} Terhemat
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-stone-900 mb-3 flex items-center">
                <i className="fa-solid fa-circle-info text-amber-500 mr-2"></i>Cara Klaim Ongkir VIP
              </h3>
              <ul className="text-xs text-stone-600 space-y-2.5">
                <li className="flex items-start space-x-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                    1
                  </span>
                  <span>Pilih paket kukusan favorit di form order website atau WhatsApp.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                    2
                  </span>
                  <span>
                    Ketik kode voucher <strong className="text-stone-900">FREEONGKIRSBY</strong>.
                  </span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 font-bold flex items-center justify-center text-[10px] shrink-0 mt-0.5">
                    3
                  </span>
                  <span>Kurir kampus mengantarkan pesanan langsung ke kos atau lobi tanpa tagihan ongkir.</span>
                </li>
              </ul>
            </div>
            <a
              href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                `Halo Admin, saya ${profile.full_name} mau pesan pakai kode FREEONGKIRSBY!`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 rounded-xl shadow flex items-center justify-center space-x-2"
            >
              <i className="fa-brands fa-whatsapp"></i>
              <span>Pesan Sekarang Tanpa Ongkir</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 02. ASISTEN PRIBADI AI & DIET
  // ------------------------------------------------------------------
  if (activeTab === 'ai') {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLog = nutritionLogs.find((l) => l.log_date === todayStr);
    const todayCal = todayLog?.calories ?? 1350;
    const targetCal = profile.daily_calorie_target || 1800;
    const pct = Math.min(100, Math.round((todayCal / Math.max(1, targetCal)) * 100));

    const firstName = (profile.full_name || 'Member').split(' ')[0];

    return (
      <div id="tab-ai" className="vip-tab-content space-y-6 block">
        <TabHeader
          facilityNum="02"
          badgeText="Active 24/7 AI Bot"
          title="Asisten Pribadi AI & Diet Bot WhatsApp"
          subtitle="Konsultasi menu kalori harian, reminder jam makan siang kampus, dan pantau target nutrisi."
          onBack={onBackToOverview}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center text-lg">
                <i className="fa-solid fa-robot"></i>
              </div>
              <div>
                <div className="font-bold text-sm text-stone-900">Diet Coach CampusFit (WhatsApp)</div>
                <div className="text-xs text-stone-400">
                  Terhubung ke nomor {profile.phone_number || '+62 822-xxxx-8821'}
                </div>
              </div>
            </div>

            <div className="space-y-3 bg-stone-50 p-4 rounded-2xl border border-stone-200 text-xs">
              <div className="bg-white p-3 rounded-xl shadow-xs border border-stone-100">
                <div className="font-semibold text-stone-700 mb-1 flex items-center justify-between">
                  <span className="text-emerald-700 font-bold">
                    <i className="fa-solid fa-robot mr-1"></i> Rekomendasi Menu Siang Ini:
                  </span>
                  <span className="text-[10px] text-stone-400">10:45 WIB</span>
                </div>
                <p className="text-stone-600 italic">
                  &ldquo;Kak {firstName}, kamu ada jadwal kuliah siang di kampus. Kami siapkan Dada Ayam Kukus Jahe + Ubi Madu (420 kcal) biar stamina terjaga tanpa rasa kantuk gula tinggi!&rdquo;
                </p>
              </div>
              <div className="bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                <div className="text-emerald-900 font-bold mb-1">
                  Target Kalori Hari Ini: {todayCal.toLocaleString('id-ID')} / {targetCal.toLocaleString('id-ID')} kcal
                </div>
                <div className="w-full bg-emerald-200 h-2 rounded-full overflow-hidden">
                  <div className="bg-emerald-600 h-2 rounded-full" style={{ width: `${pct}%` }}></div>
                </div>
                <div className="text-[10px] text-emerald-800 mt-1">
                  Protein tercukupi {todayLog?.protein_g || 120}g • Serat {todayLog?.fiber_g || 35}g • Lemak jenuh &lt; 8g
                </div>
              </div>
            </div>

            <div className="mt-4">
              <a
                href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                  `Halo Diet Coach AI, saya ${profile.full_name} ingin konsultasi target kalori (${targetCal} kcal/hari).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 rounded-xl shadow flex items-center justify-center space-x-2"
              >
                <i className="fa-brands fa-whatsapp text-sm"></i>
                <span>Buka Chat Asisten AI di WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-stone-900">Konfigurasi Pengingat Kuliah &amp; Gizi</h3>
            <div className="space-y-3">
              {(
                [
                  {
                    field: 'reminder_lunch_enabled',
                    title: 'Pengingat Makan Siang (11.45 WIB)',
                    desc: 'Notifikasi WA 15 menit sebelum jam istirahat kuliah',
                    enabled: profile.reminder_lunch_enabled !== false,
                  },
                  {
                    field: 'reminder_hydration_enabled',
                    title: 'Alarm Hidrasi Air Putih (Tiap 2 Jam)',
                    desc: 'Membantu fokus belajar dan cegah dehidrasi di kelas',
                    enabled: profile.reminder_hydration_enabled !== false,
                  },
                  {
                    field: 'reminder_weekly_report',
                    title: 'Laporan Nutrisi Mingguan',
                    desc: 'Rekap mingguan asupan protein dan streak makan sehat',
                    enabled: profile.reminder_weekly_report !== false,
                  },
                ] as const
              ).map((item) => (
                <div
                  key={item.field}
                  className="flex items-center justify-between p-3.5 rounded-xl bg-stone-50 border border-stone-100 gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-stone-800">{item.title}</div>
                    <div className="text-[11px] text-stone-500">{item.desc}</div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={item.enabled}
                    onClick={() => onToggleReminder(item.field, !item.enabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      item.enabled ? 'bg-emerald-600' : 'bg-stone-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        item.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 03. KODE PROMO KHUSUS VIP
  // ------------------------------------------------------------------
  if (activeTab === 'promo') {
    const displayPromos = promoCodes.filter((p) => !p.code.toUpperCase().includes('ONGKIR'));
    return (
      <div id="tab-promo" className="vip-tab-content space-y-6 block">
        <TabHeader
          facilityNum="03"
          badgeText="Koleksi Kupon Eksklusif"
          badgeColor="amber"
          title="Dompet Kode Promo Khusus Member VIP"
          subtitle="Gunakan kupon khusus mahasiswa untuk pesanan mingguan atau patungan bareng teman kos."
          onBack={onBackToOverview}
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayPromos.map((promo, idx) => (
            <div
              key={promo.id}
              className={
                idx % 2 === 0
                  ? 'bg-stone-900 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden flex flex-col justify-between'
                  : 'bg-gradient-to-br from-emerald-800 to-stone-900 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden flex flex-col justify-between'
              }
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    idx % 2 === 0 ? 'text-amber-400' : 'text-emerald-300'
                  }`}
                >
                  {promo.title}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded ${
                    idx % 2 === 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-200'
                  }`}
                >
                  {promo.badge_label}
                </span>
              </div>
              <div className="my-2">
                <div className="text-2xl font-mono font-black text-white">{promo.code}</div>
                <p className="text-xs text-stone-300 mt-1">{promo.description}</p>
              </div>
              <div
                className={`pt-4 border-t flex items-center justify-between text-xs ${
                  idx % 2 === 0 ? 'border-stone-800' : 'border-emerald-700/50'
                }`}
              >
                <span className="text-stone-300">Berlaku s/d {promo.valid_until}</span>
                <button
                  type="button"
                  onClick={() => onCopyPromo(promo.code)}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer transition ${
                    idx % 2 === 0
                      ? 'bg-amber-400 hover:bg-amber-500 text-stone-950'
                      : 'bg-white hover:bg-stone-100 text-stone-900'
                  }`}
                >
                  Salin Kupon
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 04. BATCH PO KHUSUS MINGGUAN
  // ------------------------------------------------------------------
  if (activeTab === 'batch-po') {
    const remainingSlots = Math.max(0, batchMenu.total_quota - batchMenu.booked_quota);
    const quotaPct = Math.min(100, Math.round((batchMenu.booked_quota / Math.max(1, batchMenu.total_quota)) * 100));
    const packages: Array<{ name: 'Diet' | 'Balance' | 'Bulking'; price: number; desc: string }> = [
      { name: 'Diet', price: 20000, desc: '350 kcal • Dada ayam kukus + sayur' },
      { name: 'Balance', price: 27000, desc: '480 kcal • Ayam + Ubi Madu + Brokoli' },
      { name: 'Bulking', price: 33000, desc: '650 kcal • Double Protein + Karbo Kompleks' },
    ];

    const handleDirectBooking = async (e: React.FormEvent) => {
      e.preventDefault();
      await onSubmitBatchBooking({
        packageName: selectedPkg.name,
        packagePrice: selectedPkg.price,
        quantity: boxQty,
        campusLocation: campusLoc,
        notes: poNotes,
      });
      setPoNotes('');
    };

    return (
      <div id="tab-batch-po" className="vip-tab-content space-y-6 block">
        <TabHeader
          facilityNum="04"
          badgeText="Priority Quota Slot"
          badgeColor="amber"
          title="Batch Pre-Order Khusus VIP Mingguan"
          subtitle="Akses booking slot pre-order lebih awal 24 jam sebelum dibuka untuk pelanggan reguler."
          onBack={onBackToOverview}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white border border-stone-200 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full">
                {batchMenu.batch_label} ({batchMenu.period_label})
              </span>
              <span className="text-xs font-bold text-rose-600">
                <i className="fa-regular fa-clock mr-1"></i>
                {batchMenu.closes_at}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-bold text-stone-900">{batchMenu.title}</h3>
              <p className="text-xs text-stone-500 leading-relaxed mt-1">{batchMenu.description}</p>
            </div>

            <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200">
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="font-bold text-stone-800">Sisa Kuota Member VIP:</span>
                <span className="font-extrabold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full text-xs">
                  {remainingSlots} Slot Tersisa (Total {batchMenu.total_quota} Slot)
                </span>
              </div>
              <div className="w-full bg-stone-200 h-2.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-amber-500 h-2.5 rounded-full"
                  style={{ width: `${quotaPct}%` }}
                ></div>
              </div>
            </div>

            {/* Direct Booking Form */}
            <form onSubmit={handleDirectBooking} className="space-y-4 pt-2 border-t border-stone-100">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700">
                Pilih Paket &amp; Kunci Slot Sekarang
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {packages.map((pkg) => {
                  const isSel = selectedPkg.name === pkg.name;
                  return (
                    <button
                      key={pkg.name}
                      type="button"
                      onClick={() => setSelectedPkg({ name: pkg.name, price: pkg.price })}
                      className={`p-3 rounded-2xl border text-left transition cursor-pointer ${
                        isSel
                          ? 'bg-stone-900 text-white border-stone-900 shadow-md'
                          : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">{pkg.name}</span>
                        <span className={`text-xs font-extrabold ${isSel ? 'text-amber-400' : 'text-emerald-700'}`}>
                          Rp {pkg.price.toLocaleString('id-ID')}
                        </span>
                      </div>
                      <p className={`text-[10px] mt-1 ${isSel ? 'text-stone-300' : 'text-stone-500'}`}>{pkg.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Jumlah Box</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={boxQty}
                    onChange={(e) => setBoxQty(Math.max(1, Number(e.target.value)))}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-900 focus:outline-none focus:border-stone-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">Lokasi Drop-Off Kampus</label>
                  <select
                    value={campusLoc}
                    onChange={(e) => setCampusLoc(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-900 focus:outline-none focus:border-stone-900"
                  >
                    <option value="UNAIR Kampus B • Lobi FISIP">UNAIR Kampus B • Lobi FISIP</option>
                    <option value="ITS Sukolilo • Gedung Pusat">ITS Sukolilo • Gedung Pusat</option>
                    <option value="UPN Veteran Jatim • Lobi FEB">UPN Veteran Jatim • Lobi FEB</option>
                    <option value="UNESA Lidah Wetan • Rektorat">UNESA Lidah Wetan • Rektorat</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-700 mb-1">
                  Catatan Khusus (Opsional)
                </label>
                <input
                  type="text"
                  value={poNotes}
                  onChange={(e) => setPoNotes(e.target.value)}
                  placeholder="Contoh: Tanpa sambal / ubi dikukus lebih empuk"
                  className="w-full rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-stone-900"
                />
              </div>

              <button
                type="submit"
                disabled={isBookingLoading || remainingSlots <= 0}
                className="w-full bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white font-bold text-xs py-3 rounded-xl shadow flex items-center justify-center space-x-2 cursor-pointer"
              >
                <i className="fa-solid fa-basket-shopping"></i>
                <span>
                  {isBookingLoading
                    ? 'Memproses Booking...'
                    : `Kunci Slot Batch PO VIP (${boxQty}x ${selectedPkg.name} • Rp ${(
                        selectedPkg.price * boxQty
                      ).toLocaleString('id-ID')})`}
                </span>
              </button>
            </form>
          </div>

          <div className="space-y-4">
            <div className="bg-stone-50 border border-stone-200 rounded-3xl p-6">
              <h4 className="text-sm font-bold text-stone-900 mb-3">Keuntungan Early Access PO</h4>
              <ul className="text-xs text-stone-600 space-y-2.5">
                <li className="flex items-start space-x-2">
                  <i className="fa-solid fa-check text-emerald-600 mt-0.5"></i>
                  <span>Pasti dapat kuota menu best-seller yang sering sold out cepat.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <i className="fa-solid fa-check text-emerald-600 mt-0.5"></i>
                  <span>Bisa request tingkat kematangan ubi &amp; sayur tanpa biaya tambahan.</span>
                </li>
                <li className="flex items-start space-x-2">
                  <i className="fa-solid fa-check text-emerald-600 mt-0.5"></i>
                  <span>Prioritas urutan kurir kampus tiba tepat jam 11:30 WIB.</span>
                </li>
              </ul>
            </div>

            {/* Riwayat Booking User */}
            <div className="bg-white border border-stone-200 rounded-3xl p-5 shadow-sm">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-700 mb-3">
                Riwayat Booking PO Anda ({batchBookings.length})
              </h4>
              {batchBookings.length === 0 ? (
                <p className="text-xs text-stone-400 italic">Belum ada riwayat booking batch PO minggu ini.</p>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {batchBookings.map((b) => (
                    <div key={b.id} className="p-3 rounded-xl bg-stone-50 border border-stone-200 text-xs">
                      <div className="flex justify-between font-bold text-stone-900">
                        <span>
                          Paket {b.package_name} ({b.quantity} Box)
                        </span>
                        <span className="text-emerald-700">
                          Rp {(b.package_price * b.quantity).toLocaleString('id-ID')}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500 mt-0.5">{b.campus_location}</div>
                      <div className="flex justify-between items-center mt-1.5 text-[10px]">
                        <span className="font-mono text-stone-400">{b.id}</span>
                        <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">
                          Terkonfirmasi
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 05. HACK MAKANAN KOS (PDF)
  // ------------------------------------------------------------------
  if (activeTab === 'ebook') {
    return (
      <div id="tab-ebook" className="vip-tab-content space-y-6 block">
        <TabHeader
          facilityNum="05"
          badgeText="Exclusive E-Book"
          title="E-Book: Hack Makanan Kos Surabaya"
          subtitle="Panduan 50+ trik masak kukus modal rice cooker kecil di kamar kos mahasiswa."
          onBack={onBackToOverview}
        />
        <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="w-full max-w-[220px] mx-auto rounded-2xl overflow-hidden shadow-xl border border-stone-200">
            <img src={ebook.cover_url} alt={ebook.title} className="w-full h-auto object-cover" />
          </div>
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center space-x-2 text-xs">
              <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded font-bold">{ebook.version_label}</span>
              <span className="text-stone-500">
                Ukuran File: {ebook.file_size_label} • {ebook.pages_count} Halaman
              </span>
            </div>
            <h3 className="text-lg font-bold text-stone-900">Bab Utama yang Dibahas:</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-stone-700">
              {ebook.chapters.map((ch) => (
                <div key={ch.number} className="p-2.5 bg-stone-50 rounded-xl border border-stone-100">
                  <i
                    className={`fa-solid ${
                      ch.number === 1
                        ? 'fa-book-open text-emerald-600'
                        : ch.number === 2
                        ? 'fa-fire-burner text-amber-600'
                        : ch.number === 3
                        ? 'fa-bolt text-emerald-600'
                        : 'fa-heart-pulse text-amber-600'
                    } mr-1.5`}
                  ></i>
                  <strong>Bab {ch.number}:</strong> {ch.title}
                </div>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onDownloadEbook}
                disabled={isDownloadingEbook}
                className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs px-5 py-3 rounded-xl shadow transition-all cursor-pointer"
              >
                <i className="fa-solid fa-file-arrow-down"></i>
                <span>
                  {isDownloadingEbook
                    ? 'Menyiapkan Unduhan...'
                    : 'Unduh PDF Full Version (Gratis Member VIP)'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 06. DROP-OFF LOBI FAKULTAS
  // ------------------------------------------------------------------
  if (activeTab === 'dropoff') {
    const activeTracker = trackers.find((t) => t.campus_key === selectedCampusKey) || trackers[0];
    const timeline = [
      { time: '10.30 WIB', desc: 'Selesai Dikukus Segar di Dapur Pusat Dharmawangsa' },
      { time: '11.00 WIB', desc: 'Dikemas Rapi Thermal Bag Ramah Lingkungan' },
      {
        time: '11.20 WIB',
        desc: `Kurir ${activeTracker?.courier_name || 'Mas Bagus'} Sedang Menuju Gerbang ${
          activeTracker?.campus_label || 'Kampus'
        }`,
      },
      {
        time: '11.45 WIB',
        desc: `Siap Ambil di Meja Resepsionis / Satpam ${activeTracker?.faculty_lobby || 'Lobi Fakultas'}`,
      },
    ];

    return (
      <div id="tab-dropoff" className="vip-tab-content space-y-6 block">
        <TabHeader
          facilityNum="06"
          badgeText="Live Delivery Tracker"
          title="Drop-off Lobi Fakultas 12.00 WIB"
          subtitle="Pengantaran terjadwal tepat waktu ke meja resepsionis/satpam fakultas kamu."
          onBack={onBackToOverview}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white border border-stone-200 rounded-3xl p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap gap-1.5 mb-2">
              {trackers.map((t) => {
                const isSel = t.campus_key === activeTracker?.campus_key;
                return (
                  <button
                    key={t.campus_key}
                    type="button"
                    onClick={() => onSelectCampus(t.campus_key)}
                    className={
                      isSel
                        ? 'text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-600 text-white shadow-sm cursor-pointer'
                        : 'text-xs font-medium px-3 py-1.5 rounded-xl bg-stone-100 text-stone-600 hover:bg-stone-200 cursor-pointer'
                    }
                  >
                    {t.campus_label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-stone-800">Lokasi Antar Hari Ini:</div>
              <span className="bg-emerald-100 text-emerald-800 font-bold text-xs px-3 py-1 rounded-full">
                {activeTracker?.faculty_lobby}
              </span>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold text-stone-900">Estimasi Tiba di Lobi:</div>
                <div className="text-amber-800 font-extrabold text-sm">
                  {activeTracker?.eta_window || '11.30 - 12.00 WIB'} (Tepat Sebelum Jam Makan)
                </div>
              </div>
              <span className="bg-emerald-600 text-white font-bold text-[10px] px-2.5 py-1 rounded-full">
                On Schedule
              </span>
            </div>

            <div className="space-y-3 pt-2 text-xs">
              {timeline.map((step, i) => {
                const num = i + 1;
                const current = activeTracker?.current_step || 3;
                const isDone = num < current;
                const isCurrent = num === current;
                return (
                  <div
                    key={num}
                    className={`flex items-center space-x-3 ${
                      isDone
                        ? 'text-emerald-700 font-medium'
                        : isCurrent
                        ? 'text-stone-900 font-bold bg-stone-50 p-2.5 rounded-xl border border-stone-200'
                        : 'text-stone-400'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                        isDone
                          ? 'bg-emerald-100 text-emerald-700'
                          : isCurrent
                          ? 'bg-amber-500 text-white'
                          : 'bg-stone-100 text-stone-400'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          isDone ? 'fa-check' : isCurrent ? 'fa-motorcycle' : 'fa-box'
                        }`}
                      ></i>
                    </div>
                    <div>
                      <strong>{step.time}:</strong> {step.desc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-stone-50 border border-stone-200 rounded-3xl p-6 flex flex-col justify-between">
            <div className="space-y-3">
              <h4 className="text-sm font-bold text-stone-900">Info Kurir Kampus</h4>
              <div className="p-3 bg-white rounded-xl border border-stone-200 flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm">
                  {activeTracker?.courier_initials || 'MB'}
                </div>
                <div>
                  <div className="font-bold text-xs text-stone-900">
                    {activeTracker?.courier_name || 'Mas Bagus Setiawan'}
                  </div>
                  <div className="text-[11px] text-stone-500">
                    Kurir Khusus {activeTracker?.campus_label || 'Kampus B UNAIR'}
                  </div>
                </div>
              </div>
              <p className="text-xs text-stone-600">
                Jika ada perubahan titik lobi fakultas (misal pindah ke FIB atau FEB), segera kabari kurir via WhatsApp.
              </p>
            </div>
            <a
              href={`https://wa.me/${activeTracker?.courier_wa || waAdminNumber}?text=${encodeURIComponent(
                `Halo ${activeTracker?.courier_name || 'Mas Bagus'}, saya ${profile.full_name} ingin konfirmasi titik drop-off di ${activeTracker?.faculty_lobby}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 rounded-xl shadow flex items-center justify-center space-x-2"
            >
              <i className="fa-brands fa-whatsapp"></i>
              <span>WhatsApp Kurir {activeTracker?.courier_name || 'Mas Bagus'}</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 07. BONUS BRAIN FOOD BULANAN
  // ------------------------------------------------------------------
  if (activeTab === 'brain-food') {
    return (
      <div id="tab-brain-food" className="vip-tab-content space-y-6 block">
        <TabHeader
          facilityNum="07"
          badgeText="Monthly Free Perk"
          title="Bonus Bulanan: Omega-3 Brain Food Trail Mix"
          subtitle="Camilan bernutrisi tinggi untuk menunjang daya konsentrasi nugas dan persiapan ujian."
          onBack={onBackToOverview}
        />
        <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="rounded-2xl overflow-hidden shadow-lg border border-stone-200">
            <img
              src="https://images.unsplash.com/photo-1511690656952-34342bb7c2f2?auto=format&fit=crop&w=900&q=80"
              alt="Brain food mix"
              className="w-full h-64 object-cover"
            />
          </div>
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                1x Jatah Gratis Bulan Ini
              </span>
              <span className="text-xs text-stone-500">
                Status:{' '}
                <strong className={brainFoodClaim ? 'text-emerald-700' : 'text-amber-700'}>
                  {brainFoodClaim ? 'Sudah Diklaim ✓' : 'Belum Diklaim'}
                </strong>
              </span>
            </div>
            <h3 className="text-xl font-bold text-stone-900">Komposisi Premium Trail Mix:</h3>
            <ul className="text-xs text-stone-600 space-y-2">
              <li className="flex items-center space-x-2">
                <i className="fa-solid fa-check text-emerald-600"></i>
                <span>Walnut panggang oven (kaya omega-3 asam alfa-linolenat)</span>
              </li>
              <li className="flex items-center space-x-2">
                <i className="fa-solid fa-check text-emerald-600"></i>
                <span>Kacang almond renyah tanpa garam berlebih</span>
              </li>
              <li className="flex items-center space-x-2">
                <i className="fa-solid fa-check text-emerald-600"></i>
                <span>Biji labu (pumpkin seeds) tinggi seng &amp; magnesium</span>
              </li>
              <li className="flex items-center space-x-2">
                <i className="fa-solid fa-check text-emerald-600"></i>
                <span>Dark chocolate chips 70% kakao penangkal stres kuliah</span>
              </li>
            </ul>
            {brainFoodClaim ? (
              <button
                type="button"
                disabled
                className="w-full bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-xs py-3 rounded-xl flex items-center justify-center space-x-2 cursor-not-allowed"
              >
                <i className="fa-solid fa-circle-check"></i>
                <span>Sudah Diklaim Bulan Ini ✓</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClaimBrainFood}
                disabled={isClaimingBrainFood}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs py-3 rounded-xl shadow flex items-center justify-center space-x-2 cursor-pointer"
              >
                <i className="fa-solid fa-gift"></i>
                <span>
                  {isClaimingBrainFood
                    ? 'Memproses Klaim...'
                    : 'Klaim Otomatis Bersama Pesanan PO Minggu Ini'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------
  // 08. MEAL & CALORIE TRACKER
  // ------------------------------------------------------------------
  const streakCount = nutritionLogs.length > 0 ? Math.min(20, nutritionLogs.length) : 4;
  const monthProgressCount = Math.min(20, nutritionLogs.length > 0 ? nutritionLogs.length + 9 : 13);
  const monthProgressPct = Math.round((monthProgressCount / 20) * 100);
  const avgProt =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + b.protein_g, 0) / nutritionLogs.length)
      : 120;
  const avgCarb =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + b.carbs_g, 0) / nutritionLogs.length)
      : 180;
  const avgFib =
    nutritionLogs.length > 0
      ? Math.round(nutritionLogs.reduce((a, b) => a + b.fiber_g, 0) / nutritionLogs.length)
      : 35;

  const handleLogSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogNutrition({
      calories: Number(calInput) || 450,
      protein_g: Number(protInput) || 35,
      carbs_g: Number(carbInput) || 45,
      fiber_g: Number(fibInput) || 10,
      meal_note: mealNote.trim() || 'Menu Kukus CampusFit',
    });
  };

  return (
    <div id="tab-tracker" className="vip-tab-content space-y-6 block">
      <TabHeader
        facilityNum="08"
        badgeText="Streak & Macro Analytics"
        badgeColor="orange"
        title="Meal & Calorie Tracker — Student Nutrition"
        subtitle="Monitor konsistensi makan sehat di tengah padatnya jadwal kuliah semester ini."
        onBack={onBackToOverview}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-700">Current Streak:</span>
            <span className="text-xs font-extrabold text-orange-600 bg-orange-50 px-3 py-1 rounded-full">
              🔥 {streakCount} Hari Berturut-turut
            </span>
          </div>
          <div className="text-center py-4 bg-orange-50/50 rounded-2xl border border-orange-100">
            <div className="text-4xl font-black text-orange-600">{streakCount} Hari</div>
            <p className="text-xs text-stone-600 mt-1 font-medium">Konsisten makan bersih tanpa gorengan!</p>
          </div>
          <div className="text-xs text-stone-500 space-y-1.5">
            <div className="flex justify-between">
              <span>Target Bulanan:</span>
              <span className="font-bold text-stone-800">20 Hari Clean Eating</span>
            </div>
            <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
              <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${monthProgressPct}%` }}></div>
            </div>
            <div className="text-[10px] text-right text-stone-400">{monthProgressCount}/20 Hari tercapai</div>
          </div>
        </div>

        <div className="md:col-span-2 bg-white border border-stone-200 rounded-3xl p-6 shadow-sm space-y-5">
          <h3 className="text-sm font-bold text-stone-900">Statistik Rata-rata Makronutrisi Harian</h3>
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <div className="text-xs font-bold text-emerald-800">Protein</div>
              <div className="text-xl font-extrabold text-emerald-950 mt-1">{avgProt}g</div>
              <div className="text-[10px] text-emerald-700 mt-0.5">100% Target Harian</div>
            </div>
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center">
              <div className="text-xs font-bold text-amber-800">Karbohidrat Kompleks</div>
              <div className="text-xl font-extrabold text-amber-950 mt-1">{avgCarb}g</div>
              <div className="text-[10px] text-amber-700 mt-0.5">Ubi &amp; Nasi Merah</div>
            </div>
            <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-center">
              <div className="text-xs font-bold text-stone-700">Serat Alami</div>
              <div className="text-xl font-extrabold text-stone-900 mt-1">{avgFib}g</div>
              <div className="text-[10px] text-stone-500 mt-0.5">Sayur Kukus &amp; Biji</div>
            </div>
          </div>

          {/* Quick Form: Catat Kalori Hari Ini */}
          <form onSubmit={handleLogSubmit} className="p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-stone-900">Catat Kalori Hari Ini</div>
              <span className="text-[10px] text-emerald-700 font-semibold">Auto-sync ke Dashboard</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold text-stone-600 mb-0.5">Kalori (kcal)</label>
                <input
                  type="number"
                  value={calInput}
                  onChange={(e) => setCalInput(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-stone-600 mb-0.5">Protein (g)</label>
                <input
                  type="number"
                  value={protInput}
                  onChange={(e) => setProtInput(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-stone-600 mb-0.5">Karbo (g)</label>
                <input
                  type="number"
                  value={carbInput}
                  onChange={(e) => setCarbInput(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-stone-600 mb-0.5">Serat (g)</label>
                <input
                  type="number"
                  value={fibInput}
                  onChange={(e) => setFibInput(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-2.5 py-1.5 text-xs font-bold text-stone-900"
                />
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={mealNote}
                onChange={(e) => setMealNote(e.target.value)}
                placeholder="Catatan menu hari ini..."
                className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs text-stone-900"
              />
              <button
                type="submit"
                disabled={isLoggingNutrition}
                className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <i className="fa-solid fa-plus"></i>
                <span>{isLoggingNutrition ? 'Menyimpan...' : 'Simpan Log Hari Ini'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
