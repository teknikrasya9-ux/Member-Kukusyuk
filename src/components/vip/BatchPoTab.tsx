import React, { useState, useEffect, useCallback } from 'react';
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
  batchMenu: BatchPoMenu | null;
  onBatchQuotaUpdated: (newBookedQuota: number) => void;
  onOrderCreated?: (order: BatchPoOrder, dropoffLocation: string) => void;
  carriedPromoCode?: string | null;
  onClearCarriedPromo?: () => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

const DEFAULT_BATCH_ITEMS: BatchPoItem[] = [
  {
    id: 'item-ayam-herb',
    batch_id: 'batch-weekly',
    day_key: 'senin',
    day_label: 'Senin',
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
    batch_id: 'batch-weekly',
    day_key: 'selasa',
    day_label: 'Selasa',
    badge_top: 'Selasa • Omega-3 Focus',
    badge_diet: 'High Omega-3',
    title: 'Salmon Ponzu Steamed Fillet',
    description:
      'Fillet salmon pilihan dengan siraman ponzu shoyu rendah sodium, jamur enoki kukus, dan edamame segar.',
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
    batch_id: 'batch-weekly',
    day_key: 'rabu',
    day_label: 'Rabu',
    badge_top: 'Rabu • Rendah Kalori',
    badge_diet: 'Gluten Free',
    title: 'Dori Lemon Steam Segar',
    description:
      'Daging ikan dori lembut dengan aroma perasan lemon segar, saus kecap asin wijen, dan sayur pakcoy kukus.',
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
    batch_id: 'batch-weekly',
    day_key: 'kamis',
    day_label: 'Kamis',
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
    batch_id: 'batch-weekly',
    day_key: 'jumat',
    day_label: 'Jumat',
    badge_top: 'Jumat • High Protein',
    badge_diet: 'Tanpa Santan Minyak',
    title: 'Sapi Rendang Steam Sehat',
    description:
      'Daging sapi tanpa lemak diungkep dan dikukus perlahan dengan rempah rendang asli tanpa minyak & santan kental.',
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

const DROPOFF_LOBBY_OPTIONS = [
  'Lobi FISIP, UNAIR Kampus B',
  'Lobi FEB, UNAIR Kampus B',
  'Lobi FIB, UNAIR Kampus B',
  'Gedung Pusat / Lobi ITS Sukolilo',
  'Lobi FEB, UPN Veteran Jatim',
  'Lobi Rektorat, UNESA Surabaya',
];

type PromoRule = {
  type: 'flat' | 'percent' | 'item';
  amount: number;
  minSpend: number;
  minQty?: number;
  maxDisc?: number;
};

const safeRp = (val: unknown): string => {
  const num = Number(val ?? 0);
  return (Number.isFinite(num) ? num : 0).toLocaleString('id-ID');
};

const parseOrderItems = (raw: unknown): BatchCartItem[] => {
  if (Array.isArray(raw)) return raw as BatchCartItem[];
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as BatchCartItem[]) : [];
    } catch {
      return [];
    }
  }
  return [];
};

