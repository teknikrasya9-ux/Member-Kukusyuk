import React, { useState, useEffect, useCallback } from 'react';
import { UserProfile, VipPromoCode, VoucherUsage, BatchPoItem } from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';

interface KodePromoTabProps {
  profile: UserProfile;
  voucherUsages: VoucherUsage[];
  onApplyPromoToBatchPo: (code: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  onBackToOverview: () => void;
}

export const KodePromoTab: React.FC<KodePromoTabProps> = ({
  profile,
  voucherUsages,
  onApplyPromoToBatchPo,
  onShowToast,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  const [promos, setPromos] = useState<VipPromoCode[]>([]);
  const [isLoadingPromos, setIsLoadingPromos] = useState<boolean>(true);
  const [simMenus, setSimMenus] = useState<Array<{ label: string; price: number }>>([]);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Simulator State
  const [selectedMenuPrice, setSelectedMenuPrice] = useState<number>(28000);
  const [simQty, setSimQty] = useState<number>(1);
  const [selectedSimVoucher, setSelectedSimVoucher] = useState<string>('');

  const loadPromoAndMenus = useCallback(async () => {
    setIsLoadingPromos(true);
    try {
      const { data: promoData } = await supabase
        .from('promo_codes')
        .select('*')
        .eq('is_active', true)
        .order('code', { ascending: true });

      const activeAdminPromos = ((promoData || []) as VipPromoCode[]).filter(
        (p) => p.category !== 'membership'
      );
      setPromos(activeAdminPromos);
      setSelectedSimVoucher(activeAdminPromos[0]?.code || '');
    } catch {
      setPromos([]);
      setSelectedSimVoucher('');
    } finally {
      setIsLoadingPromos(false);
    }

    try {
      const { data: items } = await supabase
        .from('batch_po_items')
        .select('*')
        .order('sort_order', { ascending: true });
      if (items && items.length > 0) {
        const mapped = (items as BatchPoItem[]).map((it) => {
          const price = Number(it.vip_price ?? 28000);
          return {
            label: `${it.title} (Rp ${price.toLocaleString('id-ID')})`,
            price,
          };
        });
        setSimMenus(mapped);
        setSelectedMenuPrice(mapped[0].price);
      } else {
        setSimMenus([]);
      }
    } catch {
      setSimMenus([]);
    }
  }, []);

  useEffect(() => {
    loadPromoAndMenus();
  }, [loadPromoAndMenus]);

  const displayUsages = voucherUsages || [];
  const totalSaved = displayUsages.reduce((sum, u) => sum + Number(u.saved_amount || 0), 0);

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
    if (promos.length === 0) return;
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
    const minSpend = Number(activeSimPromoObj.min_spend || 0);
    const minQty = Number(activeSimPromoObj.min_qty || 1);
    const discAmount = Number(activeSimPromoObj.discount_amount || 0);
    if (simSubtotal < minSpend) {
      simNote = `(Min. belanja Rp ${minSpend.toLocaleString('id-ID')} belum terpenuhi)`;
    } else if (simQty < minQty) {
      simNote = `(Wajib minimal ${minQty} boks)`;
    } else if (activeSimPromoObj.discount_type === 'percent') {
      const raw = Math.round((simSubtotal * discAmount) / 100);
      simDiscount = activeSimPromoObj.max_discount ? Math.min(raw, activeSimPromoObj.max_discount) : raw;
    } else if (activeSimPromoObj.discount_type === 'item') {
      simDiscount = 0;
      simNote = ' + Bonus Item Gratis!';
    } else {
      simDiscount = discAmount;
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
              CampusFit VIP Promo
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container/10 text-primary-container text-[11px] font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[13px]">admin_panel_settings</span>
              Dikelola Resmi oleh Admin
            </span>
          </div>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Daftar voucher aktif yang diterbitkan oleh Admin Kukusyuk untuk member VIP.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0 self-start md:self-auto bg-surface-container px-4 py-2.5 rounded-lg">
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">
              Ketersediaan Voucher
            </span>
            <span className="font-display text-lg text-primary font-bold">
              {isLoadingPromos ? 'Memuat...' : `${promos.length} Kupon Aktif`}
            </span>
          </div>
          <button
            type="button"
            onClick={loadPromoAndMenus}
            title="Perbarui daftar voucher dari server"
            className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">refresh</span>
          </button>
        </div>
      </div>

      {/* Hero Highlight Section */}
      <div className="relative overflow-hidden rounded-xl bg-surface-container-lowest p-6 shadow-sm">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-primary-container/5 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row justify-between gap-6">
          <div className="max-w-2xl flex flex-col gap-2.5">
            <div className="inline-flex items-center gap-2 text-primary text-xs font-bold">
              <span className="material-symbols-outlined text-[18px]">verified</span>
              <span>PROGRAM VOUCHER RESMI MEMBER VIP</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
              Kode Promo &amp; Voucher Khusus VIP
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              Seluruh kode promo dan besaran potongan harga diatur langsung oleh Admin Kukusyuk sesuai periode batch PO mingguan yang sedang berlangsung.
            </p>
            {promos.length > 0 && (
              <div className="flex items-center gap-2.5 pt-1 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyAll}
                  className="px-4 py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold flex items-center gap-2 hover:bg-primary transition-all shadow-sm cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">content_copy</span>
                  Salin Semua Kode Aktif ({promos.length})
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 flex-shrink-0 w-full lg:w-auto">
            <div className="flex flex-col justify-between p-4 bg-surface-container rounded-lg min-w-[150px]">
              <div className="flex items-center justify-between text-on-surface-variant mb-1">
                <span className="text-[11px] font-bold">Total Hemat Kupon</span>
                <span className="material-symbols-outlined text-[18px] text-primary">savings</span>
              </div>
              <div>
                <span className="font-display text-lg text-primary font-bold block">
                  Rp {totalSaved.toLocaleString('id-ID')}
                </span>
                <span className="text-[11px] text-on-surface-variant">
                  Dari {displayUsages.length}x pemakaian
                </span>
              </div>
            </div>

            <div className="flex flex-col justify-between p-4 bg-secondary-container/30 rounded-lg min-w-[150px]">
              <div className="flex items-center justify-between text-on-secondary-container mb-1">
                <span className="text-[11px] font-bold">Voucher Aktif</span>
                <span className="material-symbols-outlined text-[18px]">confirmation_number</span>
              </div>
              <div>
                <span className="font-display text-lg text-on-secondary-container font-bold block">
                  {promos.length} Voucher
                </span>
                <span className="text-[11px] text-on-secondary-container">Dari Admin Panel</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter Tabs (shown only when Admin has published promos) */}
      {promos.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              { key: 'all', label: 'Semua Voucher' },
              { key: 'harian', label: 'Menu Harian PO' },
              { key: 'bulanan', label: 'Paket Bulanan' },
              { key: 'grup', label: 'Patungan Kos & Grup' },
              { key: 'snack', label: 'Free Item' },
              { key: 'merchant', label: 'Merchant Mitra' },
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
      )}

      {/* Main Voucher List OR Empty Admin-Managed State */}
      {isLoadingPromos ? (
        <div className="bg-surface-container-lowest rounded-2xl p-10 text-center shadow-sm">
          <span className="material-symbols-outlined text-3xl text-primary animate-spin">progress_activity</span>
          <p className="text-xs font-bold text-on-surface mt-2">Memuat daftar voucher resmi dari Admin...</p>
        </div>
      ) : filteredPromos.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl p-10 text-center shadow-sm border border-stone-200/70 flex flex-col items-center justify-center gap-2.5">
          <div className="w-14 h-14 rounded-2xl bg-surface-container flex items-center justify-center text-outline">
            <span className="material-symbols-outlined text-3xl">confirmation_number</span>
          </div>
          <h2 className="font-display text-lg font-bold text-on-surface">
            Belum Ada Kode Promo Aktif Saat Ini
          </h2>
          <p className="text-xs sm:text-sm text-on-surface-variant max-w-md leading-relaxed">
            Ketersediaan voucher dan kode promo khusus VIP sepenuhnya diatur oleh Admin Kukusyuk. Voucher akan otomatis muncul di halaman ini begitu diaktifkan oleh Admin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredPromos.map((promo) => {
            const usedCount = displayUsages.filter((u) => u.promo_code === promo.code).length;
            const quotaText =
              promo.max_uses_per_user != null
                ? `Sisa Kuota: ${Math.max(0, promo.max_uses_per_user - usedCount)}/${promo.max_uses_per_user}`
                : 'Kuota Aktif';
            const isCopied = copiedCode === promo.code;
            const discAmount = Number(promo.discount_amount || 0);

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
                      {promo.badge_label || 'PROMO VIP'}
                    </span>
                    <span className="text-[11px] text-on-surface-variant flex items-center gap-1 font-semibold whitespace-nowrap">
                      <span className="material-symbols-outlined text-[15px] text-primary">check_circle</span>
                      {quotaText}
                    </span>
                  </div>

                  <div>
                    <div className={`flex flex-wrap items-baseline gap-1.5 ${getHeadlineColor(promo.category)}`}>
                      <span className="font-display text-xl font-bold whitespace-nowrap">
                        {promo.value_headline ||
                          (promo.discount_type === 'percent'
                            ? `${discAmount}%`
                            : `Rp ${discAmount.toLocaleString('id-ID')}`)}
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
                        {promo.terms_row_1_value || `Rp ${Number(promo.min_spend || 0).toLocaleString('id-ID')}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-on-surface-variant text-[11px]">
                      <span>{promo.terms_row_2_label || 'Berlaku Hingga:'}</span>
                      <span className="font-bold text-on-surface">
                        {promo.terms_row_2_value || promo.valid_until || 'Selama Periode Aktif'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative flex items-center justify-between px-2 py-1">
                  <div className="w-4 h-8 bg-brand-cream rounded-r-full -ml-3 shadow-inner" />
                  <div className="flex-1 border-t-2 border-dashed border-surface-container-high mx-2" />
                  <div className="w-4 h-8 bg-brand-cream rounded-l-full -mr-3 shadow-inner" />
                </div>

                <div className="p-4 pt-1 flex items-center justify-between gap-2">
                  <div className="bg-surface-container px-3 py-1.5 rounded-lg flex items-center">
                    <span className="text-xs tracking-wider font-bold text-on-surface font-mono whitespace-nowrap">
                      {promo.code}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopySingle(promo.code)}
                      className="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-xs font-bold hover:bg-surface-variant transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        {isCopied ? 'check' : 'content_copy'}
                      </span>
                      <span>{isCopied ? 'Tersalin' : 'Salin'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyPromoToBatchPo(promo.code)}
                      className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold hover:bg-primary transition-colors cursor-pointer"
                    >
                      Pakai
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Simulator Section (Only active when Admin has published promos & menus) */}
      {promos.length > 0 && simMenus.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mt-2" id="simulator-section">
          <div className="lg:col-span-7 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">calculate</span>
              </div>
              <h2 className="font-display text-lg text-on-surface font-bold">Kalkulator Simulasi Diskon VIP</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-on-surface font-bold">Pilihan Menu Kukus</label>
                <select
                  value={selectedMenuPrice}
                  onChange={(e) => setSelectedMenuPrice(Number(e.target.value))}
                  className="w-full bg-surface-container px-3 py-2.5 rounded-lg text-xs sm:text-sm text-on-surface outline-none font-semibold"
                >
                  {simMenus.map((m, idx) => (
                    <option key={idx} value={m.price}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-on-surface font-bold">Jumlah Boks</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={simQty}
                  onChange={(e) => setSimQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  className="w-full bg-surface-container px-3 py-2 rounded-lg font-display text-sm text-on-surface font-bold outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-on-surface font-bold">Pilih Voucher Aktif</label>
              <select
                value={selectedSimVoucher}
                onChange={(e) => setSelectedSimVoucher(e.target.value)}
                className="w-full bg-surface-container px-3 py-2.5 rounded-lg text-xs sm:text-sm text-on-surface outline-none font-semibold"
              >
                {promos.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} - {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="lg:col-span-5 bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col justify-between">
            <div className="flex flex-col gap-3">
              <span className="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold">
                Estimasi Pembayaran
              </span>
              <div className="flex justify-between text-xs">
                <span className="text-on-surface-variant">Subtotal ({simQty} Boks)</span>
                <span className="font-bold">Rp {simSubtotal.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between text-xs text-primary font-bold">
                <span>Potongan Voucher</span>
                <span>{simDiscount > 0 ? `- Rp ${simDiscount.toLocaleString('id-ID')}` : `Rp 0 ${simNote}`}</span>
              </div>
              <div className="bg-surface-container p-4 rounded-lg">
                <span className="text-[11px] text-on-surface-variant block">Total Akhir:</span>
                <span className="font-display text-2xl text-primary font-bold">
                  Rp {simFinalTotal.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={!selectedSimVoucher}
              onClick={() => selectedSimVoucher && onApplyPromoToBatchPo(selectedSimVoucher)}
              className="w-full mt-4 py-3 rounded-lg bg-primary-container text-on-primary text-xs font-bold flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-sm cursor-pointer disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">shopping_cart_checkout</span>
              Gunakan Kupon Ini di PO Sekarang
            </button>
          </div>
        </div>
      )}

      {/* Coupon Usage History Table */}
      <div className="bg-surface-container-lowest p-6 rounded-xl shadow-sm flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg text-on-surface font-bold">Riwayat Pemakaian Kupon VIP</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Catatan penggunaan voucher Anda pada transaksi Batch PO.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-bold self-start sm:self-auto">
            {displayUsages.length} Transaksi
          </span>
        </div>

        {displayUsages.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-container-low text-center text-xs text-on-surface-variant">
            Belum ada riwayat pemakaian voucher.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="bg-surface-container text-on-surface-variant text-[11px] uppercase font-bold">
                  <th className="px-4 py-3 rounded-l-lg">Tanggal &amp; Jam</th>
                  <th className="px-4 py-3">Kode Kupon</th>
                  <th className="px-4 py-3">Rincian Menu</th>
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
                      - Rp {Number(u.saved_amount || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                        {u.status || 'Berhasil Digunakan'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Bottom Helper Banner */}
      <div className="bg-surface-container p-4 rounded-xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center flex-shrink-0">
            <span className="material-symbols-outlined text-[22px]">support_agent</span>
          </div>
          <div>
            <p className="font-display text-base text-on-surface font-bold">
              Butuh bantuan terkait kode voucher?
            </p>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Hubungi Admin Kukusyuk Surabaya melalui WhatsApp VIP Care.
            </p>
          </div>
        </div>
        <a
          href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
            `Halo Admin Kukusyuk, saya ${profile.full_name} ingin menanyakan informasi voucher VIP aktif.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold hover:bg-primary transition-colors whitespace-nowrap"
        >
          Chat Admin WA
        </a>
      </div>
    </div>
  );
};
