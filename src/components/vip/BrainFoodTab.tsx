import React, { useMemo, useState } from 'react';
import {
  Award,
  Brain,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  ExternalLink,
  Gift,
  HeartPulse,
  Info,
  Loader2,
  MapPin,
  MessageSquare,
  Package,
  ShieldCheck,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { BatchPoMenu, BrainFoodClaim, UserProfile } from '../../types/vip';

interface BrainFoodTabProps {
  profile: UserProfile;
  claims: BrainFoodClaim[];
  activeMenu: BatchPoMenu | null;
  onClaimSuccess: (newClaim: BrainFoodClaim) => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

interface BrainFoodVariant {
  id: 'A' | 'B' | 'C';
  badge: string;
  name: string;
  fullName: string;
  ingredientsShort: string;
  optimalFor: string;
  imageUrl: string;
  omega3: string;
  omega3Note: string;
  magnesium: string;
  magnesiumNote: string;
  polyphenol: string;
  polyphenolNote: string;
  calories: string;
  caloriesNote: string;
  compositionDetail: string;
}

const VARIANTS: BrainFoodVariant[] = [
  {
    id: 'A',
    badge: 'Varian A (Rekomendasi)',
    name: 'Deep Focus Mix',
    fullName: 'Deep Focus Trail Mix & Artisan Dark Choco',
    ingredientsShort: 'Walnut, Almond, Pumpkin Seeds, & 70% Bali Cocoa Nibs.',
    optimalFor: 'Optimal untuk: Hafalan & Nalar Ujian',
    imageUrl: 'https://images.unsplash.com/photo-1599599810769-bcde5a160d32?auto=format&fit=crop&w=600&q=80',
    omega3: '1.8 g',
    omega3Note: 'ALA Ketajaman Fokus',
    magnesium: '120 mg',
    magnesiumNote: 'Cegah Saraf Kepala Tegang',
    polyphenol: '450 mg',
    polyphenolNote: 'Aliran Darah Otak',
    calories: '195 kkal',
    caloriesNote: 'Indeks Glikemik Rendah',
    compositionDetail:
      'California Walnuts panggang, Raw California Almonds, Biji Labu (Pumpkin Seeds tinggi Seng), 70% Single Origin Cocoa Nibs Bali, dan Wild Cranberries kering tanpa sukrosa.',
  },
  {
    id: 'B',
    badge: 'Varian B',
    name: 'Memory Booster Berry',
    fullName: 'Memory Booster Wild Berry & Chia Crunch',
    ingredientsShort: 'Dried Wild Blueberries, Chia Crumble, & Roasted Cashews.',
    optimalFor: 'Optimal untuk: Coding & Olah Data Skripsi',
    imageUrl: 'https://images.unsplash.com/photo-1606923829579-0cb981a83e2e?auto=format&fit=crop&w=600&q=80',
    omega3: '2.1 g',
    omega3Note: 'Chia ALA + Antosianin',
    magnesium: '105 mg',
    magnesiumNote: 'Stabilitas Energi Kognitif',
    polyphenol: '520 mg',
    polyphenolNote: 'Antioksidan Wild Berry',
    calories: '185 kkal',
    caloriesNote: 'Serat Tinggi 6g',
    compositionDetail:
      'Wild Blueberries kering beku (freeze-dried), Chia Seed Oat Crumble tanpa gula, Kacang Mede panggang oven suhu rendah, dan Flaxseed renyah kaya lignan.',
  },
  {
    id: 'C',
    badge: 'Varian C',
    name: 'Matcha Zen Bites',
    fullName: 'Matcha Zen Edamame & Soynut Crunch',
    ingredientsShort: 'Matcha Glazed Edamame, Crispy Soynuts, & Sesame.',
    optimalFor: 'Optimal untuk: Mengurangi Gelisah Presentasi',
    imageUrl: 'https://images.unsplash.com/photo-1515543237350-b3eea1ec8082?auto=format&fit=crop&w=600&q=80',
    omega3: '1.4 g',
    omega3Note: 'Asam Lemak Nabati',
    magnesium: '135 mg',
    magnesiumNote: 'L-Theanine Uji Matcha',
    polyphenol: '490 mg',
    polyphenolNote: 'Katekin EGCG Murni',
    calories: '180 kkal',
    caloriesNote: 'Tinggi Protein 11g',
    compositionDetail:
      'Edamame panggang berlapis Uji Matcha Jepang grade seremonial, Soynuts renyah rendah garam, Biji Wijen hitam panggang, dan Sunflower Seeds tinggi Vitamin E.',
  },
];

const DEFAULT_HISTORY_CARDS: Array<{
  monthLabel: string;
  statusLabel: string;
  isCurrent?: boolean;
  title: string;
  desc: string;
  footerLabel: string;
  footerValue: string;
}> = [
  {
    monthLabel: 'Oktober 2024',
    statusLabel: 'Selesai Dikonsumsi',
    title: 'Berry Focus & Roasted Soybeans',
    desc: 'Diterima di Lobi FISIP pada 21 Okt bersama Lunch Box Ayam Kukus Rosemary.',
    footerLabel: 'Waktu Penerimaan:',
    footerValue: '21 Okt 2024 • 11.50 WIB',
  },
  {
    monthLabel: 'September 2024',
    statusLabel: 'Selesai Dikonsumsi',
    title: 'Artisan Dark Choco 75% & Almonds',
    desc: 'Diterima di Lobi FISIP pada 18 Sep 2024 sebagai sambutan awal semester aktif.',
    footerLabel: 'Waktu Penerimaan:',
    footerValue: '18 Sep 2024 • 12.05 WIB',
  },
];

export const BrainFoodTab: React.FC<BrainFoodTabProps> = ({
  profile,
  claims,
  activeMenu,
  onClaimSuccess,
  onShowToast,
}) => {
  const [selectedVariantId, setSelectedVariantId] = useState<'A' | 'B' | 'C'>('A');
  const [dropoffOption, setDropoffOption] = useState<'lobby' | 'booth'>('lobby');
  const [autoCombinePo, setAutoCombinePo] = useState<boolean>(true);
  const [isClaiming, setIsClaiming] = useState<boolean>(false);

  const selectedVariant = useMemo(
    () => VARIANTS.find((v) => v.id === selectedVariantId) || VARIANTS[0],
    [selectedVariantId]
  );

  const currentMonthKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const currentMonthClaim = useMemo(() => {
    return claims.find((c) => c.claim_month === currentMonthKey) || null;
  }, [claims, currentMonthKey]);

  const isClaimedThisMonth = Boolean(currentMonthClaim);
  const lobbyLabel = profile.faculty_lobby || 'Lobi FISIP Kampus B';
  const campusLabel = profile.campus_name || 'UNAIR Kampus B';
  const batchLabel = activeMenu?.batch_label || 'Batch PO #43';

  const initials = useMemo(() => {
    const parts = (profile.full_name || 'Dimas Pratama').trim().split(/\s+/);
    return parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }, [profile.full_name]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleConfirmClaim = async () => {
    if (isClaimedThisMonth || isClaiming) return;
    setIsClaiming(true);

    const dropoffLabel =
      dropoffOption === 'lobby' ? lobbyLabel : 'Booth Kukusyuk Kertajaya';

    try {
      const { data, error } = await supabase.rpc('claim_monthly_brain_food', {
        p_variant_name: selectedVariant.fullName,
        p_dropoff_option: dropoffOption,
        p_dropoff_label: dropoffLabel,
        p_auto_combine_po: autoCombinePo,
      });

      if (error) {
        onShowToast(error.message || 'Gagal mengklaim bonus bulan ini.', 'error');
        setIsClaiming(false);
        return;
      }

      if (data && data.success === false) {
        onShowToast(data.message || 'Jatah bulan ini sudah diklaim.', 'info');
        setIsClaiming(false);
        return;
      }

      const createdClaim: BrainFoodClaim = data?.claim || {
        id: 'BF-' + Date.now(),
        user_id: profile.id,
        claim_month: currentMonthKey,
        item_name: selectedVariant.fullName,
        variant_name: selectedVariant.fullName,
        dropoff_option: dropoffOption,
        dropoff_label: dropoffLabel,
        auto_combine_po: autoCombinePo,
        status: 'claimed',
        claimed_at: new Date().toISOString(),
      };

      onClaimSuccess(createdClaim);
      onShowToast(
        `Berhasil! ${selectedVariant.name} akan dikirim ke ${dropoffLabel}.`,
        'success'
      );
    } catch (err: any) {
      onShowToast(err?.message || 'Terjadi kesalahan saat klaim bonus.', 'error');
    } finally {
      setIsClaiming(false);
    }
  };

  const pastHistoryCards = useMemo(() => {
    const pastFromDb = claims
      .filter((c) => c.claim_month !== currentMonthKey)
      .slice(0, 2)
      .map((c) => ({
        monthLabel: c.claim_month,
        statusLabel: c.status === 'delivered' ? 'Selesai Dikonsumsi' : 'Terkirim',
        title: c.variant_name || c.item_name,
        desc: `Dikirim ke ${c.dropoff_label || lobbyLabel}.`,
        footerLabel: 'Waktu Klaim:',
        footerValue: new Date(c.claimed_at).toLocaleDateString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      }));
    return pastFromDb.length > 0 ? pastFromDb : DEFAULT_HISTORY_CARDS;
  }, [claims, currentMonthKey, lobbyLabel]);

  const totalMonthsBonus = 2 + (isClaimedThisMonth ? 1 : 1); // Current + 2 historical months in semester
  const totalBonusValue = totalMonthsBonus * 35000;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 font-sans text-[#1b1b1e]">
      {/* Top Meta Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Portal Mahasiswa</span>
          <span>/</span>
          <span>VIP Dashboard</span>
          <span>/</span>
          <span className="font-semibold text-[#1b1b1e]">07. Bonus Brain Food Bulanan</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${
              isClaimedThisMonth
                ? 'bg-emerald-100 text-[#00652c] border border-emerald-200'
                : 'bg-[#6cf8bb] text-[#004d20]'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-[#00652c]" />
            {isClaimedThisMonth
              ? 'Hak Klaim Bulan Ini: SUDAH DIKLAIM (0/1 Jatah)'
              : 'Hak Klaim Bulan November: SIAP DIAMBIL (1/1 Jatah)'}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            <MapPin className="w-3.5 h-3.5 text-[#00652c]" />
            Semester Ganjil 2024 • {campusLabel}
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <section className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-slate-200/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#6cf8bb]/60 text-[#005022] text-xs font-semibold">
              <Brain className="w-3.5 h-3.5" />
              Nutritionist Approved for Focus &amp; Brain Stamina
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#1b1b1e]">
              Bonus Brain Food Bulanan Mahasiswa
            </h1>
            <p className="text-sm md:text-base text-slate-600 leading-relaxed">
              Camilan sehat khusus kaya Omega-3, magnesium, dan antioksidan tinggi untuk menjaga
              fokus ngerjain tugas, skripsi, dan persiapan pekan ujian (UTS/UAS) tanpa rasa ngantuk
              atau brain fog.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => scrollToSection('actionClaimBox')}
              className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold transition-all shadow-sm ${
                isClaimedThisMonth
                  ? 'bg-emerald-50 text-[#00652c] border border-emerald-200 hover:bg-emerald-100'
                  : 'bg-[#00652c] text-white hover:bg-[#15803d]'
              }`}
            >
              <Gift className="w-4 h-4" />
              {isClaimedThisMonth ? 'Lihat Status Klaim Bulan Ini' : 'Klaim Jatah Bulan Ini Gratis'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('variantSelectorGroup')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-white text-[#1b1b1e] border border-slate-300 hover:bg-slate-50 transition-all"
            >
              <Sparkles className="w-4 h-4 text-[#00652c]" />
              Pilih Varian Bulan Depan
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Status Klaim Bulan Ini</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-xl font-bold text-[#1b1b1e]">
            {isClaimedThisMonth ? 'Sudah Diklaim' : 'Tersedia (1 Paket)'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {isClaimedThisMonth
              ? `Dikirim ke ${currentMonthClaim?.dropoff_label || lobbyLabel}`
              : 'Free VIP Perk • Periode 1–30 Nov 2024'}
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Kandungan Nutrisi Otak</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
              <Brain className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-xl font-bold text-[#1b1b1e]">Omega-3 + 70% Kakao</div>
          <p className="text-xs text-slate-500 mt-1">Magnesium &amp; L-Theanine fokus kognitif</p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Nilai Bonus Gratis</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-xl font-bold text-[#1b1b1e]">Rp 35.000 / bln</div>
          <p className="text-xs text-[#00652c] font-semibold mt-1">
            100% Gratis untuk Member VIP 50K
          </p>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-500">Jadwal Pengiriman</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <div className="font-display text-xl font-bold text-[#1b1b1e]">
            {batchLabel}
          </div>
          <p className="text-xs text-slate-500 mt-1">Lobi FISIP • 25 Nov 2024 (11.45 WIB)</p>
        </div>
      </section>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 space-y-6">
          {/* Featured Spotlight Card */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-6">
            <div className="space-y-2">
              <p className="text-[11px] font-bold tracking-wider uppercase text-[#00652c]">
                PILIHAN BULAN INI • EDISI NOVEMBER
              </p>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-bold text-[#1b1b1e]">
                  {selectedVariant.fullName}
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-[#00652c] text-[11px] font-semibold">
                    Pilihan Ahli Gizi UNAIR
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#00652c] text-[11px] font-semibold">
                    No Added Sugar
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#00652c] text-[11px] font-semibold">
                    Zero Sleepiness
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              {/* Image Box */}
              <div className="md:col-span-5 relative rounded-2xl overflow-hidden bg-slate-100 aspect-square shadow-inner">
                <img
                  src={selectedVariant.imageUrl}
                  alt={selectedVariant.fullName}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-3 left-3 right-3 bg-white/95 backdrop-blur-sm rounded-xl px-3 py-2 shadow-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#00652c] shrink-0" />
                  <span className="text-xs font-semibold text-[#1b1b1e]">
                    Porsi Optimal Belajar: 40 Gram
                  </span>
                </div>
              </div>

              {/* Cognitive Nutrition Profile */}
              <div className="md:col-span-7 space-y-4">
                <p className="text-xs font-bold tracking-wider uppercase text-slate-500">
                  PROFIL NUTRISI KOGNITIF (PER SAJIAN)
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-[#fbf8fc] border border-slate-200/70">
                    <span className="text-[11px] font-medium text-slate-500">Omega-3 ALA</span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="font-display text-lg font-bold text-[#00652c]">
                        {selectedVariant.omega3}
                      </span>
                      <span className="text-[11px] text-slate-600">
                        {selectedVariant.omega3Note}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#fbf8fc] border border-slate-200/70">
                    <span className="text-[11px] font-medium text-slate-500">Magnesium Alami</span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="font-display text-lg font-bold text-[#00652c]">
                        {selectedVariant.magnesium}
                      </span>
                      <span className="text-[11px] text-slate-600">
                        {selectedVariant.magnesiumNote}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#fbf8fc] border border-slate-200/70">
                    <span className="text-[11px] font-medium text-slate-500">Polifenol Kakao</span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="font-display text-lg font-bold text-[#00652c]">
                        {selectedVariant.polyphenol}
                      </span>
                      <span className="text-[11px] text-slate-600">
                        {selectedVariant.polyphenolNote}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#fbf8fc] border border-slate-200/70">
                    <span className="text-[11px] font-medium text-slate-500">Energi Bersih</span>
                    <div className="flex items-baseline gap-1.5 mt-1">
                      <span className="font-display text-lg font-bold text-[#00652c]">
                        {selectedVariant.calories}
                      </span>
                      <span className="text-[11px] text-slate-600">
                        {selectedVariant.caloriesNote}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[#f6f2f7] border border-slate-200/70 space-y-1">
                  <p className="text-xs font-bold text-[#1b1b1e]">Komposisi Bahan Premium:</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedVariant.compositionDetail}
                  </p>
                </div>
              </div>
            </div>

            {/* Variant Selector Group */}
            <div id="variantSelectorGroup" className="pt-4 border-t border-slate-200/80 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#1b1b1e]">
                  Pilih Racikan Brain Food Anda:
                </h3>
                <span className="text-xs font-semibold text-[#00652c]">
                  Bisa diganti sebelum 23 Nov 2024
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {VARIANTS.map((variant) => {
                  const isActive = variant.id === selectedVariantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      disabled={isClaimedThisMonth}
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`text-left p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'bg-[#00652c] text-white border-[#00652c] shadow-md'
                          : 'bg-white text-[#1b1b1e] border-slate-200 hover:border-[#00652c]/50 hover:bg-emerald-50/30'
                      } ${isClaimedThisMonth ? 'opacity-80 cursor-not-allowed' : ''}`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-[11px] font-semibold ${
                              isActive ? 'text-[#6cf8bb]' : 'text-slate-500'
                            }`}
                          >
                            {variant.badge}
                          </span>
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                              isActive
                                ? 'bg-white text-[#00652c] border-white'
                                : 'border-slate-300 text-transparent'
                            }`}
                          >
                            <Check className="w-3 h-3" />
                          </span>
                        </div>
                        <p className="font-display font-bold text-base">{variant.name}</p>
                        <p
                          className={`text-xs leading-relaxed ${
                            isActive ? 'text-emerald-100' : 'text-slate-600'
                          }`}
                        >
                          {variant.ingredientsShort}
                        </p>
                      </div>
                      <p
                        className={`text-[11px] font-semibold pt-2 border-t ${
                          isActive
                            ? 'text-[#6cf8bb] border-white/15'
                            : 'text-[#00652c] border-slate-100'
                        }`}
                      >
                        {variant.optimalFor}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Why Students Need Brain Food */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#1b1b1e]">
                  Kenapa Mahasiswa Butuh Brain Food?
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Studi nutrisi klinis untuk mahasiswa tingkat akhir dan masa revisi tanpa burnout.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#00652c]" />
                Ditinjau Lab Farmasi UNAIR
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-[#fbf8fc] border border-slate-200/70 space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Zap className="w-4 h-4" />
                </div>
                <h3 className="font-display font-bold text-sm text-[#1b1b1e]">
                  Cegah Brain Fog &amp; Sugar Crash
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Menggantikan gorengan atau kopi sachet berlebih dengan lemak tak jenuh ganda.
                  Memberi energi stabil tanpa bikin leher kaku atau ngantuk mendadak saat kuliah
                  siang.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#fbf8fc] border border-slate-200/70 space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
                  <Brain className="w-4 h-4" />
                </div>
                <h3 className="font-display font-bold text-sm text-[#1b1b1e]">
                  Retensi Memori Saat Pekan Ujian
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Asam lemak Omega-3 ALA dan seng mengoptimalkan pembentukan mielin sinaps otak,
                  membantu kecepatan recall rumus dan teori tebal ujian komprehensif.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#fbf8fc] border border-slate-200/70 space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <h3 className="font-display font-bold text-sm text-[#1b1b1e]">
                  Stabilkan Mood &amp; Kurangi Cemas
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Magnesium bioaktif dan senyawa teobromin dari kakao 70% merelaksasi pembuluh
                  darah kepala, menenangkan saraf yang tegang akibat deadline mendadak.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right 4 Columns (Sticky Sidebar) */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
          {/* Action Claim Box */}
          <div
            id="actionClaimBox"
            className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#00652c]" />
                <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                  Klaim Pengiriman Bonus
                </h3>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  isClaimedThisMonth
                    ? 'bg-emerald-100 text-[#00652c]'
                    : 'bg-[#6cf8bb] text-[#004d20]'
                }`}
              >
                {isClaimedThisMonth ? 'Sudah Diklaim' : '1x Hak Aktif'}
              </span>
            </div>

            {/* Member Badge */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#fbf8fc] border border-slate-200/70">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#00652c] text-white flex items-center justify-center text-xs font-bold">
                  {initials}
                </div>
                <div>
                  <p className="text-xs font-bold text-[#1b1b1e]">{profile.full_name}</p>
                  <p className="text-[11px] text-slate-500">
                    VIP ID: VIP-042 ({campusLabel})
                  </p>
                </div>
              </div>
              <CheckCircle2 className="w-4 h-4 text-[#00652c]" />
            </div>

            {/* Drop-off Radio Options */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-[#1b1b1e]">Titik Drop-Off Pengambilan:</p>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  dropoffOption === 'lobby'
                    ? 'border-[#00652c] bg-emerald-50/40'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="brainfood_dropoff"
                  checked={dropoffOption === 'lobby'}
                  onChange={() => setDropoffOption('lobby')}
                  disabled={isClaimedThisMonth}
                  className="mt-1 accent-[#00652c]"
                />
                <div>
                  <p className="text-xs font-bold text-[#1b1b1e]">{lobbyLabel}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Digabung otomatis dengan meal box PO harian Anda.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                  dropoffOption === 'booth'
                    ? 'border-[#00652c] bg-emerald-50/40'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <input
                  type="radio"
                  name="brainfood_dropoff"
                  checked={dropoffOption === 'booth'}
                  onChange={() => setDropoffOption('booth')}
                  disabled={isClaimedThisMonth}
                  className="mt-1 accent-[#00652c]"
                />
                <div>
                  <p className="text-xs font-bold text-[#1b1b1e]">Booth Kukusyuk Kertajaya</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Ambil mandiri kapan saja (08.00–20.00 WIB).
                  </p>
                </div>
              </label>
            </div>

            {/* Auto Combine PO Toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#fbf8fc] border border-slate-200/70">
              <div>
                <p className="text-xs font-bold text-[#1b1b1e]">Gabungkan dengan PO Terdekat</p>
                <p className="text-[11px] text-slate-500">{batchLabel} (Senin, 25 Nov)</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoCombinePo}
                disabled={isClaimedThisMonth}
                onClick={() => setAutoCombinePo((prev) => !prev)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  autoCombinePo ? 'bg-[#00652c]' : 'bg-slate-300'
                } ${isClaimedThisMonth ? 'opacity-60 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoCombinePo ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Confirm CTA */}
            {isClaimedThisMonth ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1.5">
                <div className="flex items-center gap-2 text-[#00652c] font-bold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Bonus Bulan Ini Sudah Diklaim!</span>
                </div>
                <p className="text-xs text-slate-600">
                  Varian: <strong>{currentMonthClaim?.variant_name || currentMonthClaim?.item_name}</strong>
                </p>
                <p className="text-xs text-slate-600">
                  Lokasi: <strong>{currentMonthClaim?.dropoff_label || lobbyLabel}</strong>
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleConfirmClaim}
                disabled={isClaiming}
                className="w-full py-3.5 px-4 rounded-xl bg-[#00652c] hover:bg-[#15803d] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60"
              >
                {isClaiming ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Memproses Klaim...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    Konfirmasi Klaim Sekarang (Rp 0)
                  </>
                )}
              </button>
            )}

            <p className="text-[11px] text-center text-slate-400">
              Hak VIP Terproteksi • Tidak memotong saldo
            </p>
          </div>

          {/* Study Companion Guide */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-[#00652c]" />
              <h3 className="font-display font-bold text-sm text-[#1b1b1e]">
                Study Companion Guide
              </h3>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#1b1b1e]">Waktu Makan Terbaik:</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pukul 14.30 – 15.30 WIB ketika cadangan glukosa otak mulai menurun setelah
                    kuliah pagi.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Package className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#1b1b1e]">Porsi Rekomendasi:</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Cukup 1 genggam (35–40 gram) per sesi belajar intensif 2 jam agar metabolisme
                    tetap ringan.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Coffee className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#1b1b1e]">Pairing Minuman:</p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Kombinasikan dengan Infused Lemon Water atau Cold Brew Tea Kukusyuk tanpa gula.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Allergy Notice */}
          <div className="bg-[#f6f2f7] rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-[#00652c] shadow-sm shrink-0">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#1b1b1e]">Punya Alergi Kacang?</p>
                <p className="text-[11px] text-slate-500">Minta opsi bebas kacang tree-nuts</p>
              </div>
            </div>
            <a
              href={`https://wa.me/6281234567890?text=${encodeURIComponent(
                `Halo Admin Kukusyuk VIP, saya ${profile.full_name} ingin request varian Brain Food bebas kacang tree-nuts.`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-[#1b1b1e] hover:bg-slate-50 shrink-0"
            >
              Chat <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom History Section */}
      <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1b1b1e]">
              Riwayat Klaim Brain Food Semester Ini
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Daftar bonus bulanan yang telah diklaim dan dikirim ke lokasi kampus Anda.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Total Bonus Didapat:</span>
            <span className="px-3 py-1 rounded-full bg-[#6cf8bb] text-[#004d20] font-bold">
              {totalMonthsBonus} Bulan (Rp {totalBonusValue.toLocaleString('id-ID')})
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Current Month Card */}
          <div className="p-5 rounded-xl bg-[#fbf8fc] border border-slate-200/80 flex flex-col justify-between gap-4">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#00652c] text-white text-[11px] font-semibold">
                  November 2024
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00652c]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {isClaimedThisMonth ? 'Sudah Diklaim' : 'Siap Diklaim'}
                </span>
              </div>
              <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                {currentMonthClaim?.variant_name ||
                  currentMonthClaim?.item_name ||
                  'Deep Focus Nut & Seeds Mix'}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isClaimedThisMonth
                  ? `Diklaim untuk pengiriman ke ${
                      currentMonthClaim?.dropoff_label || lobbyLabel
                    }.`
                  : 'Paket edisi persiapan pekan kuis & seminar proposal. Mengandung roasted walnut dan 70% kakao Bali.'}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 text-xs">
              <span className="text-slate-500">Status Batch:</span>
              <span className="font-bold text-[#00652c]">
                {isClaimedThisMonth ? `${batchLabel} Terjadwal` : 'Klaim Terbuka s/d 30 Nov'}
              </span>
            </div>
          </div>

          {/* Past Month Cards */}
          {pastHistoryCards.map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-xl bg-[#fbf8fc] border border-slate-200/80 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-slate-200/80 text-slate-700 text-[11px] font-semibold">
                    {item.monthLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#00652c]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {item.statusLabel}
                  </span>
                </div>
                <h3 className="font-display font-bold text-base text-[#1b1b1e]">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 text-xs">
                <span className="text-slate-500">{item.footerLabel}</span>
                <span className="font-bold text-[#1b1b1e]">{item.footerValue}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
