import React, { useState, useEffect } from 'react';
import {
  UserProfile,
  BatchPoMenu,
  BatchPoItem,
  BatchCartItem,
  BatchPoOrder,
  VipPromoCode,
} from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';

interface BatchPoTabProps {
  profile: UserProfile;
  batchMenu: BatchPoMenu;
  onBatchQuotaUpdated: (newBookedQuota: number) => void;
  carriedPromoCode?: string | null;
  onClearCarriedPromo?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

const DEFAULT_BATCH_ITEMS: BatchPoItem[] = [
  {
    id: 'item-ayam-herb',
    batch_id: 'batch-43',
    day_key: 'senin',
    day_label: 'Senin (25 Nov)',
    badge_top: 'Senin • Best Seller',
    badge_diet: '0% Minyak Goreng',
    title: 'Dada Ayam Herb Jahe Wangi',
    description:
      'Dada ayam fillet kukus slow-cooked dengan rempah jahe emprit, serai segar, baby wortel, dan brokoli kukus renyah.',
    image_url:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    calories: 385,
    protein_g: 42,
    fat_g: 4.5,
    carbs_g: 36,
    vip_price: 28000,
    normal_price: 35000,
    discount_badge: 'VIP -20%',
    sort_order: 1,
  },
  {
    id: 'item-salmon-ponzu',
    batch_id: 'batch-43',
    day_key: 'selasa',
    day_label: 'Selasa (26 Nov)',
    badge_top: 'Selasa • Omega-3 Focus',
    badge_diet: 'Brain Food Special',
    title: 'Salmon Ponzu Steamed Fillet',
    description:
      'Fillet salmon Norwegia pilihan dengan siraman ponzu shoyu rendah sodium, jamur enoki kukus, dan edamame segar.',
    image_url:
      'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
    calories: 420,
    protein_g: 36,
    fat_g: 11,
    carbs_g: 28,
    vip_price: 32000,
    normal_price: 42000,
    discount_badge: 'VIP Subs',
    sort_order: 2,
  },
  {
    id: 'item-dori-lemon',
    batch_id: 'batch-43',
    day_key: 'rabu',
    day_label: 'Rabu (27 Nov)',
    badge_top: 'Rabu • Rendah Kalori',
    badge_diet: 'Gluten Free',
    title: 'Dori Lemon Steam Segar',
    description:
      'Daging ikan dori lembut dengan aroma perasan lemon california, saus kecap asin wijen, dan sayur pakcoy kukus.',
    image_url:
      'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=800&q=80',
    calories: 310,
    protein_g: 34,
    fat_g: 3.0,
    carbs_g: 22,
    vip_price: 28000,
    normal_price: 35000,
    discount_badge: 'VIP -20%',
    sort_order: 3,
  },
  {
    id: 'item-tahu-tempe',
    batch_id: 'batch-43',
    day_key: 'kamis',
    day_label: 'Kamis (28 Nov)',
    badge_top: 'Kamis • Plant Protein',
    badge_diet: 'Hemat & Ringan',
    title: 'Tahu Tempe Jamur & Telur Rebus',
    description:
      'Kombinasi protein nabati & telur rebus organik dengan saus jamur tiram kukus yang gurih tanpa santan.',
    image_url:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    calories: 360,
    protein_g: 28,
    fat_g: 6.0,
    carbs_g: 30,
    vip_price: 24000,
    normal_price: 30000,
    discount_badge: 'VIP -20%',
    sort_order: 4,
  },
  {
    id: 'item-sapi-rendang',
    batch_id: 'batch-43',
    day_key: 'jumat',
    day_label: 'Jumat (29 Nov)',
    badge_top: 'Jumat • High Protein',
    badge_diet: 'Tanpa Santan Minyak',
    title: 'Sapi Rendang Steam Sehat',
    description:
      'Daging sapi tanpa lemak diungkep dan dikukus perlahan dengan rempah rendang asli tanpa minyak & santan kental, ditemani kacang merah.',
    image_url:
      'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    calories: 435,
    protein_g: 38,
    fat_g: 6.5,
    carbs_g: 32,
    vip_price: 30000,
    normal_price: 38000,
    discount_badge: 'VIP -20%',
    sort_order: 5,
  },
];

const DEFAULT_ORDERS: BatchPoOrder[] = [
  {
    id: 'ord-def-1',
    user_id: 'default',
    batch_id: 'batch-42',
    order_code: '#B42-2024',
    period_label: '18 - 22 Nov 2024',
    menu_summary: '3x Ayam Herb, 2x Salmon Ponzu',
    subtitle_label: 'Paket 5 Hari Kerja Kampus',
    total_boxes: 5,
    subtotal: 148000,
    discount_amount: 10000,
    total_paid: 138000,
    promo_code: 'VIPHEMAT10',
    dropoff_location: 'Lobi FISIP UNAIR B',
    dropoff_status: 'Terkirim - Lobi FISIP',
    items: [
      { id: 'r1-1', day: 'Senin', name: 'Dada Ayam Herb Jahe Wangi', price: 28000, qty: 3 },
      { id: 'r1-2', day: 'Selasa', name: 'Salmon Ponzu Steamed Fillet', price: 32000, qty: 2 },
    ],
    created_at: new Date(Date.now() - 4 * 86400000).toISOString(),
  },
  {
    id: 'ord-def-2',
    user_id: 'default',
    batch_id: 'batch-41',
    order_code: '#B41-2024',
    period_label: '11 - 15 Nov 2024',
    menu_summary: '2x Sapi Rendang, 2x Dori Lemon',
    subtitle_label: 'Custom Box Lobi FEB',
    total_boxes: 4,
    subtotal: 116000,
    discount_amount: 25000,
    total_paid: 91000,
    promo_code: 'KOSBARENG25',
    dropoff_location: 'Lobi FEB UNAIR B',
    dropoff_status: 'Selesai Dinikmati',
    items: [
      { id: 'r2-1', day: 'Jumat', name: 'Sapi Rendang Steam Sehat', price: 30000, qty: 2 },
      { id: 'r2-2', day: 'Rabu', name: 'Dori Lemon Steam Segar', price: 28000, qty: 2 },
    ],
    created_at: new Date(Date.now() - 11 * 86400000).toISOString(),
  },
  {
    id: 'ord-def-3',
    user_id: 'default',
    batch_id: 'batch-40',
    order_code: '#B40-2024',
    period_label: '04 - 08 Nov 2024',
    menu_summary: '5x Salmon Ponzu Steamed',
    subtitle_label: 'Pekan UTS Brain Food',
    total_boxes: 5,
    subtotal: 160000,
    discount_amount: 10000,
    total_paid: 150000,
    promo_code: 'VIPHEMAT10',
    dropoff_location: 'Lobi FISIP UNAIR B',
    dropoff_status: 'Selesai Dinikmati',
    items: [
      { id: 'r3-1', day: 'Selasa', name: 'Salmon Ponzu Steamed Fillet', price: 32000, qty: 5 },
    ],
    created_at: new Date(Date.now() - 18 * 86400000).toISOString(),
  },
];

const PROMO_RULES: Record<
  string,
  { type: 'flat' | 'percent' | 'item'; amount: number; minSpend: number; minQty?: number; maxDisc?: number }
> = {
  VIPHEMAT10: { type: 'flat', amount: 10000, minSpend: 35000 },
  KOSBARENG25: { type: 'flat', amount: 25000, minSpend: 65000, minQty: 3 },
  CLEANBULANAN: { type: 'percent', amount: 20, minSpend: 120000, maxDisc: 45000 },
  MIDTERMFUEL: { type: 'percent', amount: 30, minSpend: 30000, maxDisc: 12000 },
  FITSNACKFREE: { type: 'item', amount: 0, minSpend: 28000 },
};

export const BatchPoTab: React.FC<BatchPoTabProps> = ({
  profile,
  batchMenu,
  onBatchQuotaUpdated,
  carriedPromoCode,
  onClearCarriedPromo,
  onShowToast,
}) => {
  const [items, setItems] = useState<BatchPoItem[]>(DEFAULT_BATCH_ITEMS);
  const [orders, setOrders] = useState<BatchPoOrder[]>(DEFAULT_ORDERS);
  const [selectedDay, setSelectedDay] = useState<'all' | 'senin' | 'selasa' | 'rabu' | 'kamis' | 'jumat'>('all');
  const [itemQtys, setItemQtys] = useState<Record<string, number>>({});

  // Cart State
  const [cart, setCart] = useState<BatchCartItem[]>([
    {
      id: 'init-c1',
      item_id: 'item-ayam-herb',
      day: 'Senin',
      name: 'Dada Ayam Herb Jahe Wangi',
      price: 28000,
      qty: 1,
      boxes_per_unit: 1,
    },
    {
      id: 'init-c2',
      item_id: 'item-salmon-ponzu',
      day: 'Selasa',
      name: 'Salmon Ponzu Steamed Fillet',
      price: 32000,
      qty: 1,
      boxes_per_unit: 1,
    },
  ]);

  // Promo in Cart
  const [promoInput, setPromoInput] = useState<string>(carriedPromoCode || '');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(carriedPromoCode || null);
  const [promoRulesMap, setPromoRulesMap] = useState(PROMO_RULES);

  // Live Countdown State
  const [countdownText, setCountdownText] = useState('Sisa 14 Jam 22 Menit');
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Invoice Modal
  const [invoiceOrder, setInvoiceOrder] = useState<BatchPoOrder | null>(null);
  const [ordersOpen, setOrdersOpen] = useState<boolean>(true);

  useEffect(() => {
    if (carriedPromoCode) {
      setPromoInput(carriedPromoCode);
      setAppliedPromo(carriedPromoCode);
    }
  }, [carriedPromoCode]);

  // Countdown Timer to batch.closes_at
  useEffect(() => {
    const updateCountdown = () => {
      const targetDate = new Date(batchMenu.closes_at);
      if (isNaN(targetDate.getTime())) {
        setCountdownText('Sisa 14 Jam 22 Menit');
        return;
      }
      const diff = Math.max(0, targetDate.getTime() - Date.now());
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setCountdownText(`Sisa ${hours} Jam ${String(mins).padStart(2, '0')} Menit`);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 30000);
    return () => clearInterval(timer);
  }, [batchMenu.closes_at]);

  // Load items, orders, and promo rules from Supabase
  const loadBatchData = async () => {
    try {
      const { data: settingsRows } = await supabase.from('system_settings').select('*').limit(1);
      if (settingsRows && settingsRows.length > 0) {
        setOrdersOpen((settingsRows[0] as any).orders_open !== false);
      }
    } catch {
      // default open
    }
    try {
      const { data: itemData } = await supabase
        .from('batch_po_items')
        .select('*')
        .order('sort_order', { ascending: true });
      if (itemData && itemData.length > 0) {
        setItems(itemData as BatchPoItem[]);
      }
    } catch {
      // keep defaults
    }

    if (profile.id) {
      try {
        const { data: orderData } = await supabase
          .from('batch_po_orders')
          .select('*')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false });
        if (orderData && orderData.length > 0) {
          setOrders(orderData as BatchPoOrder[]);
        }
      } catch {
        // keep defaults
      }
    }

