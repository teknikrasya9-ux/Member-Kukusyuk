import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  Loader2,
  Plus,
  QrCode,
  Receipt,
  Store,
  Tag,
  Trash2,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { supabase, VipSubscription } from '../../lib/supabaseClient';
import { AdminFinanceStats, SystemSettings, VipPromoCode } from '../../types/vip';

interface AdminMasterControlTabProps {
  stats: AdminFinanceStats;
  pendingPayments: VipSubscription[];
  queueError?: string | null;
  promoCodes: VipPromoCode[];
  systemSettings: SystemSettings;
  subTab: 'verifikasi' | 'promo' | 'preview';
  onRefresh: () => Promise<void>;
  onUpdateSettings: (updates: Partial<SystemSettings>) => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const VIP_SHORTCUTS = [
  { tab: 'ongkir', pageLabel: 'Page 1', title: 'Gratis Ongkir Surabaya' },
  { tab: 'ai', pageLabel: 'Page 2', title: 'Asisten AI & NutriBot' },
  { tab: 'promo', pageLabel: 'Page 3', title: 'Kode Promo Khusus VIP' },
  { tab: 'batch-po', pageLabel: 'Page 4', title: 'Cek Batch PO Mingguan' },
  { tab: 'ebook', pageLabel: 'Page 5', title: 'Cek PDF Hack Makanan Kos' },
  { tab: 'dropoff', pageLabel: 'Page 6', title: 'Jadwal Drop-off Fakultas' },
  { tab: 'brain-food', pageLabel: 'Page 7', title: 'Klaim Brain Food Bulanan' },
  { tab: 'tracker', pageLabel: 'Page 8', title: 'Meal & Calorie Tracker' },
];

export const AdminMasterControlTab: React.FC<AdminMasterControlTabProps> = ({
  stats,
  pendingPayments,
  queueError,
  promoCodes,
  systemSettings,
  subTab,
  onRefresh,
  onUpdateSettings,
  onShowToast,
}) => {
  const navigate = useNavigate();
  const [actionId, setActionId] = useState<string | null>(null);

  // Proof Modal
  const [proofPayment, setProofPayment] = useState<VipSubscription | null>(null);
  const [proofSignedUrl, setProofSignedUrl] = useState<string | null>(null);
  const [proofLoading, setProofLoading] = useState(false);

  // Reject Modal
  const [rejectPayment, setRejectPayment] = useState<VipSubscription | null>(null);
  const [rejectReason, setRejectReason] = useState('Nominal kurang / Bukti buram');

  // Add/Edit Promo Modal
  const [promoModalOpen, setPromoModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState<VipPromoCode | null>(null);
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [promoTitleInput, setPromoTitleInput] = useState('');
  const [promoCategoryInput, setPromoCategoryInput] = useState<
    'harian' | 'bulanan' | 'grup' | 'snack' | 'merchant' | 'membership'
  >('harian');
  const [promoTypeInput, setPromoTypeInput] = useState<'flat' | 'percent' | 'item'>('flat');
  const [promoAmountInput, setPromoAmountInput] = useState(10000);
  const [promoMinSpendInput, setPromoMinSpendInput] = useState(35000);
  const [promoMaxUsesInput, setPromoMaxUsesInput] = useState(500);

  const openProofModal = async (payment: VipSubscription) => {
    setProofPayment(payment);
    setProofSignedUrl(null);
    const proofPath = payment.proof_url || payment.payment_proof_url;
    if (!proofPath) return;
    setProofLoading(true);
    try {
      if (proofPath.startsWith('http') || proofPath.startsWith('data:')) {
        setProofSignedUrl(proofPath);
      } else {
        const { data, error } = await supabase.storage
          .from('payment-proofs')
          .createSignedUrl(proofPath, 300);
        if (error) {
          onShowToast(error.message || 'Gagal mengambil URL bukti QRIS.', 'error');
        }
        setProofSignedUrl(data?.signedUrl || null);
      }
    } catch {
      setProofSignedUrl(null);
    } finally {
      setProofLoading(false);
    }
  };

  const handleApprove = async (payment: VipSubscription) => {
    setActionId(payment.id);
    try {
      const { error } = await supabase.rpc('admin_verify_vip_payment', {
        p_payment_id: payment.id,
        p_decision: 'approved',
      });
      if (error) throw error;
      onShowToast(`Pembayaran ${payment.full_name} disetujui! Status: VIP Aktif.`, 'success');
      setProofPayment(null);
      await onRefresh();
    } catch (err: any) {
      onShowToast(err?.message || 'Gagal menyetujui pembayaran.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectPayment) return;
    setActionId(rejectPayment.id);
    try {
      const { error } = await supabase.rpc('admin_verify_vip_payment', {
        p_payment_id: rejectPayment.id,
        p_decision: 'rejected',
        p_reason: rejectReason.trim() || 'Bukti pembayaran tidak valid.',
      });
      if (error) throw error;
      onShowToast(`Pembayaran ${rejectPayment.full_name} ditolak.`, 'info');
      setRejectPayment(null);
      await onRefresh();
    } catch (err: any) {
      onShowToast(err?.message || 'Gagal menolak pembayaran.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const handleTogglePromo = async (promo: VipPromoCode) => {
    try {
      await supabase
        .from('promo_codes')
        .update({ is_active: !promo.is_active })
        .eq('id', promo.id);
      onShowToast(
        `Kupon ${promo.code} ${!promo.is_active ? 'diaktifkan' : 'dinonaktifkan'}.`,
        'success'
      );
      await onRefresh();
    } catch {
      onShowToast('Gagal mengubah status kupon.', 'error');
    }
  };

  const openAddPromoModal = (promo?: VipPromoCode) => {
    if (promo) {
      setEditingPromo(promo);
      setPromoCodeInput(promo.code);
      setPromoTitleInput(promo.title);
      setPromoCategoryInput(promo.category || 'harian');
      setPromoTypeInput(promo.discount_type || 'flat');
      setPromoAmountInput(promo.discount_amount);
      setPromoMinSpendInput(promo.min_spend || 0);
      setPromoMaxUsesInput(promo.max_uses_per_user || 500);
    } else {
      setEditingPromo(null);
      setPromoCodeInput('');
      setPromoTitleInput('');
      setPromoCategoryInput('harian');
      setPromoTypeInput('flat');
      setPromoAmountInput(10000);
      setPromoMinSpendInput(35000);
      setPromoMaxUsesInput(500);
    }
    setPromoModalOpen(true);
  };

  const handleSavePromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCodeInput.trim()) return;
    const payload = {
      code: promoCodeInput.trim().toUpperCase(),
      title: promoTitleInput.trim() || `Diskon ${promoCodeInput.trim().toUpperCase()}`,
      category: promoCategoryInput,
      discount_type: promoTypeInput,
      discount_amount: Number(promoAmountInput) || 0,
      min_spend: Number(promoMinSpendInput) || 0,
      max_uses_per_user: Number(promoMaxUsesInput) || 500,
      description: 'Kupon promo resmi CampusFit VIP Surabaya.',
      badge_label: 'PROMO VIP',
      valid_until: '2025-12-31',
      is_vip_only: true,
      is_active: true,
    };

    try {
      if (editingPromo) {
        await supabase.from('promo_codes').update(payload).eq('id', editingPromo.id);
        onShowToast(`Kupon ${payload.code} diperbarui.`, 'success');
      } else {
        await supabase.from('promo_codes').insert([payload]);
        onShowToast(`Kupon ${payload.code} berhasil ditambahkan.`, 'success');
      }
      setPromoModalOpen(false);
      await onRefresh();
    } catch {
      onShowToast('Gagal menyimpan kupon promo.', 'error');
    }
  };

  const handleDeletePromo = async (promo: VipPromoCode) => {
    if (!window.confirm(`Hapus kupon ${promo.code}?`)) return;
    await supabase.from('promo_codes').delete().eq('id', promo.id);
    onShowToast(`Kupon ${promo.code} dihapus.`, 'info');
    await onRefresh();
  };

  const handleToggleFeatureFlag = async (tabKey: string) => {
    const currentFlags = systemSettings.feature_flags || {};
    const nextEnabled = currentFlags[tabKey] === false;
    await onUpdateSettings({
      feature_flags: { ...currentFlags, [tabKey]: nextEnabled },
    });
  };

  return (
    <div className="space-y-6">
      {/* BANNER STATUS ADMIN */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3f493f]">
            <span>CampusFit Admin Console</span>
            <span>&gt;</span>
            <span className="text-[#00652c]">Approval &amp; VIP Management</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-[#1b1b1e]">
              Verifikasi Pembayaran &amp; Master VIP Controller
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6cf8bb] text-[#004d20] text-xs font-bold border border-[#1b1b1e]">
              <span className="w-2 h-2 rounded-full bg-[#15803d] animate-ping" />
              Server Real-time Sync: QRIS Gateway UNAIR &amp; ITS Aktif
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Quick Switch Global Orders Open */}
          <button
            type="button"
            onClick={() => onUpdateSettings({ orders_open: !systemSettings.orders_open })}
            className={`px-3.5 py-2.5 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] cursor-pointer transition-all ${
              systemSettings.orders_open
                ? 'bg-emerald-50 text-[#00652c]'
                : 'bg-[#ffdad6] text-[#93000a]'
            }`}
          >
            {systemSettings.orders_open ? '● Order Global: BUKA' : '● Order Global: TUTUP'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#6cf8bb] text-[#004d20] text-xs font-bold border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] hover:bg-[#4edea3] transition-all cursor-pointer"
          >
            <Store className="w-4 h-4" />
            Buka Portal Web User →
          </button>
        </div>
      </div>

      {/* ROW 1: 3 SUMMARY KPI CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Antrean Menunggu ACC
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span
                  className={`font-display text-4xl font-bold leading-none ${
                    stats.pending_count > 0 ? 'text-[#ba1a1a]' : 'text-[#00652c]'
                  }`}
                >
                  {stats.pending_count}
                </span>
                <span className="text-xs text-slate-500">Transaksi Mahasiswa</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-lg bg-[#ffdad6] text-[#93000a] flex items-center justify-center border-2 border-[#1b1b1e]">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="pt-3 mt-3 border-t border-slate-200 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-600">SLA Proses: &le; 1x24 Jam</span>
            <span
              className={`px-2 py-0.5 rounded-full font-bold ${
                stats.pending_count > 0
                  ? 'bg-[#ffdad6] text-[#93000a]'
                  : 'bg-[#6cf8bb] text-[#004d20]'
              }`}
            >
              {stats.pending_count > 0 ? 'Perlu Tindakan' : 'Semua Selesai'}
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Member VIP Aktif
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-display text-4xl font-bold text-[#00652c] leading-none">
                  {stats.active_vip_count.toLocaleString('id-ID')}
                </span>
                <span className="text-xs text-slate-500">Akun Terverifikasi</span>
              </div>
            </div>
            <div className="w-11 h-11 rounded-lg bg-emerald-100 text-[#00652c] flex items-center justify-center border-2 border-[#1b1b1e]">
              <Crown className="w-5 h-5" />
            </div>
          </div>
          <div className="pt-3 mt-3 border-t border-slate-200 flex items-center justify-between text-[11px]">
            <span className="text-slate-600">Pertumbuhan Kampus</span>
            <span className="font-bold text-[#00652c]">+14% bln ini</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Dana Terverifikasi
              </span>
              <p className="font-display text-3xl font-bold text-[#1b1b1e] mt-1 leading-none">
                Rp {stats.total_vip_revenue.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="w-11 h-11 rounded-lg bg-[#6cf8bb] text-[#004d20] flex items-center justify-center border-2 border-[#1b1b1e]">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="pt-3 mt-3 border-t border-slate-200 flex items-center justify-between text-[11px]">
            <span className="text-slate-600">Settle Otomatis QRIS Statis</span>
            <span className="font-bold text-[#00652c]">100% Valid</span>
          </div>
        </div>
      </div>

      {/* ROW 2: ANTREAN VERIFIKASI PEMBAYARAN QRIS */}
      {(subTab === 'verifikasi' || subTab === 'promo') && (
        <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[4px_4px_0px_#1b1b1e] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b-2 border-slate-100">
            <div className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full bg-[#ba1a1a] animate-pulse border border-[#1b1b1e]" />
              <h2 className="font-display text-lg font-bold text-[#1b1b1e]">
                Antrean Verifikasi Pembayaran QRIS (Main Queue)
              </h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border border-[#1b1b1e] ${
                pendingPayments.length > 0
                  ? 'bg-[#ffdad6] text-[#93000a]'
                  : 'bg-[#6cf8bb] text-[#004d20]'
              }`}
            >
              {pendingPayments.length} Transaksi Menunggu ACC
            </span>
          </div>

          {queueError ? (
            <div className="p-6 rounded-xl bg-[#ffdad6] border-2 border-[#ba1a1a] text-[#93000a] space-y-1">
              <p className="font-bold text-sm flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                Gagal memuat antrean dari public.vip_payments
              </p>
              <p className="text-xs font-mono">{queueError}</p>
            </div>
          ) : pendingPayments.length === 0 ? (
            <div className="p-8 rounded-xl bg-[#fbf8fc] border-2 border-dashed border-slate-300 text-center space-y-1">
              <CheckCircle2 className="w-8 h-8 text-[#00652c] mx-auto" />
              <p className="font-bold text-sm text-[#1b1b1e]">Antrean Verifikasi Bersih!</p>
              <p className="text-xs text-slate-500">
                Belum ada bukti transfer QRIS baru yang menunggu persetujuan admin.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingPayments.map((payment) => {
                const initials = (payment.full_name || 'M')
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase();
                return (
                  <div
                    key={payment.id}
                    className="p-4 rounded-xl bg-[#f6f2f7] border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#15803d] text-white flex items-center justify-center font-bold text-lg shrink-0 border-2 border-[#1b1b1e]">
                        {initials}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                            {payment.full_name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-md bg-[#6cf8bb] text-[#004d20] text-[11px] font-bold border border-[#1b1b1e]">
                            {payment.occupation || payment.job_status || 'Mahasiswa'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-[#ffdad6] text-[#93000a] text-[11px] font-bold border border-[#1b1b1e]">
                            Menunggu Verifikasi
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span>
                            WhatsApp:{' '}
                            <strong className="text-[#1b1b1e]">
                              {payment.whatsapp || payment.phone_number || '-'}
                            </strong>
                          </span>
                          <span>
                            Kode Promo:{' '}
                            <code className="bg-white px-1.5 py-0.5 rounded font-bold border border-slate-300">
                              {payment.promo_code || '-'}
                            </code>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <QrCode className="w-3.5 h-3.5 text-[#00652c]" />
                            Nominal:{' '}
                            <strong className="text-[#00652c]">
                              Rp {(payment.final_amount ?? payment.amount ?? 50000).toLocaleString('id-ID')}
                            </strong>
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Timestamp: {new Date(payment.created_at).toLocaleString('id-ID')} • Ref:{' '}
                          {payment.id}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openProofModal(payment)}
                        className="px-3.5 py-2 rounded-lg bg-white text-[#1b1b1e] text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] hover:bg-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Receipt className="w-4 h-4" />
                        Lihat Bukti QRIS
                      </button>

                      <button
                        type="button"
                        disabled={actionId === payment.id}
                        onClick={() => handleApprove(payment)}
                        className="px-3.5 py-2 rounded-lg bg-[#15803d] text-white text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] hover:bg-[#00652c] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {actionId === payment.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        ACC / Setujui VIP
                      </button>

                      <button
                        type="button"
                        disabled={actionId === payment.id}
                        onClick={() => {
                          setRejectPayment(payment);
                          setRejectReason('Nominal kurang / Bukti buram');
                        }}
                        className="px-3.5 py-2 rounded-lg bg-white text-[#ba1a1a] text-xs font-bold border-2 border-[#ba1a1a] shadow-[2px_2px_0px_#ba1a1a] hover:bg-[#ffdad6] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <XCircle className="w-4 h-4" />
                        Tolak
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ROW 3: PROMO CODE CONTROL (5 cols) & VIP SHORTCUTS (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Promo Code Control */}
        <div className="lg:col-span-5 bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#00652c]" />
                <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                  Promo Code Control
                </h3>
              </div>
              <button
                type="button"
                onClick={() => openAddPromoModal()}
                className="px-2.5 py-1 rounded-lg bg-[#00652c] text-white text-xs font-bold border border-[#1b1b1e] hover:bg-[#15803d] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </button>
            </div>

            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {promoCodes.map((promo) => (
                <div
                  key={promo.id}
                  className="p-3.5 rounded-xl bg-[#f6f2f7] border-2 border-[#1b1b1e] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="px-2 py-0.5 rounded bg-[#6cf8bb] text-[#004d20] font-mono font-bold text-[11px] border border-[#1b1b1e]">
                        {promo.code}
                      </span>
                      <h4 className="font-display font-bold text-sm text-[#1b1b1e] mt-1">
                        {promo.title}
                      </h4>
                      <p className="text-[11px] text-slate-600">{promo.description}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={promo.is_active}
                      onClick={() => handleTogglePromo(promo)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-[#1b1b1e] transition-colors cursor-pointer ${
                        promo.is_active ? 'bg-[#15803d]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white border border-[#1b1b1e] transition-transform ${
                          promo.is_active ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                    <span
                      className={`font-bold ${
                        promo.is_active ? 'text-[#00652c]' : 'text-[#ba1a1a]'
                      }`}
                    >
                      ● {promo.is_active ? 'Aktif Digunakan' : 'Nonaktif'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openAddPromoModal(promo)}
                        className="text-slate-600 hover:text-[#1b1b1e] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePromo(promo)}
                        className="text-[#ba1a1a] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* VIP Content Shortcuts (Page 1-8) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200">
            <h3 className="font-display font-bold text-base text-[#1b1b1e]">
              VIP Content Shortcuts (Page 1–8) &amp; Feature Flags
            </h3>
            <span className="text-[11px] font-semibold text-slate-500">Direct Navigation</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VIP_SHORTCUTS.map((sc) => {
              const isEnabled = (systemSettings.feature_flags || {})[sc.tab] !== false;
              return (
                <div
                  key={sc.tab}
                  className="p-3.5 rounded-xl bg-[#f6f2f7] border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/dashboard?tab=${sc.tab}`)}
                    className="text-left flex-1 group cursor-pointer"
                  >
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      {sc.pageLabel}
                    </span>
                    <span className="text-xs font-bold text-[#1b1b1e] group-hover:text-[#00652c] inline-flex items-center gap-1">
                      {sc.title}
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isEnabled}
                    onClick={() => handleToggleFeatureFlag(sc.tab)}
                    title={isEnabled ? 'Nonaktifkan fitur' : 'Aktifkan fitur'}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border border-[#1b1b1e] transition-colors cursor-pointer ${
                      isEnabled ? 'bg-[#15803d]' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                        isEnabled ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* MODAL: Bukti Transfer QRIS */}
      {proofPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="font-display font-bold text-lg text-[#1b1b1e]">
                Bukti Struk Transfer QRIS
              </h3>
              <button
                type="button"
                onClick={() => setProofPayment(null)}
                className="p-1.5 rounded-lg bg-slate-100 border border-[#1b1b1e] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {proofLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs font-semibold">
                <Loader2 className="w-4 h-4 animate-spin text-[#00652c]" />
                Mengambil gambar dari Supabase Storage...
              </div>
            ) : proofSignedUrl ? (
              <img
                src={proofSignedUrl}
                alt="Bukti Transfer QRIS"
                className="w-full max-h-64 object-contain rounded-lg border-2 border-[#1b1b1e] bg-slate-50"
              />
            ) : (
              <div className="p-4 rounded-xl bg-[#f0edf1] border border-slate-300 font-mono text-xs space-y-2">
                <p className="font-bold text-center">QRIS STATIS KUKUSYUK CAMPUSFIT</p>
                <div className="flex justify-between">
                  <span>Pengirim:</span>
                  <strong>{proofPayment.full_name}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Kupon:</span>
                  <strong>{proofPayment.promo_code || '-'}</strong>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-300">
                  <span>Total Bayar:</span>
                  <strong className="text-[#00652c]">
                    Rp {(proofPayment.final_amount ?? proofPayment.amount ?? 50000).toLocaleString('id-ID')}
                  </strong>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProofPayment(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => handleApprove(proofPayment)}
                className="px-4 py-2 rounded-lg bg-[#15803d] text-white border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] text-xs font-bold cursor-pointer"
              >
                Langsung Setujui VIP →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Alasan Penolakan */}
      {rejectPayment && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleRejectSubmit}
            className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg text-[#ba1a1a]">
              Tolak Pembayaran ({rejectPayment.full_name})
            </h3>
            <div>
              <label className="block text-xs font-bold text-[#1b1b1e] mb-1">
                Alasan Penolakan (tampil ke user)
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="w-full p-3 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectPayment(null)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#ba1a1a] text-white border-2 border-[#1b1b1e] text-xs font-bold cursor-pointer"
              >
                Konfirmasi Tolak
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: Add / Edit Promo */}
      {promoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePromo}
            className="bg-white w-full max-w-md rounded-xl border-2 border-[#1b1b1e] shadow-2xl p-6 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">
                {editingPromo ? `Edit Kupon ${editingPromo.code}` : 'Tambah Kupon Promo Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setPromoModalOpen(false)}
                className="p-1 rounded border border-[#1b1b1e]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Kode Kupon</label>
                <input
                  type="text"
                  required
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="SEMESTERFIT15"
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Kategori</label>
                <select
                  value={promoCategoryInput}
                  onChange={(e) => setPromoCategoryInput(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs bg-white"
                >
                  <option value="harian">Harian</option>
                  <option value="bulanan">Bulanan</option>
                  <option value="grup">Grup / Kos</option>
                  <option value="snack">Snack</option>
                  <option value="merchant">Merchant</option>
                  <option value="membership">Membership</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Judul Kupon</label>
              <input
                type="text"
                required
                value={promoTitleInput}
                onChange={(e) => setPromoTitleInput(e.target.value)}
                placeholder="Diskon Rp 10.000 Batch PO"
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-bold mb-1">Tipe</label>
                <select
                  value={promoTypeInput}
                  onChange={(e) => setPromoTypeInput(e.target.value as any)}
                  className="w-full px-2 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs bg-white"
                >
                  <option value="flat">Flat Rp</option>
                  <option value="percent">Persen %</option>
                  <option value="item">Free Item</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Nominal</label>
                <input
                  type="number"
                  value={promoAmountInput}
                  onChange={(e) => setPromoAmountInput(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Min Belanja</label>
                <input
                  type="number"
                  value={promoMinSpendInput}
                  onChange={(e) => setPromoMinSpendInput(Number(e.target.value))}
                  className="w-full px-2 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Batas Pakai</label>
              <input
                type="number"
                value={promoMaxUsesInput}
                onChange={(e) => setPromoMaxUsesInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPromoModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-100 border border-[#1b1b1e] text-xs font-bold"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#00652c] text-white border-2 border-[#1b1b1e] text-xs font-bold"
              >
                Simpan Kupon
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
