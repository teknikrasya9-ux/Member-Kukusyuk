import React, { useState, useEffect } from 'react';
import { UserProfile, FreeShippingTransaction, DeliveryZone } from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';

interface GratisOngkirTabProps {
  profile: UserProfile;
  onBackToOverview: () => void;
}

const DEFAULT_ZONES: DeliveryZone[] = [
  {
    id: 'z-unair',
    name: 'UNAIR Kampus A, B, & C',
    area_desc: 'Gubeng & Mulyorejo (0-3 KM)',
    distance_km: '2.4 KM',
    eta_label: '10-15 Menit',
    is_priority_hub: true,
    keywords: ['unair', 'dharmawangsa', 'gubeng', 'mulyorejo', 'fisip', 'feb', 'fib', 'airlangga'],
  },
  {
    id: 'z-its',
    name: 'ITS Sukolilo & Manyar',
    area_desc: 'Keputih, Gebang (3.8 KM)',
    distance_km: '3.8 KM',
    eta_label: '15-20 Menit',
    is_priority_hub: false,
    keywords: ['its', 'sukolilo', 'keputih', 'gebang', 'manyar', 'klampis'],
  },
  {
    id: 'z-upn',
    name: 'UPN "Veteran" Jawa Timur',
    area_desc: 'Rungkut Madya (6.2 KM)',
    distance_km: '6.2 KM',
    eta_label: '20-25 Menit',
    is_priority_hub: false,
    keywords: ['upn', 'rungkut', 'gunung anyar', 'medokan'],
  },
  {
    id: 'z-ubaya',
    name: 'UBAYA Tenggilis & Ngagel',
    area_desc: 'Kali Rungkut (5.1 KM)',
    distance_km: '5.1 KM',
    eta_label: '20 Menit',
    is_priority_hub: false,
    keywords: ['ubaya', 'tenggilis', 'ngagel', 'kali rungkut', 'kendangsari'],
  },
  {
    id: 'z-petra',
    name: 'UK Petra Siwalankerto',
    area_desc: 'Wonocolo (7.4 KM)',
    distance_km: '7.4 KM',
    eta_label: '25 Menit',
    is_priority_hub: false,
    keywords: ['petra', 'siwalankerto', 'wonocolo', 'jemursari'],
  },
  {
    id: 'z-unesa',
    name: 'UNESA Ketintang & Lidah',
    area_desc: 'Gayungan & Lakarsantri (8.5 KM)',
    distance_km: '8.5 KM',
    eta_label: '25-30 Menit',
    is_priority_hub: false,
    keywords: ['unesa', 'ketintang', 'lidah', 'gayungan', 'lakarsantri', 'wiyung'],
  },
  {
    id: 'z-kos',
    name: 'Area Kos Dharmawangsa, Kertajaya, Keputih',
    area_desc: 'Termasuk Menur, Gebang, Sutorejo, Klampis',
    distance_km: '2.4 KM',
    eta_label: '10-20 Menit',
    is_priority_hub: false,
    is_kos_cluster: true,
    keywords: ['kertajaya', 'menur', 'sutorejo', 'merr', 'pucang', 'ngagel', 'kos'],
  },
];

