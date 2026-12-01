import React, { useState, useEffect } from 'react';
import { UserProfile, VipPromoCode, VoucherUsage, BatchPoItem } from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';

interface KodePromoTabProps {
  profile: UserProfile;
  voucherUsages: VoucherUsage[];
  onApplyPromoToBatchPo: (code: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  onBackToOverview: () => void;
}

const DEFAULT_VIP_PROMOS: VipPromoCode[] = [
  {
    id: 'vp-1',
    code: 'VIPHEMAT10',
    category: 'harian',
    title: 'Diskon Harian Batch PO',
    description: 'Potongan instan berlaku untuk semua menu diet kukus harian siang & malam di batch aktif.',
    discount_type: 'flat',
    discount_amount: 10000,
    min_spend: 35000,
    max_uses_per_user: 5,
    value_headline: 'Rp 10.000',
    value_sublabel: 'OFF',
    terms_row_1_label: 'Min. Belanja:',
    terms_row_1_value: 'Rp 35.000',
    terms_row_2_label: 'Berlaku Hingga:',
    terms_row_2_value: '30 Nov 2026',
    badge_label: 'Potongan Langsung',
    valid_until: '30 Nov 2026',
    is_vip_only: true,
    is_active: true,
  },
  {
    id: 'vp-2',
    code: 'KOSBARENG25',
    category: 'grup',
    title: 'Patungan Teman Kosan',
    description: 'Spesial pesan bareng 1 alamat lobi atau kos. Minimal gabungan 3 boks meal kukus dalam 1 checkout.',
    discount_type: 'flat',
    discount_amount: 25000,
    min_spend: 65000,
    min_qty: 3,
    max_uses_per_user: null,
    value_headline: 'Rp 25.000',
    value_sublabel: 'OFF',
    terms_row_1_label: 'Syarat Order:',
    terms_row_1_value: 'Min. 3 Box (≥ Rp 65.000)',
    terms_row_2_label: 'Drop Point:',
    terms_row_2_value: 'Lobi Kampus / 1 Alamat Kos',
    badge_label: 'Diskon Rombongan',
    valid_until: '31 Des 2026',
    is_vip_only: true,
    is_active: true,
  },
  {
    id: 'vp-3',
    code: 'CLEANBULANAN',
    category: 'bulanan',
    title: 'Paket Bulanan 20 Hari',
    description: 'Kembalian saldo otomatis ke dompet Kukusyuk untuk perpanjangan makan siang sehat semester ini.',
    discount_type: 'percent',
    discount_amount: 20,
    min_spend: 120000,
    max_discount: 45000,
    max_uses_per_user: 8,
    value_headline: '20% KOIN',
    value_sublabel: 'CASHBACK',
    terms_row_1_label: 'Paket:',
    terms_row_1_value: 'Batch 20 Hari Makan Siang',
    terms_row_2_label: 'Maks Cashback:',
    terms_row_2_value: 'Rp 45.000 Saldo',
    badge_label: 'Cashback Langganan',
    valid_until: '31 Des 2026',
    is_vip_only: true,
    is_active: true,
  },
  {
    id: 'vp-4',
    code: 'FITSNACKFREE',
    category: 'snack',
    title: 'Brain Food Snack Cup',
    description: '1 Cup Ekstra Roasted Almond & Dark Chocolate 70% per pesanan Salmon Ponzu atau Tuna Teriyaki.',
    discount_type: 'item',
    discount_amount: 15000,
    min_spend: 28000,
    max_uses_per_user: null,
    value_headline: 'GRATIS',
    value_sublabel: 'SNACK ALMOND',
    terms_row_1_label: 'Syarat Menu:',
    terms_row_1_value: 'Min. 1 Box Ikan/Seafood',
    terms_row_2_label: 'Nilai Bonus:',
    terms_row_2_value: 'Senilai Rp 15.000',
    badge_label: 'Bonus Spesial',
    valid_until: '31 Des 2026',
    is_vip_only: true,
    is_active: true,
  },
  {
    id: 'vp-5',
    code: 'MIDTERMFUEL',
    category: 'harian',
    title: 'High-Protein Ayam Steam',
    description: 'Meningkatkan daya konsentrasi belajar malam. Berlaku untuk varian Dada Ayam Herbal & Sambal Matah.',
    discount_type: 'percent',
    discount_amount: 30,
    min_spend: 30000,
    max_discount: 12000,
    max_uses_per_user: 4,
    value_headline: 'DISKON 30%',
    value_sublabel: 'BOOSTER UTS',
    terms_row_1_label: 'Maks Potongan:',
    terms_row_1_value: 'Rp 12.000',
    terms_row_2_label: 'Fasilitas:',
    terms_row_2_value: 'Free Ice Lemongrass Tea',
    badge_label: 'Pekan Ujian Kampus',
    valid_until: '30 Nov 2026',
    is_vip_only: true,
    is_active: true,
  },
  {
    id: 'vp-6',
    code: 'GYMPARTNER30',
    category: 'merchant',
    title: 'Gym Pass & Fitness Mitra',
    description: 'Akses seharian penuh alat gym dan loker di ReFIT Kertajaya & Celebrity Fitness Grand City Surabaya.',
    discount_type: 'percent',
    discount_amount: 30,
    min_spend: 0,
    max_uses_per_user: null,
    value_headline: '30% OFF',
    value_sublabel: 'DAY PASS',
    terms_row_1_label: 'Cara Pakai:',
    terms_row_1_value: 'Tunjukkan Barcode ke Resepsionis',
    terms_row_2_label: 'Berlaku:',
    terms_row_2_value: 'Hari Senin - Minggu',
    badge_label: 'Merchant Mitra',
    valid_until: '31 Des 2026',
    is_vip_only: true,
    is_active: true,
  },
];

const DEFAULT_SIM_MENUS: Array<{ label: string; price: number }> = [
  { label: 'Ayam Kukus Dada Jahe Wangi (Rp 28.000)', price: 28000 },
  { label: 'Salmon Ponzu Steamed Fillet (Rp 32.000)', price: 32000 },
  { label: 'Dori Lemon Steam Segar (Rp 28.000)', price: 28000 },
  { label: 'Sapi Rendang Steam Sehat (Rp 30.000)', price: 30000 },
  { label: 'Paket Bundling 5 Hari Kerja (Rp 130.000)', price: 130000 },
];

const DEFAULT_VOUCHER_USAGES: VoucherUsage[] = [
  {
    id: 'vu-def-1',
    user_id: 'default',
    promo_code: 'VIPHEMAT10',
    saved_amount: 10000,
    order_description: '2x Salmon Ponzu Clean Bowl (Batch 42 UNAIR B)',
    menu_summary: '2x Salmon Ponzu Clean Bowl (Batch 42 UNAIR B)',
    status: 'Berhasil Digunakan',
    used_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'vu-def-2',
    user_id: 'default',
    promo_code: 'KOSBARENG25',
    saved_amount: 25000,
    order_description: '4x Ayam Jahe Steamed + Tumis Brokoli (Kos Pucang Anom)',
    menu_summary: '4x Ayam Jahe Steamed + Tumis Brokoli (Kos Pucang Anom)',
    status: 'Berhasil Digunakan',
    used_at: new Date(Date.now() - 6 * 86400000).toISOString(),
  },
  {
    id: 'vu-def-3',
    user_id: 'default',
    promo_code: 'VIPHEMAT10',
    saved_amount: 10000,
    order_description: '2x Dori Steamed Lemon Herb (Lobi FEB UNAIR B)',
    menu_summary: '2x Dori Steamed Lemon Herb (Lobi FEB UNAIR B)',
    status: 'Berhasil Digunakan',
    used_at: new Date(Date.now() - 10 * 86400000).toISOString(),
  },
];

export const KodePromoTab: React.FC<KodePromoTabProps> = ({
  profile,
  voucherUsages,
  onApplyPromoToBatchPo,
  onShowToast,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  const [promos, setPromos] = useState<VipPromoCode[]>(DEFAULT_VIP_PROMOS);
  const [simMenus, setSimMenus] = useState<Array<{ label: string; price: number }>>(DEFAULT_SIM_MENUS);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Simulator State
  const [selectedMenuPrice, setSelectedMenuPrice] = useState<number>(32000);
  const [simQty, setSimQty] = useState<number>(2);
  const [selectedSimVoucher, setSelectedSimVoucher] = useState<string>('VIPHEMAT10');

  useEffect(() => {
    const loadPromoAndMenus = async () => {
      try {
        const { data: promoData } = await supabase
          .from('promo_codes')
          .select('*')
          .eq('is_vip_only', true)
          .eq('is_active', true);

        if (promoData && promoData.length > 0) {
          const filtered = (promoData as VipPromoCode[]).filter(
            (p) => p.category !== 'membership' && !p.code.toUpperCase().includes('ONGKIR')
          );
          if (filtered.length > 0) {
            setPromos(filtered);
            setSelectedSimVoucher(filtered[0].code);
          }
        }
      } catch {
        // keep defaults
      }

      try {
        const { data: items } = await supabase
          .from('batch_po_items')
          .select('*')
          .order('sort_order', { ascending: true });
        if (items && items.length > 0) {
          const mapped = (items as BatchPoItem[]).map((it) => ({
            label: `${it.title} (Rp ${it.vip_price.toLocaleString('id-ID')})`,
            price: it.vip_price,
          }));
          setSimMenus(mapped);
          setSelectedMenuPrice(mapped[0].price);
        }
      } catch {
        // keep defaults
      }
    };

    loadPromoAndMenus();
  }, []);

  const displayUsages = voucherUsages.length > 0 ? voucherUsages : DEFAULT_VOUCHER_USAGES;
  const totalSaved = displayUsages.reduce((sum, u) => sum + (u.saved_amount || 0), 0);

  const countByCat = (cat: string) =>
    cat === 'all' ? promos.length : promos.filter((p) => p.category === cat).length;

  const filteredPromos =
    activeCategory === 'all' ? promos : promos.filter((p) => p.category === activeCategory);

  const handleCopySingle = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore
    }
    setCopiedCode(code);
    onShowToast(`Kode "${code}" berhasil disalin!`, 'success');
    setTimeout(() => setCopiedCode(null), 1500);
  };