export const BatchPoTab: React.FC<BatchPoTabProps> = ({
  profile,
  batchMenu,
  onBatchQuotaUpdated,
  onOrderCreated,
  carriedPromoCode,
  onClearCarriedPromo,
  onShowToast,
}) => {
  const [items, setItems] = useState<BatchPoItem[]>(DEFAULT_BATCH_ITEMS);
  const [orders, setOrders] = useState<BatchPoOrder[]>([]);
  const [selectedDay, setSelectedDay] = useState<
    'all' | 'senin' | 'selasa' | 'rabu' | 'kamis' | 'jumat'
  >('all');
  const [itemQtys, setItemQtys] = useState<Record<string, number>>({});

  // Cart State (starts empty — no fake prefilled items)
  const [cart, setCart] = useState<BatchCartItem[]>([]);
  const [selectedDropoff, setSelectedDropoff] = useState<string>(
    profile.faculty_lobby || DROPOFF_LOBBY_OPTIONS[0]
  );

  // Promo in Cart (100% loaded from active Admin promo_codes)
  const [promoInput, setPromoInput] = useState<string>(carriedPromoCode || '');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(carriedPromoCode || null);
  const [promoRulesMap, setPromoRulesMap] = useState<Record<string, PromoRule>>({});

  // Live Countdown State
  const [countdownText, setCountdownText] = useState('Akses Prioritas VIP Aktif');
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  // Invoice Modal
  const [invoiceOrder, setInvoiceOrder] = useState<BatchPoOrder | null>(null);
  const [ordersOpen, setOrdersOpen] = useState<boolean>(true);

  useEffect(() => {
    if (profile.faculty_lobby) {
      setSelectedDropoff(profile.faculty_lobby);
    }
  }, [profile.faculty_lobby]);

  useEffect(() => {
    if (carriedPromoCode) {
      setPromoInput(carriedPromoCode);
      setAppliedPromo(carriedPromoCode);
    }
  }, [carriedPromoCode]);

  // Null-safe Countdown Timer to batchMenu?.closes_at
  useEffect(() => {
    const updateCountdown = () => {
      const closesRaw = batchMenu?.closes_at;
      if (!closesRaw) {
        setCountdownText('Akses Prioritas VIP Terbuka');
        return;
      }
      const targetDate = new Date(closesRaw);
      if (isNaN(targetDate.getTime())) {
        setCountdownText(String(closesRaw));
        return;
      }
      const diff = targetDate.getTime() - Date.now();
      if (diff <= 0) {
        setCountdownText('Periode Batch Aktif');
        return;
      }
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setCountdownText(`Sisa ${hours} Jam ${String(mins).padStart(2, '0')} Menit`);
    };

    updateCountdown();
    const timer = window.setInterval(updateCountdown, 30000);
    return () => window.clearInterval(timer);
  }, [batchMenu?.closes_at]);

  // Load items, user's real orders, and Admin promo rules from Supabase
  const loadBatchData = useCallback(async () => {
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
      // keep default catalog items
    }

    if (profile.id) {
      try {
        const { data: orderData } = await supabase
          .from('batch_po_orders')
          .select('*')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false });
        setOrders(((orderData || []) as BatchPoOrder[]));
      } catch {
        setOrders([]);
      }
    }

    try {
      const { data: promos } = await supabase
        .from('promo_codes')
        .select('*')
        .eq('is_active', true);
      const nextMap: Record<string, PromoRule> = {};
      ((promos || []) as VipPromoCode[]).forEach((p) => {
        if (p.code && p.category !== 'membership') {
          nextMap[String(p.code).toUpperCase()] = {
            type: p.discount_type || 'flat',
            amount: Number(p.discount_amount || 0),
            minSpend: Number(p.min_spend || 0),
            minQty: Number(p.min_qty || 1),
            maxDisc: p.max_discount ? Number(p.max_discount) : undefined,
          };
        }
      });
      setPromoRulesMap(nextMap);
    } catch {
      setPromoRulesMap({});
    }
  }, [profile.id]);

  useEffect(() => {
    loadBatchData();
  }, [loadBatchData]);

  // Null-safe KPI Metrics
  const totalQuota = Number(batchMenu?.total_quota ?? 50);
  const bookedQuota = Number(batchMenu?.booked_quota ?? 0);
  const remainingQuota = Math.max(0, totalQuota - bookedQuota);
  const bookedPct = Math.min(100, Math.round((bookedQuota / Math.max(1, totalQuota)) * 100));

  const safeBatchCode = batchMenu?.batch_code || batchMenu?.batch_label || 'Batch Mingguan';
  const safePeriodLabel = String(batchMenu?.period_label || 'Minggu Berjalan').replace(
    'Periode: ',
    ''
  );
  const safeDropoffDateLabel = batchMenu?.dropoff_date_label || 'Senin - Jumat (11.45 WIB)';
  const safeBundlePrice = Number(batchMenu?.bundle_price ?? 130000);
  const safeBundleSavings = Number(batchMenu?.bundle_savings ?? 45000);
  const safeBundleTitle =
    batchMenu?.bundle_title || 'Paket Langganan 5 Hari Kerja (Senin - Jumat)';
  const safeBundleBonus = batchMenu?.bundle_bonus || 'Bebas Ongkir Lobi Kampus';

  // Cart Calculations
  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0),
    0
  );
  const totalBoxes = cart.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.boxes_per_unit || 1),
    0
  );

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
    const dayText = String(item.day_label || item.day_key || 'Menu').split(' ')[0];
    const priceNum = Number(item.vip_price ?? 28000);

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
          day: dayText,
          name: item.title || 'Menu Kukus VIP',
          price: priceNum,
          qty,
          boxes_per_unit: 1,
        },
      ];
    });
    onShowToast(`${qty}x ${item.title} ditambahkan ke Keranjang Batch!`, 'success');
  };

  const handleAddBundle = () => {
    setCart((prev) => [
      {
        id: 'bundle-' + Date.now(),
        day: 'Bundle 5 Hari',
        name: safeBundleTitle,
        price: safeBundlePrice,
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
      onClearCarriedPromo?.();
      return;
    }
    if (promoRulesMap[clean]) {
      setAppliedPromo(clean);
      onShowToast(`Kupon ${clean} diterapkan ke keranjang!`, 'success');
    } else {
      setAppliedPromo(null);
      onShowToast(`Kode kupon "${clean}" tidak tersedia atau belum diaktifkan Admin.`, 'error');
    }
  };

  const handleCheckoutCart = async () => {
    if (cart.length === 0) {
      onShowToast('Keranjang Batch masih kosong. Pilih menu terlebih dahulu.', 'error');
      return;
    }
    const dropoffTarget = selectedDropoff.trim() || DROPOFF_LOBBY_OPTIONS[0];
    setIsCheckingOut(true);

    const summaryText = cart.map((c) => `${c.qty}x ${c.name}`).join(', ');
    const targetBatchId = batchMenu?.id || 'batch-weekly';
    const generatedOrderCode = `#PO-${Math.floor(10000 + Math.random() * 90000)}`;

    try {
      let createdOrder: BatchPoOrder | null = null;

      // 1. Try RPC checkout_batch_po_cart first
      const rpcRes = await supabase.rpc('checkout_batch_po_cart', {
        p_batch_id: targetBatchId,
        p_period_label: safePeriodLabel,
        p_menu_summary: summaryText,
        p_subtitle_label: `Drop-off ${dropoffTarget}`,
        p_total_boxes: totalBoxes,
        p_subtotal: subtotal,
        p_discount_amount: promoDiscount,
        p_total_paid: totalFinal,
        p_promo_code: appliedPromo,
        p_dropoff_location: dropoffTarget,
        p_items: cart,
      });

      if (!rpcRes.error) {
        const orderCode = rpcRes.data?.order_code || generatedOrderCode;
        createdOrder = {
          id: rpcRes.data?.id || 'ord-' + Date.now(),
          user_id: profile.id,
          batch_id: targetBatchId,
          order_code: orderCode,
          period_label: safePeriodLabel,
          menu_summary: summaryText,
          subtitle_label: `Drop-off ${dropoffTarget}`,
          total_boxes: totalBoxes,
          subtotal,
          discount_amount: promoDiscount,
          total_paid: totalFinal,
          promo_code: appliedPromo,
          dropoff_location: dropoffTarget,
          dropoff_status: 'Terkonfirmasi',
          items: cart,
          created_at: new Date().toISOString(),
        };
      } else {
        // 2. Fallback: insert directly into batch_po_orders
        const insertPayload = {
          user_id: profile.id,
          batch_id: targetBatchId,
          order_code: generatedOrderCode,
          period_label: safePeriodLabel,
          menu_summary: summaryText,
          subtitle_label: `Drop-off ${dropoffTarget}`,
          total_boxes: totalBoxes,
          subtotal,
          discount_amount: promoDiscount,
          total_paid: totalFinal,
          promo_code: appliedPromo,
          dropoff_location: dropoffTarget,
          dropoff_status: 'Terkonfirmasi',
          items: cart,
        };

        const { data: insertedRow, error: insertErr } = await supabase
          .from('batch_po_orders')
          .insert([insertPayload])
          .select('*')
          .maybeSingle();

        if (insertErr) throw insertErr;
        createdOrder = (insertedRow as BatchPoOrder) || {
          ...insertPayload,
          id: 'ord-' + Date.now(),
          created_at: new Date().toISOString(),
        };
      }

      // 3. Automatically save user's drop-off location into public.profiles (was NULL before ordering)
      if (profile.id) {
        try {
          await supabase
            .from('profiles')
            .update({ faculty_lobby: dropoffTarget })
            .eq('id', profile.id);
        } catch {
          // non-blocking
        }
      }

      onBatchQuotaUpdated(Math.min(totalQuota, bookedQuota + totalBoxes));
      setCart([]);
      setAppliedPromo(null);
      setPromoInput('');
      onClearCarriedPromo?.();

      if (createdOrder) {
        setOrders((prev) => [createdOrder!, ...prev]);
        onOrderCreated?.(createdOrder, dropoffTarget);
      }

      await loadBatchData();
      onShowToast(
        `Pesanan berhasil dikunci (${createdOrder?.order_code || generatedOrderCode})! Drop-off diset ke ${dropoffTarget}.`,
        'success'
      );
    } catch (err: any) {
      onShowToast(err?.message || 'Gagal mengunci slot Batch PO.', 'error');
    } finally {
      setIsCheckingOut(false);
    }
  };

  const handleReorder = (order: BatchPoOrder) => {
    const parsedItems = parseOrderItems(order.items);
    if (parsedItems.length === 0) {
      onShowToast('Detail item pesanan tidak tersedia untuk re-order.', 'info');
      return;
    }
    const cloned = parsedItems.map((it, idx) => ({
      ...it,
      id: 're-' + Date.now() + '-' + idx,
    }));
    setCart(cloned);
    if (order.dropoff_location) {
      setSelectedDropoff(order.dropoff_location);
    }
    if (order.promo_code && promoRulesMap[order.promo_code.toUpperCase()]) {
      setPromoInput(order.promo_code);
      setAppliedPromo(order.promo_code);
    }
    document.getElementById('batch-cart-widget')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    onShowToast(`Pesanan ${order.order_code} dimasukkan kembali ke Keranjang Batch!`, 'success');
  };

  const filteredItems =
    selectedDay === 'all'
      ? items
      : items.filter((it) => String(it.day_key || '').toLowerCase() === selectedDay);

  const timelineStep = Number(batchMenu?.timeline_step || 2);
  const timelineSteps = [
    { num: 1, title: '1. Akses VIP Terbuka', desc: 'Prioritas 24 jam khusus member VIP' },
    { num: 2, title: '2. Kunci Menu & Lokasi Antar', desc: 'Pilih menu harian & lobi drop-off' },
    { num: 3, title: '3. Dapur Masak Fresh', desc: 'Pagi 09.30 WIB (Kukus Harian Higienis)' },
    { num: 4, title: '4. Drop-off Lobi Kampus', desc: '11.45 - 12.00 WIB sesuai lokasi pesanan' },
  ];

  return (
    <div id="tab-batch-po" className="flex flex-col w-full gap-6 font-sans text-on-surface">
      {/* TOP BANNER & ACTION HEADER */}
      <section className="w-full bg-surface-container-lowest rounded-xl p-5 md:p-6 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-secondary-fixed/30 blur-2xl pointer-events-none" />
        <div className="flex flex-col gap-4 relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary-container text-on-primary text-[11px] font-bold shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[14px]">stars</span>
              FITUR EKSKLUSIF VIP #04
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[14px]">event_available</span>
              {safeBatchCode} ({safePeriodLabel})
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-high text-error text-[11px] font-bold shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[14px]">alarm</span>
              {countdownText}
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="flex flex-col max-w-3xl gap-1">
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
                  Batch PO Khusus Minggu Ini
                </h1>
                <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-bold">
                  Prioritas Mahasiswa VIP
                </span>
              </div>
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                Akses pemesanan lebih awal khusus member VIP. Pilih menu protein kukus favoritmu dan tentukan lokasi lobi kampus saat checkout.
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-shrink-0">
              <button
                type="button"
                onClick={() => document.getElementById('mealsList')?.scrollIntoView({ behavior: 'smooth' })}
                className="px-4 py-2.5 rounded-lg bg-primary-container text-on-primary text-xs font-bold shadow-[3px_3px_0_0_#18181b] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">lock_clock</span>
                Pilih Menu Sekarang
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* TOP METRIC KPI CARDS */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Sisa Kuota VIP ({safeBatchCode})
              </span>
              <div className="font-display text-2xl sm:text-3xl text-primary font-bold mt-1">
                {remainingQuota}{' '}
                <span className="text-on-surface-variant text-base font-normal">/ {totalQuota} Porsi</span>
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
              />
            </div>
            <div className="flex justify-between items-center text-[11px] text-on-surface-variant font-semibold">
              <span className="text-secondary font-bold">{bookedPct}% Terpesan</span>
              <span>Area Kampus Surabaya</span>
            </div>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Harga Khusus VIP Member
              </span>
              <div className="font-display text-2xl sm:text-3xl text-on-surface font-bold mt-1">
                Mulai Rp 24.000 <span className="text-xs text-on-surface-variant font-normal">/ boks</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-secondary-container flex items-center justify-center text-on-secondary-container shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[22px]">loyalty</span>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-surface-container-low px-3 py-1.5 rounded-lg text-on-surface text-[11px]">
            <span className="text-primary font-bold">Diskon Member VIP + Gratis Ongkir Lobi</span>
            <span className="ml-auto px-1.5 py-0.5 rounded bg-primary-fixed text-on-primary-fixed font-bold">
              20% OFF
            </span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-start justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider">
                Jadwal Pengantaran
              </span>
              <div className="font-display text-xl font-bold text-on-surface mt-1">
                {safeDropoffDateLabel}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-on-surface shadow-[2px_2px_0_0_#18181b]">
              <span className="material-symbols-outlined text-[22px]">schedule</span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-on-surface-variant bg-surface-container-low px-3 py-1.5 rounded-lg">
            <span className="material-symbols-outlined text-[18px] text-primary">pin_drop</span>
            <span className="text-[11px] font-bold text-on-surface truncate">
              {profile.faculty_lobby || 'Pilih titik lobi pada Keranjang Batch'}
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
                    {safeBundleBonus}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold leading-tight mt-0.5">
                  {safeBundleTitle}
                </h2>
                <p className="text-xs text-on-primary-container mt-0.5">
                  Hemat Rp {safeRp(safeBundleSavings)} untuk pengantaran makan siang 5 hari penuh di lobi kampus.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAddBundle}
              className="w-full sm:w-auto px-4 py-3 rounded-lg bg-surface-container-lowest text-primary text-xs font-bold shadow-[3px_3px_0_0_#18181b] hover:bg-surface-container-low transition-all whitespace-nowrap flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">add_shopping_cart</span>
              Ambil Bundle (Rp {Math.round(safeBundlePrice / 1000)}K)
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
              const vipPriceNum = Number(item.vip_price ?? 28000);
              const normalPriceNum = Number(item.normal_price ?? vipPriceNum);

              return (
                <div
                  key={item.id}
                  className="bg-surface-container-lowest rounded-xl p-4 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col md:flex-row gap-4 items-center"
                >
                  <div className="w-full md:w-48 h-44 rounded-xl overflow-hidden relative flex-shrink-0 shadow-[2px_2px_0_0_#18181b] bg-stone-200">
                    <img
                      src={
                        item.image_url ||
                        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
                      }
                      alt={item.title || 'Menu Kukus'}
                      className="w-full h-full object-cover"
                    />
                    {item.badge_top && (
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold shadow-[1px_1px_0_0_#18181b]">
                        {item.badge_top}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col justify-between flex-1 w-full gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-on-surface">
                          {item.title || 'Menu Kukus Sehat'}
                        </h3>
                        {item.badge_diet && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary-fixed text-on-primary-fixed whitespace-nowrap">
                            {item.badge_diet}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-on-surface-variant">{item.description || ''}</p>
                    </div>

                    <div className="grid grid-cols-4 gap-2 bg-surface-container-low p-2 rounded-lg text-center">
                      <div>
                        <div className="text-[10px] text-on-surface-variant font-bold">Kalori</div>
                        <div className="text-xs font-bold text-on-surface">{item.calories ?? 0} kkal</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-primary font-bold">Protein</div>
                        <div className="text-xs font-bold text-primary">{item.protein_g ?? 0}g</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-on-surface-variant font-bold">Lemak</div>
                        <div className="text-xs font-bold text-on-surface">{item.fat_g ?? 0}g</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-on-surface-variant font-bold">Karbo</div>
                        <div className="text-xs font-bold text-on-surface">{item.carbs_g ?? 0}g</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-lg font-bold text-primary">
                          Rp {safeRp(vipPriceNum)}
                        </span>
                        {normalPriceNum > vipPriceNum && (
                          <span className="text-xs line-through text-outline">
                            Rp {safeRp(normalPriceNum)}
                          </span>
                        )}
                        {item.discount_badge && (
                          <span className="text-[10px] font-bold text-on-secondary-container bg-secondary-container px-1.5 py-0.5 rounded">
                            {item.discount_badge}
                          </span>
                        )}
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
          {/* WIDGET 1: CART SUMMARY */}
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
                        {c.qty}x @ Rp {safeRp(c.price)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold whitespace-nowrap">
                        Rp {safeRp(Number(c.price || 0) * Number(c.qty || 0))}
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

            {/* Drop-off Location Selector (sets profiles.faculty_lobby upon ordering) */}
            <div className="pt-2 border-t border-surface-container-highest space-y-1.5">
              <label className="block text-[11px] font-bold text-on-surface">
                Lokasi Drop-off Lobi Kampus:
              </label>
              <select
                value={selectedDropoff}
                onChange={(e) => setSelectedDropoff(e.target.value)}
                className="w-full rounded-lg border border-[#18181b]/30 bg-surface-container-low px-2.5 py-2 text-xs font-semibold text-on-surface focus:outline-none focus:border-primary"
              >
                {DROPOFF_LOBBY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Promo Code Input */}
            <div className="pt-2 border-t border-surface-container-highest space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Kode voucher dari Admin"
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
                      onClearCarriedPromo?.();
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
                <span className="font-bold text-on-surface">Rp {safeRp(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center text-primary">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">sell</span>
                  Diskon Kupon VIP
                </span>
                <span className="font-bold">-Rp {safeRp(promoDiscount)}</span>
              </div>
              <div className="flex justify-between items-center text-on-surface-variant">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">local_shipping</span>
                  Ongkir Drop-off Lobi
                </span>
                <span className="text-[10px] text-on-secondary-container bg-secondary-container px-1.5 py-0.5 rounded font-bold">
                  GRATIS VIP
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 mt-1 border-t border-surface-container-highest">
                <span className="font-display text-base font-bold text-on-surface">Total Akhir</span>
                <span className="font-display text-xl font-bold text-primary">
                  Rp {safeRp(totalFinal)}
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
                : `Konfirmasi & Kunci Slot`}
            </button>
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
                      <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-secondary ring-4 ring-secondary-container" />
                    ) : (
                      <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full bg-surface-container-highest" />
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
                          AKTIF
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
        </div>
      </div>

      {/* BOTTOM SECTION: USER'S REAL BATCH ORDERS */}
      <section className="w-full bg-surface-container-lowest rounded-xl p-5 md:p-6 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] flex flex-col gap-4 mt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xl text-on-surface font-bold">
              Pesanan Batch PO Saya
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Daftar pesanan aktif dan riwayat pemesanan Batch PO akun Anda.
            </p>
          </div>
          <span className="text-[11px] font-bold text-on-surface-variant">
            Total {orders.length} Pesanan
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="p-6 rounded-xl bg-surface-container-low text-center text-xs text-on-surface-variant">
            Belum ada pesanan Batch PO. Pilih menu di atas lalu klik <strong>Konfirmasi &amp; Kunci Slot</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant text-[11px] font-bold uppercase">
                  <th className="py-3 px-4 rounded-l-lg">ORDER ID</th>
                  <th className="py-3 px-4">PERIODE</th>
                  <th className="py-3 px-4">MENU TERPILIH</th>
                  <th className="py-3 px-4 text-center">TOTAL BOKS</th>
                  <th className="py-3 px-4">STATUS DROP-OFF</th>
                  <th className="py-3 px-4 rounded-r-lg text-right">AKSI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-high text-xs sm:text-sm">
                {orders.map((ord) => {
                  const statusStr = String(ord.dropoff_status || 'Terkonfirmasi');
                  const statusLower = statusStr.toLowerCase();
                  const isDelivered = statusLower.includes('terkirim');
                  const isWaiting = statusLower.includes('menunggu') || statusLower.includes('terkonfirmasi');
                  return (
                    <tr key={ord.id} className="hover:bg-surface-container-low/50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-on-surface font-mono whitespace-nowrap">
                        {ord.order_code || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">
                        {ord.period_label || '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-on-surface block">{ord.menu_summary || '-'}</span>
                        <span className="text-[11px] text-outline">
                          {ord.dropoff_location || ord.subtitle_label || '-'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-on-surface whitespace-nowrap">
                        {Number(ord.total_boxes ?? 1)} Boks
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isDelivered ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-ping" />
                            {statusStr}
                          </span>
                        ) : isWaiting ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                            <span className="material-symbols-outlined text-[14px]">schedule</span>
                            {statusStr}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface text-[11px] font-bold">
                            <span className="material-symbols-outlined text-[14px] text-primary">done_all</span>
                            {statusStr}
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
        )}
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
                <span className="font-bold">{invoiceOrder.period_label || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Lokasi Drop-off:</span>
                <span className="font-bold">{invoiceOrder.dropoff_location || 'Lobi Kampus'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Status:</span>
                <span className="font-bold text-primary">{invoiceOrder.dropoff_status || 'Terkonfirmasi'}</span>
              </div>
            </div>

            <div className="bg-surface-container-low rounded-xl p-3 space-y-2 text-xs">
              <p className="font-bold text-on-surface">Daftar Menu:</p>
              {parseOrderItems(invoiceOrder.items).map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {it.qty}x {it.name}
                  </span>
                  <span className="font-bold">
                    Rp {safeRp(Number(it.price || 0) * Number(it.qty || 0))}
                  </span>
                </div>
              ))}
              {Number(invoiceOrder.discount_amount || 0) > 0 && (
                <div className="flex justify-between text-primary font-bold pt-1 border-t border-stone-200">
                  <span>Diskon ({invoiceOrder.promo_code || 'VIP'}):</span>
                  <span>-Rp {safeRp(invoiceOrder.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-sm pt-1 border-t border-stone-300">
                <span>Total Bayar:</span>
                <span className="text-primary">Rp {safeRp(invoiceOrder.total_paid)}</span>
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
