import React, { useState } from 'react';
import {
  Edit3,
  Loader2,
  Package,
  Plus,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { BatchPoItem, BatchPoMenu, BatchPoOrder } from '../../types/vip';

interface AdminBatchPoTabProps {
  batches: BatchPoMenu[];
  items: BatchPoItem[];
  orders: BatchPoOrder[];
  onRefresh: () => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const ORDER_STATUSES = [
  'Terkonfirmasi',
  'Dimasak',
  'Terkirim',
  'Selesai Dinikmati',
  'Dibatalkan',
];

export const AdminBatchPoTab: React.FC<AdminBatchPoTabProps> = ({
  batches,
  items,
  orders,
  onRefresh,
  onShowToast,
}) => {
  // New Batch Modal
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchCode, setBatchCode] = useState('Batch #44');
  const [batchLabel, setBatchLabel] = useState('Batch Minggu Ke-4');
  const [periodLabel, setPeriodLabel] = useState('Periode: 02 - 06 Des');
  const [totalQuota, setTotalQuota] = useState(60);
  const [closesAt, setClosesAt] = useState('2024-12-01T21:00:00+07:00');
  const [bundlePrice, setBundlePrice] = useState(130000);
  const [dropoffDateLabel, setDropoffDateLabel] = useState('Senin, 02 Des');

  // Item CRUD Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BatchPoItem | null>(null);
  const [itemDayKey, setItemDayKey] = useState('senin');
  const [itemDayLabel, setItemDayLabel] = useState('Senin (02 Des)');
  const [itemTitle, setItemTitle] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemImage, setItemImage] = useState(
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'
  );
  const [itemCalories, setItemCalories] = useState(385);
  const [itemProtein, setItemProtein] = useState(40);
  const [itemFat, setItemFat] = useState(5);
  const [itemCarbs, setItemCarbs] = useState(35);
  const [itemNormalPrice, setItemNormalPrice] = useState(35000);
  const [itemVipPrice, setItemVipPrice] = useState(28000);

  // Delete Order Modal
  const [deleteOrderTarget, setDeleteOrderTarget] = useState<BatchPoOrder | null>(null);
  const [restoreQuota, setRestoreQuota] = useState(true);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);

  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await supabase.from('batch_po_menus').insert([
        {
          batch_code: batchCode,
          batch_label: batchLabel,
          period_label: periodLabel,
          total_quota: Number(totalQuota) || 60,
          booked_quota: 0,
          closes_at: closesAt,
          bundle_price: Number(bundlePrice) || 130000,
          dropoff_date_label: dropoffDateLabel,
          title: 'Clean Protein Boost Weekly Batch',
          description: 'Menu kukus sehat mingguan khusus member VIP CampusFit.',
          is_active: true,
          timeline_step: 2,
        },
      ]);
      setBatchModalOpen(false);
      onShowToast(`Batch baru "${batchCode}" berhasil dibuka!`, 'success');
      await onRefresh();
    } catch {
      onShowToast('Gagal membuka batch PO baru.', 'error');
    }
  };

  const handleToggleBatchActive = async (batch: BatchPoMenu) => {
    await supabase
      .from('batch_po_menus')
      .update({ is_active: !batch.is_active })
      .eq('id', batch.id);
    onShowToast(
      `${batch.batch_code || batch.batch_label} ${!batch.is_active ? 'dibuka' : 'ditutup'}.`,
      'success'
    );
    await onRefresh();
  };

  const handleUpdateBatchTimeline = async (batch: BatchPoMenu, step: number) => {
    await supabase.from('batch_po_menus').update({ timeline_step: step }).eq('id', batch.id);
    onShowToast(`Timeline ${batch.batch_code || batch.batch_label} diubah ke Tahap ${step}.`, 'info');
    await onRefresh();
  };

  const openItemModal = (item?: BatchPoItem) => {
    if (item) {
      setEditingItem(item);
      setItemDayKey(item.day_key);
      setItemDayLabel(item.day_label);
      setItemTitle(item.title);
      setItemDesc(item.description);
      setItemImage(item.image_url);
      setItemCalories(item.calories);
      setItemProtein(item.protein_g);
      setItemFat(item.fat_g);
      setItemCarbs(item.carbs_g);
      setItemNormalPrice(item.normal_price);
      setItemVipPrice(item.vip_price);
    } else {
      setEditingItem(null);
      setItemDayKey('senin');
      setItemDayLabel('Senin (02 Des)');
      setItemTitle('');
      setItemDesc('');
      setItemCalories(385);
      setItemProtein(40);
      setItemFat(5);
      setItemCarbs(35);
      setItemNormalPrice(35000);
      setItemVipPrice(28000);
    }
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemTitle.trim()) return;
    const payload = {
      batch_id: batches[0]?.id || 'batch-43',
      day_key: itemDayKey,
      day_label: itemDayLabel,
      badge_top: `${itemDayKey.toUpperCase()} • VIP Menu`,
      badge_diet: '0% Minyak Goreng',
      title: itemTitle.trim(),
      description: itemDesc.trim() || 'Menu kukus sehat tinggi protein.',
      image_url: itemImage.trim(),
      calories: Number(itemCalories) || 350,
      protein_g: Number(itemProtein) || 35,
      fat_g: Number(itemFat) || 5,
      carbs_g: Number(itemCarbs) || 30,
      normal_price: Number(itemNormalPrice) || 35000,
      vip_price: Number(itemVipPrice) || 28000,
      discount_badge: 'VIP -20%',
      sort_order: items.length + 1,
    };

    if (editingItem) {
      await supabase.from('batch_po_items').update(payload).eq('id', editingItem.id);
      onShowToast(`Menu "${payload.title}" diperbarui.`, 'success');
    } else {
      await supabase.from('batch_po_items').insert([payload]);
      onShowToast(`Menu "${payload.title}" ditambahkan.`, 'success');
    }
    setItemModalOpen(false);
    await onRefresh();
  };

  const handleDeleteItem = async (item: BatchPoItem) => {
    if (!window.confirm(`Hapus menu "${item.title}"?`)) return;
    await supabase.from('batch_po_items').delete().eq('id', item.id);
    onShowToast(`Menu "${item.title}" dihapus.`, 'info');
    await onRefresh();
  };

  const handleChangeOrderStatus = async (order: BatchPoOrder, nextStatus: string) => {
    await supabase
      .from('batch_po_orders')
      .update({ dropoff_status: nextStatus })
      .eq('id', order.id);
    onShowToast(`Status pesanan ${order.order_code} -> ${nextStatus}`, 'success');
    await onRefresh();
  };

  const handleConfirmDeleteOrder = async () => {
    if (!deleteOrderTarget) return;
    setIsDeletingOrder(true);
    try {
      const { error } = await supabase.rpc('admin_delete_order', {
        p_order_id: deleteOrderTarget.id,
        p_restore_quota: restoreQuota,
      });
      if (error) throw error;
      onShowToast(
        `Pesanan ${deleteOrderTarget.order_code} dihapus${
          restoreQuota ? ' & kuota dikembalikan' : ''
        }.`,
        'success'
      );
      setDeleteOrderTarget(null);
      await onRefresh();
    } catch (err: any) {
      onShowToast(err?.message || 'Gagal menghapus pesanan.', 'error');
    } finally {
      setIsDeletingOrder(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Section 1: Kontrol Batch PO */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00652c]">
              MODUL 3 • KONTROL BATCH PO MINGGUAN
            </p>
            <h2 className="font-display text-xl font-bold text-[#1b1b1e]">
              Buka / Tutup Batch PO &amp; Timeline Produksi
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setBatchModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#00652c] text-white text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] hover:bg-[#15803d] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            + Buka Batch PO Baru
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {batches.map((b) => (
            <div
              key={b.id}
              className="p-4 rounded-xl bg-[#f6f2f7] border-2 border-[#1b1b1e] space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="px-2 py-0.5 rounded bg-[#6cf8bb] text-[#004d20] text-[11px] font-bold border border-[#1b1b1e]">
                    {b.batch_code || b.batch_label}
                  </span>
                  <h3 className="font-display font-bold text-base text-[#1b1b1e] mt-1">
                    {b.period_label}
                  </h3>
                  <p className="text-xs text-slate-600">
                    Kuota: <strong>{b.booked_quota || 0} / {b.total_quota || 60}</strong> Porsi •
                    Bundle: <strong>Rp {(b.bundle_price || 130000).toLocaleString('id-ID')}</strong>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleToggleBatchActive(b)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] cursor-pointer ${
                    b.is_active !== false
                      ? 'bg-[#15803d] text-white'
                      : 'bg-[#ffdad6] text-[#93000a]'
                  }`}
                >
                  {b.is_active !== false ? 'BUKA' : 'TUTUP'}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
                <span className="font-bold text-slate-600">Tahap Timeline:</span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => handleUpdateBatchTimeline(b, st)}
                      className={`w-7 h-7 rounded-lg font-bold border border-[#1b1b1e] cursor-pointer ${
                        (b.timeline_step || 2) === st
                          ? 'bg-[#00652c] text-white'
                          : 'bg-white text-[#1b1b1e]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 2: Manajemen Menu Harian Batch */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Utensils className="w-5 h-5 text-[#00652c]" />
            <h2 className="font-display text-lg font-bold text-[#1b1b1e]">
              Manajemen Menu Harian Batch (Senin–Jumat)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openItemModal()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#6cf8bb] text-[#004d20] text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah Menu
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-[#fbf8fc] border-2 border-[#1b1b1e] flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={item.image_url}
                  alt={item.title}
                  className="w-14 h-14 rounded-lg object-cover border border-[#1b1b1e] shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-[#00652c]">
                    {item.day_label}
                  </span>
                  <h4 className="font-display font-bold text-sm text-[#1b1b1e] truncate">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    {item.calories} kkal • {item.protein_g}g Pro •{' '}
                    <strong className="text-[#00652c]">
                      Rp {item.vip_price.toLocaleString('id-ID')}
                    </strong>
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => openItemModal(item)}
                  className="px-2.5 py-1 rounded bg-white border border-[#1b1b1e] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteItem(item)}
                  className="px-2.5 py-1 rounded bg-[#ffdad6] text-[#93000a] border border-[#ba1a1a] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Hapus
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Section 3: Manajemen & Hapus Riwayat Pesanan */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-[#00652c]" />
          <h2 className="font-display text-lg font-bold text-[#1b1b1e]">
            Manajemen &amp; Hapus Riwayat Pesanan Batch ({orders.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b-2 border-[#1b1b1e] text-slate-500 uppercase">
                <th className="py-2.5 px-3">Order Code</th>
                <th className="py-2.5 px-3">Menu Terpilih</th>
                <th className="py-2.5 px-3">Boks</th>
                <th className="py-2.5 px-3">Total Bayar</th>
                <th className="py-2.5 px-3">Drop-off</th>
                <th className="py-2.5 px-3">Status Pesanan</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord.id} className="border-b border-slate-200 hover:bg-[#fbf8fc]">
                  <td className="py-3 px-3 font-mono font-bold text-[#00652c]">{ord.order_code}</td>
                  <td className="py-3 px-3">
                    <p className="font-bold text-[#1b1b1e]">{ord.menu_summary}</p>
                    <p className="text-[11px] text-slate-500">{ord.subtitle_label}</p>
                  </td>
                  <td className="py-3 px-3 font-bold">{ord.total_boxes}x</td>
                  <td className="py-3 px-3 font-bold">
                    Rp {(ord.total_paid || 0).toLocaleString('id-ID')}
                  </td>
                  <td className="py-3 px-3">{ord.dropoff_location || 'Lobi Kampus'}</td>
                  <td className="py-3 px-3">
                    <select
                      value={ord.dropoff_status}
                      onChange={(e) => handleChangeOrderStatus(ord, e.target.value)}
                      className="px-2 py-1 rounded-lg border border-[#1b1b1e] bg-white text-xs font-bold"
                    >
                      {!ORDER_STATUSES.includes(ord.dropoff_status) && (
                        <option value={ord.dropoff_status}>{ord.dropoff_status}</option>
                      )}
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteOrderTarget(ord);
                        setRestoreQuota(true);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ffdad6] text-[#93000a] font-bold border border-[#ba1a1a] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Buka Batch PO Baru */}
      {batchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateBatch}
            className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Buka Batch PO Baru</h3>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="p-1 rounded border border-[#1b1b1e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Kode Batch</label>
                <input
                  type="text"
                  required
                  value={batchCode}
                  onChange={(e) => setBatchCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Label Batch</label>
                <input
                  type="text"
                  required
                  value={batchLabel}
                  onChange={(e) => setBatchLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Periode Tanggal</label>
              <input
                type="text"
                required
                value={periodLabel}
                onChange={(e) => setPeriodLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Total Kuota (Porsi)</label>
                <input
                  type="number"
                  value={totalQuota}
                  onChange={(e) => setTotalQuota(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Harga Bundle 5 Hari</label>
                <input
                  type="number"
                  value={bundlePrice}
                  onChange={(e) => setBundlePrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Tutup Pemesanan (ISO)</label>
                <input
                  type="text"
                  value={closesAt}
                  onChange={(e) => setClosesAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Drop-off Terdekat</label>
                <input
                  type="text"
                  value={dropoffDateLabel}
                  onChange={(e) => setDropoffDateLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#00652c] text-white border-2 border-[#1b1b1e] text-xs font-bold"
              >
                Simpan &amp; Buka Batch
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: CRUD Menu Harian */}
      {itemModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveItem}
            className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">
                {editingItem ? 'Edit Menu Batch' : 'Tambah Menu Batch'}
              </h3>
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="p-1 rounded border border-[#1b1b1e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Hari</label>
                <select
                  value={itemDayKey}
                  onChange={(e) => setItemDayKey(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs bg-white"
                >
                  <option value="senin">Senin</option>
                  <option value="selasa">Selasa</option>
                  <option value="rabu">Rabu</option>
                  <option value="kamis">Kamis</option>
                  <option value="jumat">Jumat</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Label Tanggal</label>
                <input
                  type="text"
                  value={itemDayLabel}
                  onChange={(e) => setItemDayLabel(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Judul Menu</label>
              <input
                type="text"
                required
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Deskripsi Singkat</label>
              <textarea
                rows={2}
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="block text-[11px] font-bold mb-1">Kalori</label>
                <input
                  type="number"
                  value={itemCalories}
                  onChange={(e) => setItemCalories(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded border border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">Protein</label>
                <input
                  type="number"
                  value={itemProtein}
                  onChange={(e) => setItemProtein(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded border border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">Lemak</label>
                <input
                  type="number"
                  value={itemFat}
                  onChange={(e) => setItemFat(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded border border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold mb-1">Karbo</label>
                <input
                  type="number"
                  value={itemCarbs}
                  onChange={(e) => setItemCarbs(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded border border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Harga Normal</label>
                <input
                  type="number"
                  value={itemNormalPrice}
                  onChange={(e) => setItemNormalPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Harga VIP</label>
                <input
                  type="number"
                  value={itemVipPrice}
                  onChange={(e) => setItemVipPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#00652c] text-white border-2 border-[#1b1b1e] text-xs font-bold"
              >
                Simpan Menu
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Hapus Pesanan + Kembalikan Kuota */}
      {deleteOrderTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-4">
            <h3 className="font-display font-bold text-lg text-[#ba1a1a]">
              Hapus Pesanan {deleteOrderTarget.order_code}?
            </h3>
            <p className="text-xs text-slate-600">
              Menu: <strong>{deleteOrderTarget.menu_summary}</strong> ({deleteOrderTarget.total_boxes}{' '}
              boks)
            </p>
            <label className="flex items-center gap-2 p-3 rounded-lg bg-[#f6f2f7] border border-[#1b1b1e] text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={restoreQuota}
                onChange={(e) => setRestoreQuota(e.target.checked)}
                className="accent-[#00652c]"
              />
              Kembalikan kuota ({deleteOrderTarget.total_boxes} porsi) ke Batch PO
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteOrderTarget(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isDeletingOrder}
                onClick={handleConfirmDeleteOrder}
                className="px-4 py-2 rounded-lg bg-[#ba1a1a] text-white border-2 border-[#1b1b1e] text-xs font-bold inline-flex items-center gap-1"
              >
                {isDeletingOrder && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