  const handleCopyAll = async () => {
    const allCodes = promos.map((p) => p.code).join(', ');
    try {
      await navigator.clipboard.writeText(allCodes);
    } catch {
      // ignore
    }
    onShowToast(`Semua ${promos.length} kode voucher VIP berhasil disalin!`, 'success');
  };

  // Simulator Calculations
  const simSubtotal = selectedMenuPrice * simQty;
  const activeSimPromoObj = promos.find((p) => p.code === selectedSimVoucher);
  let simDiscount = 0;
  let simNote = '';

  if (activeSimPromoObj) {
    const minSpend = activeSimPromoObj.min_spend || 0;
    const minQty = activeSimPromoObj.min_qty || 1;
    if (simSubtotal < minSpend) {
      simNote = `(Min. belanja Rp ${minSpend.toLocaleString('id-ID')} belum terpenuhi)`;
    } else if (simQty < minQty) {
      simNote = `(Wajib minimal ${minQty} boks)`;
    } else if (activeSimPromoObj.discount_type === 'flat') {
      simDiscount = activeSimPromoObj.discount_amount;
    } else if (activeSimPromoObj.discount_type === 'percent') {
      const raw = Math.round((simSubtotal * activeSimPromoObj.discount_amount) / 100);
      simDiscount = activeSimPromoObj.max_discount ? Math.min(raw, activeSimPromoObj.max_discount) : raw;
      if (activeSimPromoObj.code === 'CLEANBULANAN') {
        simNote = ' (Cashback Saldo Dompet)';
      }
    } else if (activeSimPromoObj.discount_type === 'item') {
      simDiscount = 0;
      simNote = ' + Gratis 1 Porsi Snack Almond!';
    }
  }