    try {
      const { data: promos } = await supabase
        .from('promo_codes')
        .select('*')
        .eq('is_vip_only', true)
        .eq('is_active', true);
      if (promos && promos.length > 0) {
        const nextMap = { ...PROMO_RULES };
        (promos as VipPromoCode[]).forEach((p) => {
          nextMap[p.code.toUpperCase()] = {
            type: p.discount_type || 'flat',
            amount: p.discount_amount || 0,
            minSpend: p.min_spend || 0,
            minQty: p.min_qty || 1,
            maxDisc: p.max_discount || undefined,
          };
        });
        setPromoRulesMap(nextMap);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBatchData();
  }, [profile.id]);

  // KPI Metrics
  const remainingQuota = Math.max(0, batchMenu.total_quota - batchMenu.booked_quota);
  const bookedPct = Math.min(100, Math.round((batchMenu.booked_quota / Math.max(1, batchMenu.total_quota)) * 100));

  // Cart Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalBoxes = cart.reduce((sum, item) => sum + item.qty * (item.boxes_per_unit || 1), 0);

  let promoDiscount = 0;
  if (appliedPromo) {
    const rule = promoRulesMap[appliedPromo.toUpperCase()];
    if (rule && subtotal >= rule.minSpend && totalBoxes >= (rule.minQty || 1)) {
      if (rule.type === 'flat') {
        promoDiscount = rule.amount;
      } else if (rule.type === 'percent') {
        const raw = Math.round((subtotal * rule.amount) / 100);
        promoDiscount = rule.maxDisc ? Math.min(raw, rule.maxDisc) : raw;
      }
    }
  }