const DEFAULT_TRANSACTIONS: FreeShippingTransaction[] = [
  {
    id: 'tx-1',
    user_id: 'default',
    delivered_at: new Date().toISOString(),
    slot_label: '11:42 WIB (Slot Siang)',
    destination_title: 'Lobi Gedung FISIP UNAIR B',
    destination_sub: 'Drop Box A-04 • Diterima Satpam',
    menu_ordered: 'Ayam Kukus Jahe + Nasi Merah',
    original_fee: 12000,
    vip_discount: 12000,
    paid_fee: 0,
    status: 'Terkirim',
  },
  {
    id: 'tx-2',
    user_id: 'default',
    delivered_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    slot_label: '12:05 WIB (Slot Siang)',
    destination_title: 'Kos Kertajaya Indah Timur XI',
    destination_sub: 'Gerbang Depan Kos Putri',
    menu_ordered: 'Dori Kukus Sambal Matah + Brokoli',
    original_fee: 15000,
    vip_discount: 15000,
    paid_fee: 0,
    status: 'Terkirim',
  },
  {
    id: 'tx-3',
    user_id: 'default',
    delivered_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    slot_label: '11:50 WIB (Slot Siang)',
    destination_title: 'Perpustakaan UNAIR Kampus B',
    destination_sub: 'Gazebo Timur Area Diskusi',
    menu_ordered: 'Tahu Tempe Ungkep Jamur + Protein Shake',
    original_fee: 12000,
    vip_discount: 12000,
    paid_fee: 0,
    status: 'Terkirim',
  },
  {
    id: 'tx-4',
    user_id: 'default',
    delivered_at: new Date(Date.now() - 7 * 86400000).toISOString(),
    slot_label: '17:10 WIB (Slot Sore)',
    destination_title: 'Gedung Magister Manajemen UNAIR B',
    destination_sub: 'Lobi Utama R. Tunggu Dosen',
    menu_ordered: 'Paket Fit Brain Food 2 Boks Combo',
    original_fee: 12000,
    vip_discount: 12000,
    paid_fee: 0,
    status: 'Terkirim',
  },
];