  const simFinalTotal = Math.max(0, simSubtotal - simDiscount);

  const formatUsageDate = (iso: string) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()} • ${String(d.getHours()).padStart(
      2,
      '0'
    )}:${String(d.getMinutes()).padStart(2, '0')} WIB`;
  };

  const getBadgeStyle = (cat?: string) => {
    switch (cat) {
      case 'grup':
        return 'bg-secondary-container text-on-secondary-container';
      case 'bulanan':
        return 'bg-tertiary text-white';
      case 'snack':
        return 'bg-secondary-fixed text-on-secondary-fixed';
      case 'merchant':
        return 'bg-surface-container-highest text-on-surface';
      default:
        return 'bg-primary-container text-on-primary';
    }
  };

  const getHeadlineColor = (cat?: string) => {
    switch (cat) {
      case 'grup':
        return 'text-on-secondary-container';
      case 'bulanan':
      case 'merchant':
        return 'text-tertiary';
      default:
        return 'text-primary';
    }
  };

  return (
    <div id="tab-promo" className="flex flex-col w-full gap-6 pb-8 font-sans text-on-surface">
      {/* Header & Metadata Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface-container-lowest p-4 rounded-xl shadow-sm">
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] uppercase font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">military_tech</span>
              CampusFit Gold Tier
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-semibold">
              {profile.campus_name || 'UNAIR Kampus B'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container/10 text-primary-container text-[11px] font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">autorenew</span>
              Reset Kuota: Tiap Awal Bulan
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Kelola voucher berhemat mahasiswa aktif. Salin kode instan ke checkout PO Kukusyuk &amp; Merchant Mitra.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0 self-start md:self-auto bg-surface-container px-4 py-2.5 rounded-lg">
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">
              Status Hak VIP
            </span>
            <span className="font-display text-lg text-primary font-bold">{promos.length} Kupon Siap Pakai</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]">local_activity</span>
          </div>
        </div>
      </div>

      {/* Hero Highlight Section */}
      <div className="relative overflow-hidden rounded-xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-primary-container/5 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute right-1/3 -top-10 w-48 h-48 bg-secondary-fixed/20 rounded-full blur-2xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col lg:flex-row justify-between gap-6">
          {/* Left Copy */}
          <div className="max-w-2xl flex flex-col gap-2.5">
            <div className="inline-flex items-center gap-2 text-primary text-xs font-bold">
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span>PROGRAM MAHASISWA ANTI BONCOS BULAN INI</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
              Kode Promo &amp; Voucher Khusus VIP
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              Nikmati potongan harga eksklusif untuk setiap batch PO mingguan, paket langganan makan sehat, diskon patungan teman sekos, serta voucher merchant mitra kebugaran di Surabaya.
            </p>
            <div className="flex items-center gap-2.5 pt-1 flex-wrap">
              <button
                type="button"
                onClick={handleCopyAll}
                className="px-4 py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold flex items-center gap-2 hover:bg-primary transition-all shadow-sm cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">content_copy</span>
                Salin Semua Kode Aktif
              </button>
              <a
                href="#simulator-section"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('simulator-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-4 py-2.5 rounded-lg bg-surface-container-high text-on-surface text-xs font-bold flex items-center gap-2 hover:bg-surface-variant transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">calculate</span>
                Simulasi Hitung Diskon
              </a>
            </div>
          </div>

          {/* Right Savings Visual Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-3 flex-shrink-0 w-full lg:w-auto">
            <div className="flex flex-col justify-between p-4 bg-surface-container rounded-lg min-w-[160px]">
              <div className="flex items-center justify-between text-on-surface-variant mb-1">
                <span className="text-[11px] font-bold">Hemat Kupon</span>
                <span className="material-symbols-outlined text-[18px] text-primary">savings</span>
              </div>
              <div>
                <span className="font-display text-lg text-primary font-bold block">
                  Rp {totalSaved.toLocaleString('id-ID')}
                </span>
                <span className="text-[11px] text-on-surface-variant">Dari {displayUsages.length}x order sukses</span>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4 bg-surface-container rounded-lg min-w-[160px]">
              <div className="flex items-center justify-between text-on-surface-variant mb-1">
                <span className="text-[11px] font-bold">Potongan Max</span>
                <span className="material-symbols-outlined text-[18px] text-tertiary">percent</span>
              </div>
              <div>
                <span className="font-display text-lg text-tertiary font-bold block">s/d 50%</span>
                <span className="text-[11px] text-on-surface-variant">Min. 15% garansi</span>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4 bg-secondary-container/30 rounded-lg min-w-[160px]">
              <div className="flex items-center justify-between text-on-secondary-container mb-1">
                <span className="text-[11px] font-bold">Kupon Tersedia</span>
                <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
              </div>
              <div>
                <span className="font-display text-lg text-on-secondary-container font-bold block">
                  {promos.length} Voucher
                </span>
                <span className="text-[11px] text-on-secondary-container">100% tervalidasi</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { key: 'all', label: 'Semua Voucher' },
            { key: 'harian', label: 'Menu Harian PO' },
            { key: 'bulanan', label: 'Paket Bulanan' },
            { key: 'grup', label: 'Patungan Kos & Grup' },
            { key: 'snack', label: 'Free Item & UTS' },
            { key: 'merchant', label: 'Mitra Gym Surabaya' },
          ] as const
        ).map((tab) => {
          const isActive = activeCategory === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveCategory(tab.key)}
              className={`px-4 py-2 rounded-full text-xs transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-primary-container text-on-primary font-bold shadow-sm'
                  : 'bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container font-semibold'
              }`}
            >
              {tab.label} ({countByCat(tab.key)})
            </button>
          );
        })}
      </div>

      {/* Main Grid: Voucher Ticket Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredPromos.map((promo) => {
          const usedCount = displayUsages.filter((u) => u.promo_code === promo.code).length;
          const quotaText =
            promo.max_uses_per_user != null
              ? `Sisa Kuota: ${Math.max(0, promo.max_uses_per_user - usedCount)}/${promo.max_uses_per_user}`
              : 'Uncapped Kuota';
          const isCopied = copiedCode === promo.code;

          return (
            <div
              key={promo.id}
              className="group relative bg-surface-container-lowest rounded-xl flex flex-col justify-between shadow-sm overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-md border border-stone-200/60"
            >
              <div className="p-4 flex flex-col gap-3 relative">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold whitespace-nowrap ${getBadgeStyle(
                      promo.category
                    )}`}
                  >
                    {promo.badge_label}
                  </span>
                  <span className="text-[11px] text-on-surface-variant flex items-center gap-1 font-semibold whitespace-nowrap">
                    <span className="material-symbols-outlined text-[15px] text-primary">check_circle</span>
                    {quotaText}
                  </span>
                </div>

                <div>
                  {/* Fixed Headline Wrapping */}
                  <div className={`flex flex-wrap items-baseline gap-1.5 ${getHeadlineColor(promo.category)}`}>
                    <span className="font-display text-xl font-bold whitespace-nowrap">
                      {promo.value_headline || `Rp ${promo.discount_amount.toLocaleString('id-ID')}`}
                    </span>
                    <span className="text-xs font-bold text-on-surface-variant whitespace-nowrap">
                      {promo.value_sublabel || 'OFF'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-on-surface mt-0.5">{promo.title}</h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant mt-1">{promo.description}</p>
                </div>

                <div className="flex flex-col gap-1 pt-1 bg-surface-container/60 p-2.5 rounded-lg">
                  <div className="flex items-center justify-between text-on-surface-variant text-[11px]">
                    <span>{promo.terms_row_1_label || 'Min. Belanja:'}</span>
                    <span className="font-bold text-on-surface">
                      {promo.terms_row_1_value || `Rp ${(promo.min_spend || 0).toLocaleString('id-ID')}`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-on-surface-variant text-[11px]">
                    <span>{promo.terms_row_2_label || 'Berlaku Hingga:'}</span>
                    <span className="font-bold text-on-surface">{promo.terms_row_2_value || promo.valid_until}</span>
                  </div>
                </div>
              </div>

              {/* Ticket Perforated Separator */}
              <div className="relative flex items-center justify-between px-2 py-1">
                <div className="w-4 h-8 bg-brand-cream rounded-r-full -ml-3 shadow-inner"></div>
                <div className="flex-1 border-t-2 border-dashed border-surface-container-high mx-2"></div>
                <div className="w-4 h-8 bg-brand-cream rounded-l-full -mr-3 shadow-inner"></div>
              </div>

              {/* Voucher Bottom & Copy */}
              <div className="p-4 pt-1 flex items-center justify-between gap-2">
                <div className="bg-surface-container px-3 py-1.5 rounded-lg flex items-center">
                  <span className="text-xs tracking-wider font-bold text-on-surface font-mono whitespace-nowrap">
                    {promo.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopySingle(promo.code)}
                  className="px-3.5 py-1.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold hover:bg-primary transition-colors flex items-center gap-1 shadow-sm whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">{isCopied ? 'check' : 'content_copy'}</span>
                  <span>{isCopied ? 'Tersalin ✓' : 'Salin'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Voucher Simulator & Calculator (7 / 5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-2" id="simulator-section">
        {/* Simulator Form Panel (7 cols) */}
        <div className="lg:col-span-7 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">calculate</span>
              </div>
              <h2 className="font-display text-lg text-on-surface font-bold">Kalkulator Simulasi Diskon VIP</h2>
            </div>
            <span className="text-[11px] font-bold text-on-surface-variant bg-surface-container px-2.5 py-1 rounded">
              Live Calculator
            </span>
          </div>

          <p className="text-xs sm:text-sm text-on-surface-variant">
            Rencanakan pesanan makan siang kamu untuk mengoptimalkan kupon potongan harga sebelum checkout di batch mingguan.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-on-surface font-bold">Pilihan Menu Kukus</label>
              <select
                value={selectedMenuPrice}
                onChange={(e) => setSelectedMenuPrice(Number(e.target.value))}
                className="w-full bg-surface-container px-3 py-2.5 rounded-lg text-xs sm:text-sm text-on-surface outline-none focus:bg-surface-container-high transition-colors font-semibold"
              >
                {simMenus.map((m, idx) => (
                  <option key={idx} value={m.price}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-on-surface font-bold">Jumlah Boks (Porsi)</label>
              <div className="flex items-center bg-surface-container rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSimQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">remove</span>
                </button>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={simQty}
                  onChange={(e) => setSimQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  className="w-full text-center bg-transparent font-display text-base text-on-surface font-bold outline-none py-1"
                />
                <button
                  type="button"
                  onClick={() => setSimQty((q) => Math.min(20, q + 1))}
                  className="w-10 h-10 flex items-center justify-center text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">add</span>
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-on-surface font-bold">Pilih Voucher Aktif</label>
            <select
              value={selectedSimVoucher}
              onChange={(e) => setSelectedSimVoucher(e.target.value)}
              className="w-full bg-surface-container px-3 py-2.5 rounded-lg text-xs sm:text-sm text-on-surface outline-none focus:bg-surface-container-high transition-colors font-semibold"
            >
              {promos.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} - {p.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-start gap-2 bg-surface-container/50 p-3 rounded-lg">
            <span className="material-symbols-outlined text-[18px] text-primary flex-shrink-0 mt-0.5">info</span>
            <p className="text-xs text-on-surface-variant">
              Perhitungan ini berlaku otomatis saat melakukan checkout di aplikasi web Kukusyuk dengan pengantaran Lobi {profile.campus_name || 'Kampus'}.
            </p>
          </div>
        </div>

        {/* Simulator Output Summary Panel (5 cols) */}
        <div className="lg:col-span-5 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between">
          <div className="flex flex-col gap-3">
            <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">
              Rincian Perhitungan
            </span>

            <div className="flex flex-col gap-2.5 divide-y divide-surface-container">
              <div className="flex justify-between items-center pt-2">
                <span className="text-xs text-on-surface-variant">Harga Normal ({simQty} Boks)</span>
                <span className="text-xs text-on-surface font-bold">Rp {simSubtotal.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <div className="flex items-center gap-1">
                  <span className="text-xs text-primary font-medium">Diskon Kupon VIP</span>
                  <span className="material-symbols-outlined text-[15px] text-primary">verified</span>
                </div>
                <span className="text-xs text-primary font-bold">
                  {simDiscount > 0 ? `- Rp ${simDiscount.toLocaleString('id-ID')}` : `Rp 0 ${simNote}`}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2">
                <span className="text-xs text-on-surface-variant">Ongkir Lobi Kampus</span>
                <span className="text-xs text-primary font-bold">GRATIS (VIP)</span>
              </div>
            </div>

            <div className="bg-surface-container p-4 rounded-lg flex flex-col gap-1">
              <span className="text-[11px] text-on-surface-variant font-semibold">Total Akhir yang Dibayar:</span>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-2xl sm:text-3xl text-primary font-bold">
                  Rp {simFinalTotal.toLocaleString('id-ID')}
                </span>
                {simDiscount > 0 && (
                  <span className="text-xs text-on-surface-variant line-through">
                    Rp {simSubtotal.toLocaleString('id-ID')}
                  </span>
                )}
              </div>
            </div>

            <div className="bg-secondary-container/40 p-3 rounded-lg flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-on-secondary-container">eco</span>
              <p className="text-xs text-on-secondary-container font-bold">
                {simDiscount > 0
                  ? `Hemat Mahasiswa: Kamu hemat Rp ${simDiscount.toLocaleString('id-ID')} untuk pesanan ini!${simNote}`
                  : simNote
                  ? `Status Kupon: ${simNote}`
                  : 'Pilih kupon aktif untuk melihat total hematmu.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onApplyPromoToBatchPo(selectedSimVoucher)}
            className="w-full mt-4 py-3 rounded-lg bg-primary-container text-on-primary text-xs font-bold flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">shopping_cart_checkout</span>
            Gunakan Kupon Ini di PO Sekarang
          </button>
        </div>
      </div>

      {/* Coupon Usage History Table */}
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg text-on-surface font-bold">Riwayat Pemakaian Kupon VIP</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Catatan penghematan pesanan mahasiswa semester berjalan.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-bold flex items-center gap-1.5 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-primary inline-block"></span>
            Total {displayUsages.length} Transaksi Berhasil
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="bg-surface-container text-on-surface-variant text-[11px] uppercase font-bold">
                <th className="px-4 py-3 rounded-l-lg">Tanggal &amp; Jam</th>
                <th className="px-4 py-3">Kode Kupon</th>
                <th className="px-4 py-3">Rincian Menu Batch</th>
                <th className="px-4 py-3">Nilai Hemat</th>
                <th className="px-4 py-3 rounded-r-lg">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {displayUsages.map((u) => (
                <tr key={u.id} className="hover:bg-surface-container/50 transition-colors">
                  <td className="px-4 py-3 text-on-surface font-medium whitespace-nowrap">
                    {formatUsageDate(u.used_at)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="bg-surface-container px-2 py-1 rounded text-xs font-bold text-on-surface font-mono">
                      {u.promo_code}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-on-surface">{u.menu_summary || u.order_description}</td>
                  <td className="px-4 py-3 font-bold text-primary whitespace-nowrap">
                    - Rp {(u.saved_amount || 0).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                      <span className="material-symbols-outlined text-[13px]">check</span>
                      {u.status || 'Berhasil Digunakan'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Helper Banner */}
      <div className="bg-surface-container p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[22px]">support_agent</span>
          </div>
          <div>
            <p className="font-display text-base text-on-surface font-bold">
              Kupon tidak bisa digunakan saat checkout?
            </p>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Hubungi Student Ambassador Kukusyuk Surabaya melalui WhatsApp VIP Care.
            </p>
          </div>
        </div>
        <a
          href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
            `Halo PIC Kampus Kukusyuk, saya ${profile.full_name} (${profile.member_code || 'VIP'}) mengalami kendala penggunaan kupon promo.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-lg bg-surface-container-lowest text-on-surface text-xs font-bold hover:bg-surface-container-high transition-colors whitespace-nowrap flex items-center gap-2 shadow-sm"
        >
          <span className="material-symbols-outlined text-[18px]">chat</span>
          Hubungi PIC Kampus
        </a>
      </div>
    </div>
  );
};