  const totalFinal = Math.max(0, subtotal - promoDiscount);

  const getItemQty = (id: string) => itemQtys[id] || 1;
  const adjustItemQty = (id: string, delta: number) => {
    setItemQtys((prev) => ({
      ...prev,
      [id]: Math.max(1, Math.min(10, (prev[id] || 1) + delta)),
    }));
  };

  const handleAddItemToCart = (item: BatchPoItem) => {
    const qty = getItemQty(item.id);
    setCart((prev) => {
      const existing = prev.find((c) => c.item_id === item.id && !c.is_bundle);
      if (existing) {
        return prev.map((c) => (c.id === existing.id ? { ...c, qty: c.qty + qty } : c));
      }
      return [
        ...prev,
        {
          id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          item_id: item.id,
          day: item.day_label.split(' ')[0],
          name: item.title,
          price: item.vip_price,
          qty,
          boxes_per_unit: 1,
        },
      ];
    });
    onShowToast(`${qty}x ${item.title} ditambahkan ke Keranjang Batch!`, 'success');
  };

  const handleAddBundle = () => {
    const bundlePrice = batchMenu.bundle_price || 130000;
    const bundleTitle = batchMenu.bundle_title || 'Bundling 5 Hari Kerja (Sen-Jum)';
    setCart((prev) => [
      {
        id: 'bundle-' + Date.now(),
        day: 'Bundle 5 Hari',
        name: bundleTitle,
        price: bundlePrice,
        qty: 1,
        boxes_per_unit: 5,
        is_bundle: true,
      },
      ...prev,
    ]);
    onShowToast('Paket Bundle 5 Hari Kerja (5 Boks) ditambahkan ke keranjang!', 'success');
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((c) => c.id !== id));
  };

  const handleApplyPromoInput = () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) {
      setAppliedPromo(null);
      if (onClearCarriedPromo) onClearCarriedPromo();
      return;
    }
    if (promoRulesMap[clean]) {
      setAppliedPromo(clean);
      onShowToast(`Kupon ${clean} diterapkan ke keranjang!`, 'success');
    } else {
      onShowToast(`Kode kupon "${clean}" tidak ditemukan atau tidak berlaku untuk Batch PO.`, 'error');
    }
  };

  const handleCheckoutCart = async () => {
    if (cart.length === 0) {
      onShowToast('Keranjang Batch masih kosong. Pilih menu terlebih dahulu.', 'error');
      return;
    }
    setIsCheckingOut(true);

    const summaryText = cart.map((c) => `${c.qty}x ${c.name}`).join(', ');
    try {
      const { data, error } = await supabase.rpc('checkout_batch_po_cart', {
        p_batch_id: batchMenu.id,
        p_period_label: batchMenu.period_label.replace('Periode: ', ''),
        p_menu_summary: summaryText,
        p_subtitle_label: `Drop-off ${profile.campus_name || 'Lobi Kampus'}`,
        p_total_boxes: totalBoxes,
        p_subtotal: subtotal,
        p_discount_amount: promoDiscount,
        p_total_paid: totalFinal,
        p_promo_code: appliedPromo,
        p_dropoff_location: batchMenu.dropoff_location_label || profile.faculty_lobby || 'Lobi FISIP & FEB UNAIR B',
        p_items: cart,
      });

      if (error) throw error;

      const orderCode = data?.order_code || `#B43-${Math.floor(1000 + Math.random() * 9000)}`;
      onBatchQuotaUpdated(Math.min(batchMenu.total_quota, batchMenu.booked_quota + totalBoxes));
      setCart([]);
      setAppliedPromo(null);
      setPromoInput('');
      if (onClearCarriedPromo) onClearCarriedPromo();

      await loadBatchData();
      onShowToast(`Slot Batch PO berhasil dikunci! Nomor Order: ${orderCode}`, 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'Gagal mengunci slot Batch PO.', 'error');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleReorder = (order: BatchPoOrder) => {
    if (!order.items || order.items.length === 0) {
      onShowToast('Detail item pesanan tidak tersedia untuk re-order.', 'info');
      return;
    }
    const cloned = order.items.map((it, idx) => ({
      ...it,
      id: 're-' + Date.now() + '-' + idx,
    }));
    setCart(cloned);
    if (order.promo_code) {
      setPromoInput(order.promo_code);
      setAppliedPromo(order.promo_code);
    }
    document.getElementById('batch-cart-widget')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    onShowToast(`Pesanan ${order.order_code} dimasukkan kembali ke Keranjang Batch!`, 'success');
  };

  const filteredItems = selectedDay === 'all' ? items : items.filter((it) => it.day_key === selectedDay);

  const timelineStep = batchMenu.timeline_step || 2;
  const timelineSteps = [
    { num: 1, title: '1. Akses VIP Terbuka', desc: 'Jumat, 09.00 WIB (Prioritas 24 jam)' },
    { num: 2, title: '2. Kunci Menu & Slot', desc: 'Sabtu, 21.00 WIB (Tenggat Pemesanan)' },
    { num: 3, title: '3. Dapur Masak Fresh', desc: 'Senin Pagi 06.00 WIB (Kukus Harian)' },
    { num: 4, title: '4. Drop-off Lobi Kampus', desc: '11.45 - 12.00 WIB di Lobi Fakultas' },
  ];

  return (
    <div id="tab-batch-po" className="flex flex-col w-full gap-6 font-sans text-on-surface">
      {/* TOP BANNER & ACTION HEADER */}
      <section className="w-full bg-surface-container-lowest rounded-xl p-5 md:p-6 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-secondary-fixed/30 blur-2xl pointer-events-none"></div>
        <div className="flex flex-col gap-4 relative z-10">
          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary text-[11px] font-bold shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[14px]">stars</span>
              FITUR EKSKLUSIF VIP #04
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[14px]">event_available</span>
              Batch PO Terbuka: {batchMenu.batch_code || 'Batch #43'} ({batchMenu.period_label.replace('Periode: ', '')})
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-error text-[11px] font-bold shadow-[2px_2px_0_0_#18181b] animate-pulse">
              <span className="material-symbols-outlined text-[14px]">alarm</span>
              Priority Window: {countdownText}
            </span>
          </div>

          {/* Title & Headline */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex flex-col max-w-3xl gap-1">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                  Batch PO Khusus Mingguan
                </h1>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-bold">
                  Prioritas Mahasiswa VIP
                </span>
              </div>
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                Akses 24 jam lebih awal sebelum dibuka untuk umum. Amankan kuota menu protein kukus favoritmu tanpa khawatir kehabisan saat jam istirahat kuliah di {profile.campus_name || 'kampus'}.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => document.getElementById('mealsList')?.scrollIntoView({ behavior: 'smooth' })}
                className="px-4 py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold shadow-[3px_3px_0_0_#18181b] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">lock_clock</span>
                Kunci Kuota Sekarang
              </button>
              <button
                type="button"
                onClick={() => document.getElementById('batch-timeline-widget')?.scrollIntoView({ behavior: 'smooth' })}
                className="px-4 py-2.5 rounded-lg bg-surface-container-low text-on-surface text-xs font-bold shadow-[3px_3px_0_0_#18181b] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">calendar_month</span>
                Jadwal Siklus Batch
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* TOP METRIC KPI CARDS */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1 */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Sisa Kuota VIP {batchMenu.batch_code || 'Batch #43'}
              </span>
              <div className="font-display text-2xl sm:text-3xl text-primary font-bold mt-1">
                {remainingQuota}{' '}
                <span className="text-on-surface-variant text-base font-normal">/ {batchMenu.total_quota} Porsi</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-primary-fixed flex items-center justify-center text-on-primary-fixed shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[22px]">inventory_2</span>
            </div>
          </div>
          <div className="flex flex-col gap-1.5 mt-1">
            <div className="w-full bg-surface-container-highest h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-primary-container h-full rounded-full transition-all duration-500"
                style={{ width: `${bookedPct}%` }}
              ></div>
            </div>
            <div className="flex justify-between items-center text-[11px] text-on-surface-variant font-semibold">
              <span className="text-secondary font-bold">{bookedPct}% Terpesan</span>
              <span>Khusus Drop-off {profile.campus_name || 'Surabaya'}</span>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Harga Khusus VIP Member
              </span>
              <div className="font-display text-2xl sm:text-3xl text-on-surface font-bold mt-1">
                Rp 28.000 <span className="text-xs text-on-surface-variant font-normal">/ boks</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-container shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[22px]">loyalty</span>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-lg text-on-surface text-[11px]">
            <span className="line-through text-outline">Rp 35.000</span>
            <span className="text-primary font-bold">Hemat Rp 7.000 / boks</span>
            <span className="ml-auto px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed font-bold">
              20% OFF
            </span>
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Jadwal Drop-off Terdekat
              </span>
              <div className="font-display text-xl font-bold text-on-surface mt-1">
                {batchMenu.dropoff_date_label || 'Senin, 25 Nov'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[22px]">schedule</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded-lg">
            <span className="material-symbols-outlined text-[18px] text-primary">pin_drop</span>
            <span className="text-[11px] font-bold text-on-surface truncate">
              {batchMenu.dropoff_location_label || '11.45 WIB • Lobi FISIP & FEB UNAIR B'}
            </span>
          </div>
        </div>
      </section>

      {/* MAIN WORKSPACE GRID: CATALOG (8 cols) & SIDEBAR (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* EARLY BIRD BUNDLE CARD */}
          <div className="w-full bg-gradient-to-r from-[#15803d] to-[#006c49] rounded-xl p-4 sm:p-5 text-white shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center text-secondary-fixed flex-shrink-0 shadow-[2px_2px_0_0_#18181b]">
                <span className="material-symbols-outlined text-[32px]">takeout_dining</span>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold bg-secondary-fixed text-on-secondary-fixed px-2 py-0.5 rounded-full uppercase">
                    Super Saver
                  </span>
                  <span className="text-[11px] font-semibold text-on-primary-container">
                    {batchMenu.bundle_bonus || 'Gratis Cold Brew Tea'}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold leading-tight mt-0.5">
                  {batchMenu.bundle_title || 'Paket Langganan 5 Hari Kerja (Senin - Jumat)'}
                </h2>
                <p className="text-xs text-on-primary-container mt-0.5">
                  Hemat Rp {(batchMenu.bundle_savings || 45000).toLocaleString('id-ID')} + Jaminan loker pendingin pick-up otomatis selama seminggu penuh.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddBundle}
              className="w-full sm:w-auto px-4 py-3 rounded-lg bg-surface-container-lowest text-primary text-xs font-bold shadow-[3px_3px_0_0_#18181b] hover:bg-surface-container-low transition-all whitespace-nowrap flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
              Ambil Bundle (Rp {((batchMenu.bundle_price || 130000) / 1000).toFixed(0)}K)
            </button>
          </div>

          {/* DAY SELECTOR TABS */}
          <div className="bg-surface-container-lowest rounded-xl p-2 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-wrap gap-2 items-center">
            {(
              [
                { key: 'all', label: 'Semua Hari' },
                { key: 'senin', label: 'Senin' },
                { key: 'selasa', label: 'Selasa' },
                { key: 'rabu', label: 'Rabu' },
                { key: 'kamis', label: 'Kamis' },
                { key: 'jumat', label: 'Jumat' },
              ] as const
            ).map((tab) => {
              const isAct = selectedDay === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setSelectedDay(tab.key)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                    isAct
                      ? 'bg-primary-container text-on-primary shadow-[2px_2px_0_0_#18181b]'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container-high'
                  }`}
                >
                  {tab.key === 'all' && <span className="material-symbols-outlined text-[16px]">calendar_today</span>}
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* MEAL CATALOG CARDS */}
          <div className="flex flex-col gap-4" id="mealsList">
            {filteredItems.map((item) => {
              const qty = getItemQty(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col md:flex-row gap-4 items-center"
                >
                  <div className="w-full md:w-48 h-44 rounded-xl overflow-hidden relative flex-shrink-0 shadow-[2px_2px_0_0_#18181b]">
                    <img src={item.image_url} alt={item.title} className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold shadow-[1px_1px_0_0_#18181b]">
                      {item.badge_top}
                    </span>
                  </div>

                  <div className="flex flex-col justify-between flex-1 w-full gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-on-surface">{item.title}</h3>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed whitespace-nowrap">
                          {item.badge_diet}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-on-surface-variant">{item.description}</p>
                    </div>

                    {/* Nutritional Macros Bar */}
                    <div className="grid grid-cols-4 gap-2 bg-surface-container-low p-2 rounded-lg text-center">
                      <div>
                        <div className="text-[10px] text-on-surface-variant font-bold">Kalori</div>
                        <div className="text-xs font-bold text-on-surface">{item.calories} kkal</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-primary font-bold">Protein</div>
                        <div className="text-xs font-bold text-primary">{item.protein_g}g</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-on-surface-variant font-bold">Lemak</div>
                        <div className="text-xs font-bold text-on-surface">{item.fat_g}g</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-on-surface-variant font-bold">Karbo</div>
                        <div className="text-xs font-bold text-on-surface">{item.carbs_g}g</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-lg font-bold text-primary">
                          Rp {item.vip_price.toLocaleString('id-ID')}
                        </span>
                        <span className="text-xs line-through text-outline">
                          Rp {item.normal_price.toLocaleString('id-ID')}
                        </span>
                        <span className="text-[10px] font-bold text-on-secondary-container bg-secondary-container px-1.5 py-0.5 rounded">
                          {item.discount_badge}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex items-center bg-surface-container-high rounded-lg p-1 shadow-[2px_2px_0_0_#18181b]">
                          <button
                            type="button"
                            onClick={() => adjustItemQty(item.id, -1)}
                            className="w-7 h-7 rounded flex items-center justify-center bg-surface-container-lowest text-on-surface hover:bg-surface-variant font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-8 text-center text-xs font-bold">{qty}</span>
                          <button
                            type="button"
                            onClick={() => adjustItemQty(item.id, 1)}
                            className="w-7 h-7 rounded flex items-center justify-center bg-surface-container-lowest text-on-surface hover:bg-surface-variant font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddItemToCart(item)}
                          className="px-3.5 py-2 rounded-lg bg-primary-container text-on-primary text-xs font-bold shadow-[2px_2px_0_0_#18181b] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]">add</span>
                          Tambah
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: 3 SIDEBAR WIDGETS (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* WIDGET 1: CART SUMMARY (Sticky) */}
          <div
            id="batch-cart-widget"
            className="lg:sticky lg:top-20 bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] border-t-4 border-t-primary flex flex-col gap-3.5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[22px]">shopping_bag</span>
                <h3 className="font-display text-lg font-bold text-on-surface">Keranjang Batch</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-bold">
                {cart.length} Menu ({totalBoxes} Boks)
              </span>
            </div>

            {/* Selected Items */}
            {cart.length === 0 ? (
              <div className="p-4 text-center bg-surface-container-low rounded-lg text-xs text-on-surface-variant">
                Keranjang masih kosong. Klik <strong>+ Tambah</strong> pada menu di samping!
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-56 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between p-2.5 rounded-lg text-xs ${
                      c.is_bundle ? 'bg-primary-fixed text-on-primary-fixed' : 'bg-surface-container-low'
                    }`}
                  >
                    <div className="flex flex-col min-w-0 pr-2 flex-1">
                      <span className="font-bold truncate">
                        {c.day}: {c.name}
                      </span>
                      <span className="text-[11px] opacity-80">
                        {c.qty}x @ Rp {c.price.toLocaleString('id-ID')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold whitespace-nowrap">
                        Rp {(c.price * c.qty).toLocaleString('id-ID')}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCartItem(c.id)}
                        className="text-error hover:opacity-75 cursor-pointer"
                        title="Hapus item"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Promo Code Input / Carried Pill */}
            <div className="pt-2 border-t border-surface-container-highest space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Kode promo (misal VIPHEMAT10)"
                  className="flex-1 rounded-lg border border-[#18181b]/30 bg-surface-container-low px-2.5 py-1.5 text-xs font-mono font-bold text-on-surface focus:outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={handleApplyPromoInput}
                  className="px-3 py-1.5 rounded-lg bg-stone-900 text-white text-[11px] font-bold hover:bg-stone-800 cursor-pointer"
                >
                  Pakai
                </button>
              </div>
              {appliedPromo && (
                <div className="flex items-center justify-between bg-secondary-container/40 px-2.5 py-1 rounded text-[11px] font-bold text-on-secondary-container">
                  <span>Kupon aktif: {appliedPromo}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedPromo(null);
                      setPromoInput('');
                      if (onClearCarriedPromo) onClearCarriedPromo();
                    }}
                    className="text-error hover:underline cursor-pointer"
                  >
                    Lepas
                  </button>
                </div>
              )}
            </div>

            {/* Calculations */}
            <div className="flex flex-col gap-1.5 pt-2 border-t border-surface-container-highest text-xs">
              <div className="flex justify-between items-center text-on-surface-variant">
                <span>Subtotal Menu</span>
                <span className="font-bold text-on-surface">Rp {subtotal.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between items-center text-primary">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">sell</span>
                  Diskon Kupon VIP
                </span>
                <span className="font-bold">-Rp {promoDiscount.toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">local_shipping</span>
                  Drop-off Lobi {profile.campus_name || 'Kampus'}
                </span>
                <span className="text-[10px] text-on-secondary-container bg-secondary-container px-1.5 py-0.5 rounded font-bold">
                  GRATIS VIP
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 mt-1 border-t border-surface-container-highest">
                <span className="font-display text-base font-bold text-on-surface">Total Akhir</span>
                <span className="font-display text-xl font-bold text-primary">
                  Rp {totalFinal.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {!ordersOpen && (
              <div className="p-2.5 rounded-lg bg-[#ffdad6] border-2 border-[#ba1a1a] text-[#93000a] text-xs font-bold text-center">
                Pemesanan sedang ditutup sementara oleh Admin
              </div>
            )}
            <button
              type="button"
              disabled={!ordersOpen || isCheckingOut || cart.length === 0}
              onClick={handleCheckoutCart}
              className="w-full py-3 rounded-lg bg-primary-container text-on-primary text-xs sm:text-sm font-bold shadow-[3px_3px_0_0_#18181b] hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">
                {!ordersOpen ? 'lock' : isCheckingOut ? 'sync' : 'task_alt'}
              </span>
              {!ordersOpen
                ? 'Pemesanan Ditutup Sementara'
                : isCheckingOut
                ? 'Mengunci Slot Batch...'
                : `Konfirmasi & Kunci Slot ${batchMenu.batch_code || 'Batch #43'}`}
            </button>
            <span className="text-center text-[11px] text-on-surface-variant -mt-1">
              Slot langsung diproteksi, bayar via QRIS / Saldo VIP
            </span>
          </div>

          {/* WIDGET 2: TIMELINE FLOW BATCH */}
          <div
            id="batch-timeline-widget"
            className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col gap-3"
          >
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary text-[20px]">timeline</span>
              <h3 className="font-display text-base font-bold text-on-surface">Alur Batch PO Mingguan</h3>
            </div>
            <div className="flex flex-col gap-3 mt-1 relative pl-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-surface-container-highest">
              {timelineSteps.map((st) => {
                const isDone = st.num < timelineStep;
                const isActive = st.num === timelineStep;
                return (
                  <div key={st.num} className="relative flex flex-col gap-0.5">
                    {isDone ? (
                      <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-primary flex items-center justify-center text-white">
                        <span className="material-symbols-outlined text-[10px]">check</span>
                      </div>
                    ) : isActive ? (
                      <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-secondary ring-4 ring-secondary-container"></div>
                    ) : (
                      <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-surface-container-highest"></div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold ${
                          isDone || isActive ? 'text-on-surface' : 'text-on-surface-variant'
                        }`}
                      >
                        {st.title}
                      </span>
                      {isDone ? (
                        <span className="text-[10px] text-primary font-bold">SELESAI</span>
                      ) : isActive ? (
                        <span className="text-[10px] bg-secondary-container text-on-secondary-container px-1.5 rounded font-bold">
                          AKTIF SEKARANG
                        </span>
                      ) : (
                        <span className="text-[10px] text-outline font-bold">MENDATANG</span>
                      )}
                    </div>
                    <span className="text-[11px] text-on-surface-variant">{st.desc}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* WIDGET 3: BENEFIT AKSES VIP BATCH */}
          <div className="bg-surface-container-low rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col gap-2">
            <div className="flex items-center gap-2 text-primary">
              <span className="material-symbols-outlined text-[20px]">verified</span>
              <span className="text-xs font-bold uppercase tracking-wider">Benefit Akses VIP Batch</span>
            </div>
            <ul className="flex flex-col gap-1.5 text-xs text-on-surface-variant">
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary mt-0.5">check_circle</span>
                <span>Jaminan porsi tidak kehabisan menu favorit.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary mt-0.5">check_circle</span>
                <span>Bebas ubah alamat gedung / lobi hingga H-1 pukul 20.00 WIB.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] text-primary mt-0.5">check_circle</span>
                <span>Prioritas jalur antrian cepat di loker drop-off satpam lobi.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* BOTTOM SECTION: BATCH ORDER HISTORY */}
      <section className="w-full bg-surface-container-lowest rounded-xl p-5 md:p-6 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col gap-4 mt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl text-on-surface font-bold">
              Riwayat &amp; Status Pesanan Batch PO
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Pantau pesanan batch sebelumnya dan pesan ulang kombinasi favoritmu dengan satu klik.
            </p>
          </div>
          <span className="text-[11px] font-bold text-on-surface-variant">
            Total {orders.length} Batch Terselesaikan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant text-[11px] font-bold uppercase">
                <th className="py-3 px-4 rounded-l-lg">BATCH ID</th>
                <th className="py-3 px-4">PERIODE TANGGAL</th>
                <th className="py-3 px-4">MENU TERPILIH</th>
                <th className="py-3 px-4 text-center">TOTAL BOKS</th>
                <th className="py-3 px-4">STATUS DROP-OFF</th>
                <th className="py-3 px-4 rounded-r-lg text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high text-xs sm:text-sm">
              {orders.map((ord) => {
                const isDelivered = ord.dropoff_status.toLowerCase().includes('terkirim');
                const isWaiting = ord.dropoff_status.toLowerCase().includes('menunggu');
                return (
                  <tr key={ord.id} className="hover:bg-surface-container-low/50 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-on-surface font-mono whitespace-nowrap">
                      {ord.order_code}
                    </td>
                    <td className="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">{ord.period_label}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-on-surface block">{ord.menu_summary}</span>
                      <span className="text-[11px] text-outline">{ord.subtitle_label}</span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-on-surface whitespace-nowrap">
                      {ord.total_boxes} Boks
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {isDelivered ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-ping"></span>
                          {ord.dropoff_status}
                        </span>
                      ) : isWaiting ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                          <span className="material-symbols-outlined text-[14px]">schedule</span>
                          {ord.dropoff_status}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface text-[11px] font-bold">
                          <span className="material-symbols-outlined text-[14px] text-primary">done_all</span>
                          {ord.dropoff_status}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(ord)}
                          className="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-[11px] font-bold hover:bg-surface-container-highest transition-colors inline-flex items-center gap-1 shadow-[1px_1px_0_0_#18181b] cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">receipt_long</span>
                          Invoice
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReorder(ord)}
                          className="px-2.5 py-1.5 rounded-lg bg-primary-container text-on-primary text-[11px] font-bold shadow-[1px_1px_0_0_#18181b] hover:-translate-y-0.5 transition-all inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">replay</span>
                          Re-order
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 border-2 border-[#18181b] shadow-[6px_6px_0_0_#18181b] space-y-4">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Struk Pesanan Batch PO
                </span>
                <h3 className="font-display text-lg font-bold text-on-surface">{invoiceOrder.order_code}</h3>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="w-8 h-8 rounded-full bg-stone-100 hover:bg-stone-200 flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500">Periode:</span>
                <span className="font-bold">{invoiceOrder.period_label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Lokasi Drop-off:</span>
                <span className="font-bold">{invoiceOrder.dropoff_location || 'Lobi Kampus'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Status:</span>
                <span className="font-bold text-primary">{invoiceOrder.dropoff_status}</span>
              </div>
            </div>

            <div className="bg-surface-container-low rounded-xl p-3 space-y-2 text-xs">
              <p className="font-bold text-on-surface">Daftar Menu:</p>
              {(invoiceOrder.items || []).map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {it.qty}x {it.name}
                  </span>
                  <span className="font-bold">Rp {(it.price * it.qty).toLocaleString('id-ID')}</span>
                </div>
              ))}
              {invoiceOrder.discount_amount > 0 && (
                <div className="flex justify-between text-primary font-bold pt-1 border-t border-stone-200">
                  <span>Diskon ({invoiceOrder.promo_code || 'VIP'}):</span>
                  <span>-Rp {invoiceOrder.discount_amount.toLocaleString('id-ID')}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-stone-300">
                <span>Total Bayar:</span>
                <span className="text-primary">Rp {invoiceOrder.total_paid.toLocaleString('id-ID')}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-lg bg-surface-container text-on-surface text-xs font-bold border border-[#18181b]/30 cursor-pointer"
              >
                Cetak / PDF
              </button>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                className="flex-1 py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold cursor-pointer"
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