export const GratisOngkirTab: React.FC<GratisOngkirTabProps> = ({ profile, onBackToOverview }) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  const [zones, setZones] = useState<DeliveryZone[]>(DEFAULT_ZONES);
  const [transactions, setTransactions] = useState<FreeShippingTransaction[]>(DEFAULT_TRANSACTIONS);
  const [showAllTx, setShowAllTx] = useState(false);

  // Voucher Copy State
  const [copied, setCopied] = useState(false);

  // Address Zone Checker State
  const [addressQuery, setAddressQuery] = useState('');
  const [zoneCheckResult, setZoneCheckResult] = useState<{
    found: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const { data: zData } = await supabase.from('delivery_zones').select('*');
        if (zData && zData.length > 0) {
          setZones(zData as DeliveryZone[]);
        }
      } catch {
        // keep default zones
      }

      if (profile.id) {
        try {
          const { data: txData } = await supabase
            .from('free_shipping_transactions')
            .select('*')
            .eq('user_id', profile.id)
            .order('delivered_at', { ascending: false });
          if (txData && txData.length > 0) {
            setTransactions(txData as FreeShippingTransaction[]);
          }
        } catch {
          // keep default transactions
        }
      }
    };
    loadData();
  }, [profile.id]);

  // Remaining VIP days
  const now = Date.now();
  const expiresMs = profile.vip_expires_at
    ? new Date(profile.vip_expires_at).getTime()
    : now + 28 * 24 * 60 * 60 * 1000;
  const remainingDays = Math.max(0, Math.ceil((expiresMs - now) / (1000 * 60 * 60 * 24)));

  // Savings Calculator from current month transactions
  const totalOrders = transactions.length;
  const totalHemat = transactions.reduce((sum, tx) => sum + (tx.vip_discount || 0), 0);
  const avgOriginalFee =
    totalOrders > 0 ? Math.round(transactions.reduce((sum, tx) => sum + (tx.original_fee || 12000), 0) / totalOrders) : 12000;
  const roiPercent = Math.round((totalHemat / 50000) * 100);
  const targetMonthly = 300000;
  const targetPct = Math.min(100, Math.round((totalHemat / targetMonthly) * 100));

  const handleCopyVoucher = async () => {
    try {
      await navigator.clipboard.writeText('FREEONGKIRSBY');
    } catch {
      // ignore clipboard error
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCheckAddress = () => {
    const q = addressQuery.trim().toLowerCase();
    if (!q) {
      setZoneCheckResult(null);
      return;
    }

    const matched = zones.find((z) =>
      (z.keywords || []).some((kw) => q.includes(kw.toLowerCase())) ||
      z.name.toLowerCase().includes(q) ||
      z.area_desc.toLowerCase().includes(q)
    );

    if (matched) {
      setZoneCheckResult({
        found: true,
        message: `Alamat terdeteksi dalam zona gratis ongkir (${matched.name} • Jarak est. ${matched.distance_km} dari Kitchen Gubeng).`,
      });
    } else {
      setZoneCheckResult({
        found: false,
        message: 'Alamat belum terdeteksi otomatis di radius 15 KM. Hubungi Admin WA untuk verifikasi manual lokasi Anda.',
      });
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const formatTxDate = (iso: string) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    const today = new Date();
    const isToday = d.toDateString() === today.toDateString();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
    const formatted = `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    return isToday ? `Hari Ini, ${formatted}` : formatted;
  };

  const visibleTransactions = showAllTx ? transactions : transactions.slice(0, 4);

  return (
    <div id="tab-ongkir" className="flex flex-col w-full font-sans text-on-surface">
      {/* Top Breadcrumb & Status Ribbon */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 mb-6 bg-surface-container-low p-4 rounded-xl shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-on-surface-variant">
          <button
            type="button"
            onClick={onBackToOverview}
            className="hover:text-primary transition-colors cursor-pointer flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[16px]">school</span> Portal Mahasiswa
          </button>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <button
            type="button"
            onClick={onBackToOverview}
            className="hover:text-primary transition-colors cursor-pointer"
          >
            VIP Dashboard
          </button>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-primary font-bold bg-primary-container/10 px-2 py-0.5 rounded-md">
            01. Gratis Ongkir Surabaya
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-surface-container-lowest rounded-full shadow-sm">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-secondary-fixed-dim opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary-container"></span>
            </span>
            <span className="text-[11px] text-on-surface font-bold">
              Status VIP Pass: <span className="text-primary font-bold">AKTIF UNLIMITED</span>
            </span>
          </div>
          <div className="inline-flex items-center gap-1 px-3 py-1 bg-secondary-container/30 text-on-secondary-container rounded-full text-[11px] font-semibold">
            <span className="material-symbols-outlined text-[15px] text-primary">distance</span>
            <span>Radius 15 KM dr Central Kitchen Gubeng</span>
          </div>
        </div>
      </div>

      {/* Page Header & Quick Highlights */}
      <section className="mb-10">
        <div className="relative overflow-hidden bg-surface-container p-6 lg:p-10 rounded-2xl shadow-sm mb-6">
          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-secondary-container text-on-secondary-container rounded-full text-[11px] font-bold uppercase tracking-wider mb-2 shadow-sm">
              <span className="material-symbols-outlined text-[16px]">verified</span>
              VIP BENEFIT #01 • SURABAYA REGION
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-on-surface mb-2 leading-tight tracking-tight">
              Gratis Ongkir Surabaya <span className="text-primary">Tanpa Syarat</span>
            </h1>
            <p className="text-base sm:text-lg text-on-surface-variant max-w-2xl leading-relaxed">
              Bebas biaya antar ke seluruh kampus dan kos se-Surabaya tanpa batas minimum order. Pesan 1 boks atau 3 boks sekaligus, ongkir tetap{' '}
              <span className="font-bold text-primary underline decoration-2 underline-offset-4">Rp 0 Rupiah</span>.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-2.5 relative z-10">
            <button
              type="button"
              onClick={() => scrollToSection('active-pass-card')}
              className="px-4 py-2.5 bg-primary-container text-on-primary text-xs font-bold rounded-lg shadow-sm hover:opacity-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">credit_card</span>
              Buka Kartu Pass Digital
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('zone-checker')}
              className="px-4 py-2.5 bg-surface-container-lowest text-on-surface text-xs font-bold rounded-lg shadow-sm hover:bg-surface-variant transition-all flex items-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">my_location</span>
              Cek Titik Antar Kampus
            </button>
          </div>
          {/* Ambient Motor Illustration */}
          <div className="absolute -right-12 -bottom-12 opacity-10 pointer-events-none hidden md:block">
            <span className="material-symbols-outlined text-[240px] text-primary">electric_moped</span>
          </div>
        </div>

        {/* 3 Quick Highlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-start gap-4 hover:-translate-y-0.5 transition-transform">
            <div className="w-12 h-12 rounded-xl bg-primary-container/10 text-primary flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[26px]">map</span>
            </div>
            <div>
              <span className="font-display text-lg text-on-surface block font-bold">Radius Antar 15 KM</span>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                Menjangkau Surabaya Timur, Tengah, Selatan, Barat, dan Utara tanpa terkecuali.
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-start gap-4 hover:-translate-y-0.5 transition-transform">
            <div className="w-12 h-12 rounded-xl bg-secondary-container/40 text-on-secondary-container flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[26px]">savings</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg text-on-surface block font-bold">Hemat Rp 300.000+</span>
                <span className="bg-secondary-fixed text-on-secondary-fixed text-[11px] px-1.5 py-0.5 rounded font-bold">/Bln</span>
              </div>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                Rata-rata kalkulasi hemat ongkir ojol mahasiswa kos selama 22 hari aktif kuliah.
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-xl shadow-sm flex items-start gap-4 hover:-translate-y-0.5 transition-transform">
            <div className="w-12 h-12 rounded-xl bg-surface-container-high text-on-surface flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-[26px]">two_wheeler</span>
            </div>
            <div>
              <span className="font-display text-lg text-on-surface block font-bold">Armada Internal Steril</span>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                Thermal insulated bag khusus berlogo resmi Kukusyuk dengan pengemudi motor listrik ramah lingkungan.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Interactive Workspace (2 Columns: 7 cols Left / 5 cols Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-10 items-start">
        {/* LEFT COLUMN (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* A. Digital Free Ongkir VIP Pass Card */}
          <div
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#15803d] via-[#00652c] to-[#303033] text-on-primary p-6 shadow-md"
            id="active-pass-card"
          >
            <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-secondary-fixed/20 blur-2xl pointer-events-none"></div>
            <div className="absolute left-1/3 -bottom-10 w-64 h-32 bg-secondary-container/20 blur-xl pointer-events-none"></div>

            <div className="relative z-10 flex flex-col justify-between h-full">
              {/* Card Header */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-surface-container-lowest text-primary flex items-center justify-center font-bold shadow-sm">
                    <span className="material-symbols-outlined text-[20px]">local_shipping</span>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-secondary-fixed font-bold leading-tight">
                      KUKUSYUK CAMPUSFIT
                    </p>
                    <p className="font-display text-lg font-bold text-white leading-tight">
                      VIP UNLIMITED DELIVERY PASS
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-md text-white text-[11px] font-semibold tracking-wide uppercase">
                  Surabaya Hub
                </span>
              </div>

              {/* Card Body Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 py-1">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-outline-variant">Nama Pemegang Pass</p>
                  <p className="font-display text-lg font-bold text-white mt-0.5">{profile.full_name}</p>
                  <div className="flex items-center gap-1.5 mt-1 text-white/80 text-xs">
                    <span className="material-symbols-outlined text-[15px]">badge</span>
                    <span>NIM: {profile.nim || '042111333045'}</span>
                  </div>
                  <p className="text-xs text-secondary-fixed-dim font-medium mt-0.5">
                    {profile.campus_name || 'UNAIR Kampus B - Dharmawangsa'}
                  </p>
                </div>

                <div className="md:text-right flex flex-col md:items-end justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-outline-variant">Pass Identifier</p>
                    <p className="font-display text-[17px] font-bold tracking-widest text-white mt-0.5 font-mono">
                      {profile.pass_identifier || 'PASS-SBY-VIP-88219'}
                    </p>
                  </div>
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-secondary-container/20 text-secondary-fixed text-[11px] font-semibold">
                    <span className="material-symbols-outlined text-[14px]">event_available</span>
                    Berlaku s/d {remainingDays} Hari Lagi
                  </div>
                </div>
              </div>

              {/* Voucher Code Interactive Box */}
              <div className="bg-surface-container-lowest text-on-surface rounded-xl p-4 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                        Kode Voucher Bebas Ongkir
                      </span>
                      <span className="px-2 py-0.5 bg-secondary-container text-on-secondary-container text-[10px] font-bold rounded-full">
                        Tersalin Otomatis saat Checkout
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-display text-xl sm:text-2xl tracking-wider text-primary font-bold font-mono select-all">
                        FREEONGKIRSBY
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyVoucher}
                        className={`px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1.5 text-[11px] font-bold shadow-sm cursor-pointer ${
                          copied
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-surface-container hover:bg-surface-variant text-on-surface'
                        }`}
                        title="Salin Kode"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {copied ? 'check' : 'content_copy'}
                        </span>
                        <span>{copied ? 'Tersalin! ✓' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>

                  {/* QR Code Visual */}
                  <div className="flex items-center gap-2 border-t sm:border-t-0 sm:border-l border-surface-variant pt-2 sm:pt-0 sm:pl-4">
                    <div className="w-12 h-12 bg-surface-container-high rounded-lg p-1 flex items-center justify-center">
                      <svg className="w-10 h-10 text-on-surface" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M3 3h4v4H3V3zm6 0h2v2H9V3zm4 0h2v4h-2V3zm4 0h4v4h-4V3zm-14 6h2v4H3V9zm4 0h4v2H7v2h2v2H5V9zm6 0h2v2h-2V9zm4 0h2v4h-2V9zm2 2h2v4h-2v-4zM3 15h4v4H3v-4zm6 0h2v2H9v-2zm4 0h2v4h-2v-4zm4 2h4v4h-4v-4zm-8 2h2v2H9v-2z"></path>
                      </svg>
                    </div>
                    <div className="text-[10px] text-on-surface-variant leading-tight">
                      <p className="font-bold text-on-surface">SCAN AT LOBBY</p>
                      <p>Campus Courier Safe</p>
                      <p className="text-primary font-semibold">Priority Batch A1</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* B. Kalkulator Penghematan Ongkos Kirim */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[22px]">analytics</span>
                  <h2 className="font-display text-lg font-bold text-on-surface">
                    Kalkulator Penghematan Ongkos Kirim
                  </h2>
                </div>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
                  Pantauan riil pengeluaran makan sehat hemat khusus mahasiswa aktif.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary-container text-on-primary rounded-full text-[11px] font-bold shadow-sm self-start sm:self-auto">
                <span className="material-symbols-outlined text-[14px]">trending_up</span> {roiPercent}% ROI VIP 50k
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div className="p-4 rounded-xl bg-surface-container-low">
                <span className="text-[11px] text-on-surface-variant uppercase tracking-wider block font-semibold">
                  Pesanan Terkirim
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-on-surface">{totalOrders}</span>
                  <span className="text-xs text-on-surface-variant font-medium">Kali Antar</span>
                </div>
                <span className="text-[11px] text-primary mt-1 inline-block font-semibold">Bulan Berjalan</span>
              </div>

              <div className="p-4 rounded-xl bg-surface-container-low">
                <span className="text-[11px] text-on-surface-variant uppercase tracking-wider block font-semibold">
                  Ongkir Standar Ojol
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-on-surface">
                    Rp {avgOriginalFee.toLocaleString('id-ID')}
                  </span>
                </div>
                <span className="text-[11px] text-on-surface-variant mt-1 inline-block">
                  Estimasi tarif rata-rata/trip
                </span>
              </div>

              <div className="p-4 rounded-xl bg-secondary-container/30">
                <span className="text-[11px] text-on-secondary-container uppercase tracking-wider block font-bold">
                  Total Hemat Terkumpul
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="font-display text-2xl sm:text-3xl font-bold text-primary">
                    Rp {totalHemat.toLocaleString('id-ID')}
                  </span>
                </div>
                <span className="text-[11px] text-primary font-bold mt-1 inline-block">Net Saldo Terselamatkan</span>
              </div>
            </div>

            {/* Savings Progress Bar */}
            <div className="p-4 bg-surface-container-low rounded-xl">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-on-surface">
                    Progres Target Hemat Bulanan (Rp 300.000)
                  </span>
                  <span className="px-2 py-0.5 rounded bg-surface-container text-on-surface text-[11px] font-bold">
                    {targetPct}% Tercapai
                  </span>
                </div>
                <span className="text-xs font-bold text-primary">
                  Rp {totalHemat.toLocaleString('id-ID')} / Rp 300.000
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-surface-variant overflow-hidden p-0.5">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary-container to-secondary-container transition-all duration-700"
                  style={{ width: `${targetPct}%` }}
                ></div>
              </div>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 mt-2.5 text-on-surface-variant text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-primary">check_circle</span>
                  Kamu sudah balik modal langganan sejak pesanan ke-5!
                </span>
                <span className="text-on-surface font-semibold">Tersisa {remainingDays} hari periode aktif</span>
              </div>
            </div>
          </div>

          {/* C. 3 Langkah Mudah Klaim Bebas Ongkir */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <span className="material-symbols-outlined text-primary text-[22px]">format_list_numbered</span>
              <h2 className="font-display text-lg font-bold text-on-surface">
                3 Langkah Mudah Klaim Bebas Ongkir
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex flex-col p-4 rounded-xl bg-surface-container-low">
                <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary font-display font-bold text-[15px] flex items-center justify-center mb-2 shadow-sm">
                  1
                </div>
                <h3 className="font-display text-[16px] font-bold text-on-surface mb-1">Pilih Menu Sehat</h3>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Buka menu Batch PO Mingguan atau pesanan harian kukusan gizi seimbang favoritmu.
                </p>
              </div>
              <div className="flex flex-col p-4 rounded-xl bg-surface-container-low">
                <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary font-display font-bold text-[15px] flex items-center justify-center mb-2 shadow-sm">
                  2
                </div>
                <h3 className="font-display text-[16px] font-bold text-on-surface mb-1">Voucher Terpasang</h3>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Kode{' '}
                  <code className="bg-surface-variant px-1 py-0.5 rounded text-primary font-mono text-[12px] font-bold">
                    FREEONGKIRSBY
                  </code>{' '}
                  otomatis memotong tarif antar jadi Rp 0 di keranjang.
                </p>
              </div>
              <div className="flex flex-col p-4 rounded-xl bg-surface-container-low">
                <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary font-display font-bold text-[15px] flex items-center justify-center mb-2 shadow-sm">
                  3
                </div>
                <h3 className="font-display text-[16px] font-bold text-on-surface mb-1">Ambil Tepat Waktu</h3>
                <p className="text-xs sm:text-sm text-on-surface-variant">
                  Kurir internal meletakkan pesanan di drop-box lobi kampus atau gerbang kosanmu tanpa tip tambahan!
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* A. Cakupan Titik Antar */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm" id="zone-checker">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">location_on</span>
                <h2 className="font-display text-lg font-bold text-on-surface">Cakupan Titik Antar</h2>
              </div>
              <span className="px-2 py-0.5 bg-secondary-container text-on-secondary-container text-[11px] font-bold rounded-full">
                Radius 15 KM
              </span>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant mb-4">
              Berikut adalah kampus utama dan area hunian mahasiswa dengan rute pengantaran aktif harian.
            </p>

            {/* Campus list */}
            <div className="space-y-2 mb-4">
              {zones.map((z) => {
                if (z.is_priority_hub) {
                  return (
                    <div key={z.id} className="p-2.5 rounded-xl bg-primary-container/10 flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="material-symbols-outlined text-primary text-[20px]">verified</span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-on-surface truncate">{z.name}</p>
                          <p className="text-[11px] text-on-surface-variant truncate">{z.area_desc}</p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <span className="inline-block px-2 py-0.5 rounded bg-primary text-on-primary text-[10px] font-bold">
                          Priority Hub
                        </span>
                        <p className="text-[11px] text-on-surface-variant mt-0.5">{z.eta_label}</p>
                      </div>
                    </div>
                  );
                }
                if (z.is_kos_cluster) {
                  return (
                    <div key={z.id} className="p-2.5 rounded-xl bg-surface-variant/50 flex items-center justify-between">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="material-symbols-outlined text-on-surface text-[20px]">holiday_village</span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-on-surface truncate">{z.name}</p>
                          <p className="text-[11px] text-on-surface-variant truncate">{z.area_desc}</p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-surface-container-highest text-on-surface text-[10px] font-bold flex-shrink-0">
                        Zona Kos
                      </span>
                    </div>
                  );
                }
                return (
                  <div
                    key={z.id}
                    className="p-2.5 rounded-xl bg-surface-container-low flex items-center justify-between hover:bg-surface-container transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="material-symbols-outlined text-secondary text-[20px]">check_circle</span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-on-surface truncate">{z.name}</p>
                        <p className="text-[11px] text-on-surface-variant truncate">{z.area_desc}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="inline-block px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                        Gratis Ongkir
                      </span>
                      <p className="text-[11px] text-on-surface-variant mt-0.5">{z.eta_label}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Address Zone Checker Widget */}
            <div className="p-4 rounded-xl bg-surface-container-low">
              <label className="block text-xs font-bold text-on-surface mb-1.5" htmlFor="addressInput">
                Cek Alamat Kos / Apartemen Kamu
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant text-[18px]">
                    search
                  </span>
                  <input
                    id="addressInput"
                    type="text"
                    value={addressQuery}
                    onChange={(e) => {
                      setAddressQuery(e.target.value);
                      if (!e.target.value.trim()) setZoneCheckResult(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCheckAddress();
                      }
                    }}
                    placeholder="Contoh: Kos Putri Kertajaya IXB No. 12"
                    className="w-full bg-surface-container-lowest text-on-surface text-xs pl-9 pr-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-primary shadow-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCheckAddress}
                  className="px-4 py-2 bg-primary-container text-on-primary text-xs font-bold rounded-lg shadow-sm hover:opacity-90 transition-opacity flex items-center gap-1 flex-shrink-0 cursor-pointer"
                >
                  <span>Cek</span>
                </button>
              </div>
              {zoneCheckResult && (
                <p
                  className={`text-xs font-semibold mt-2 flex items-start gap-1 ${
                    zoneCheckResult.found ? 'text-primary' : 'text-error'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5">
                    {zoneCheckResult.found ? 'check_circle' : 'info'}
                  </span>
                  <span>{zoneCheckResult.message}</span>
                </p>
              )}
            </div>
          </div>

          {/* B. Garansi Layanan 100% */}
          <div className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm">
            <div className="flex items-center gap-2.5 mb-2">
              <div className="w-10 h-10 rounded-xl bg-error-container text-on-error-container flex items-center justify-center font-bold">
                <span className="material-symbols-outlined text-[22px]">health_and_safety</span>
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-on-surface">Garansi Layanan 100%</h2>
                <p className="text-[11px] text-on-surface-variant font-semibold">Zero-Risk Campus Delivery</p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-surface-container-low mb-4">
              <p className="text-xs sm:text-sm text-on-surface leading-relaxed">
                Makanan tiba dingin atau kurir terlambat <span className="font-bold text-error">&gt; 20 menit</span> dari jadwal istirahat kuliah yang kamu tentukan?
                <span className="font-bold text-primary block mt-1">
                  Kami ganti 100% voucher makan gratis pada pesanan berikutnya!
                </span>
              </p>
            </div>
            <a
              className="w-full py-3 px-4 rounded-xl bg-surface-container-high hover:bg-surface-variant text-on-surface text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm"
              href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                `Halo Kukusyuk Care, saya ${profile.full_name} (Member VIP Surabaya) ingin cek status pengantaran.`
              )}`}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span className="material-symbols-outlined text-primary text-[20px]">chat</span>
              Chat CS Delivery Care Surabaya via WhatsApp
            </a>
          </div>

          {/* Operational Mini Info */}
          <div className="bg-surface-container p-4 rounded-xl shadow-sm flex items-center gap-3">
            <span className="material-symbols-outlined text-primary text-[24px]">schedule</span>
            <div className="text-on-surface-variant text-xs">
              <p className="font-bold text-on-surface">Jadwal Pengiriman Reguler Mahasiswa</p>
              <p className="text-[13px]">Batch Siang: 11.30 – 12.15 WIB • Batch Sore: 16.30 – 17.30 WIB</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: Riwayat Transaksi Bebas Ongkir */}
      <section className="bg-surface-container-lowest p-6 rounded-2xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[22px]">history</span>
              <h2 className="font-display text-lg font-bold text-on-surface">Riwayat Transaksi Bebas Ongkir</h2>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              Daftar transaksi pengantaran gratis aktif selama masa langganan berjalan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-on-surface-variant">Periode:</span>
            <span className="px-3 py-1 bg-surface-container rounded-lg text-[11px] font-bold text-on-surface">
              Bulan Berjalan
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-surface-variant text-on-surface-variant text-[11px] uppercase tracking-wider font-bold">
                <th className="py-3 px-3">Tanggal &amp; Jam</th>
                <th className="py-3 px-3">Tujuan Antar</th>
                <th className="py-3 px-3">Menu Dipesan</th>
                <th className="py-3 px-3 text-right">Ongkir Asli</th>
                <th className="py-3 px-3 text-right">Potongan VIP</th>
                <th className="py-3 px-3 text-right">Ongkir Bayar</th>
                <th className="py-3 px-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-variant/40 text-xs sm:text-sm text-on-surface">
              {visibleTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-surface-container-low transition-colors">
                  <td className="py-3.5 px-3 whitespace-nowrap">
                    <span className="font-bold block text-on-surface">{formatTxDate(tx.delivered_at)}</span>
                    <span className="text-on-surface-variant text-[12px]">{tx.slot_label}</span>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="font-semibold block text-on-surface">{tx.destination_title}</span>
                    <span className="text-on-surface-variant text-[12px]">{tx.destination_sub}</span>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-block px-2 py-0.5 rounded bg-surface-container text-[11px] font-semibold">
                      {tx.menu_ordered}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right whitespace-nowrap">
                    <span className="line-through text-error font-medium">
                      Rp {tx.original_fee.toLocaleString('id-ID')}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right whitespace-nowrap font-bold text-primary">
                    -Rp {tx.vip_discount.toLocaleString('id-ID')}
                  </td>
                  <td className="py-3.5 px-3 text-right whitespace-nowrap">
                    <span className="px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                      Rp {tx.paid_fee} FREE
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 text-primary text-[11px] font-bold bg-primary-container/10 px-2 py-1 rounded-full">
                      <span className="material-symbols-outlined text-[14px]">done_all</span> {tx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        <div className="mt-4 pt-3 border-t border-surface-variant flex flex-col sm:flex-row items-center justify-between gap-2 text-on-surface-variant text-xs">
          <span>
            Menampilkan {visibleTransactions.length} dari total {transactions.length} pesanan bulan ini
          </span>
          <div className="flex items-center gap-2">
            {transactions.length > 4 && (
              <button
                type="button"
                onClick={() => setShowAllTx(!showAllTx)}
                className="px-3 py-1 rounded-lg bg-surface-container text-on-surface hover:bg-surface-variant transition-colors text-[11px] font-bold cursor-pointer"
              >
                {showAllTx ? 'Tampilkan Lebih Sedikit' : `Lihat Semua ${transactions.length} Pesanan`}
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1 rounded-lg bg-surface-container text-on-surface hover:bg-surface-variant transition-colors text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">download</span> Unduh Rekap PDF
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
