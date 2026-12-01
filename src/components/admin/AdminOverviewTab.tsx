import React, { useMemo, useState } from 'react';
import {
  Crown,
  Download,
  Loader2,
  Package,
  Search,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { supabase, VipSubscription } from '../../lib/supabaseClient';
import { AdminFinanceStats } from '../../types/vip';

interface AdminOverviewTabProps {
  stats: AdminFinanceStats;
  payments: VipSubscription[];
  onRefresh: () => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const formatRupiah = (n: number) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`;

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  stats,
  payments,
  onRefresh,
  onShowToast,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [search, setSearch] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const normalizedStatus = p.status === 'waiting_confirmation' ? 'pending' : p.status;
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        p.full_name?.toLowerCase().includes(q) ||
        (p.email || p.active_email || '').toLowerCase().includes(q) ||
        (p.whatsapp || p.phone_number || '').toLowerCase().includes(q) ||
        (p.promo_code || '').toLowerCase().includes(q)
      );
    });
  }, [payments, statusFilter, search]);

  const maxChartRevenue = useMemo(() => {
    return Math.max(1000000, ...(stats.monthly_chart || []).map((m) => m.revenue));
  }, [stats.monthly_chart]);

  const handleDeletePayment = async (payment: VipSubscription) => {
    if (!window.confirm(`Hapus riwayat pembayaran milik ${payment.full_name}?`)) return;
    setDeletingId(payment.id);
    try {
      const { error } = await supabase.rpc('admin_delete_payment', {
        p_payment_id: payment.id,
      });
      if (error) throw error;
      onShowToast(`Riwayat pembayaran ${payment.full_name} berhasil dihapus.`, 'success');
      await onRefresh();
    } catch (err: any) {
      onShowToast(err?.message || 'Gagal menghapus riwayat pembayaran.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const header = ['ID', 'Nama', 'Email', 'WhatsApp', 'Promo', 'Nominal', 'Status', 'Tanggal'];
    const rows = filteredPayments.map((p) => [
      p.id,
      `"${(p.full_name || '').replace(/"/g, '""')}"`,
      p.email || p.active_email || '-',
      p.whatsapp || p.phone_number || '-',
      p.promo_code || '-',
      p.final_amount ?? p.amount ?? 50000,
      p.status,
      p.created_at,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan_keuangan_kukusyuk_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Laporan keuangan CSV berhasil diunduh!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#00652c]">
            MODUL 1 • REAL-TIME FINANCE &amp; MEMBERSHIP OVERVIEW
          </p>
          <h1 className="font-display text-2xl font-bold text-[#1b1b1e] mt-0.5">
            Dashboard Statistik Keuangan Membership &amp; Batch PO
          </h1>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#6cf8bb] text-[#004d20] font-bold text-xs border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] hover:bg-[#4edea3] transition-all cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4" />
          Export Laporan Keuangan (CSV)
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Dana Membership
              </span>
              <p className="font-display text-2xl font-bold text-[#00652c] mt-1">
                {formatRupiah(stats.total_vip_revenue)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#6cf8bb] text-[#004d20] border-2 border-[#1b1b1e] flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200">
            Akumulasi QRIS terverifikasi
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Pemasukan Bulan Ini
              </span>
              <p className="font-display text-2xl font-bold text-[#1b1b1e] mt-1">
                {formatRupiah(stats.month_vip_revenue)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-100 text-[#00652c] border-2 border-[#1b1b1e] flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] font-semibold text-[#00652c] pt-2 border-t border-slate-200">
            Paket 50K: {stats.promo_50k_count} trx • 60K: {stats.normal_60k_count} trx
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Omzet Batch PO
              </span>
              <p className="font-display text-2xl font-bold text-[#1b1b1e] mt-1">
                {formatRupiah(stats.total_batch_revenue)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-900 border-2 border-[#1b1b1e] flex items-center justify-center">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200">
            Pesanan meal box mingguan
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                VIP Aktif &amp; Antrean
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-display text-2xl font-bold text-[#00652c]">
                  {stats.active_vip_count}
                </span>
                <span className="text-xs font-bold text-[#ba1a1a]">
                  ({stats.pending_count} pending)
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-[#00652c] text-white border-2 border-[#1b1b1e] flex items-center justify-center">
              <Crown className="w-5 h-5" />
            </div>
          </div>
          <p className="text-[11px] font-semibold text-slate-500 pt-2 border-t border-slate-200">
            Status member real-time
          </p>
        </div>
      </div>

      {/* 6-Month Bar Chart */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1b1b1e]">
              Pemasukan Membership 6 Bulan Terakhir
            </h2>
            <p className="text-xs text-slate-500">
              Grafik pertumbuhan omzet aktivasi VIP CampusFit Surabaya
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#6cf8bb] text-[#004d20] text-xs font-bold border border-[#1b1b1e]">
            Live RPC Sync
          </span>
        </div>

        <div className="grid grid-cols-6 gap-3 md:gap-6 items-end h-48 pt-4">
          {(stats.monthly_chart || []).map((item) => {
            const pct = Math.max(15, Math.round((item.revenue / maxChartRevenue) * 100));
            return (
              <div key={item.month} className="flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-[10px] md:text-xs font-bold text-[#00652c] text-center">
                  {(item.revenue / 1000000).toFixed(1)}jt
                </span>
                <div className="w-full max-w-[52px] flex-1 flex items-end">
                  <div
                    className="w-full rounded-t-lg bg-[#15803d] border-2 border-[#1b1b1e] shadow-[2px_0px_0px_#1b1b1e] transition-all"
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-xs font-bold text-[#1b1b1e]">{item.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Riwayat Pembayaran Membership Table */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#00652c]" />
            <h2 className="font-display text-lg font-bold text-[#1b1b1e]">
              Riwayat Pembayaran Membership (vip_payments)
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama / WA / promo..."
                className="pl-8 pr-3 py-1.5 rounded-lg border-2 border-[#1b1b1e] text-xs font-medium bg-[#fbf8fc]"
              />
            </div>

            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] capitalize cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#00652c] text-white'
                    : 'bg-[#f6f2f7] text-[#1b1b1e] hover:bg-slate-200'
                }`}
              >
                {st === 'all' ? 'Semua' : st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b-2 border-[#1b1b1e] text-slate-500 uppercase">
                <th className="py-2.5 px-3">Mahasiswa</th>
                <th className="py-2.5 px-3">WhatsApp</th>
                <th className="py-2.5 px-3">Promo</th>
                <th className="py-2.5 px-3">Nominal</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Tanggal</th>
                <th className="py-2.5 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 font-medium">
                    Tidak ada riwayat pembayaran yang cocok dengan filter.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => {
                  const st = p.status === 'waiting_confirmation' ? 'pending' : p.status;
                  return (
                    <tr key={p.id} className="border-b border-slate-200 hover:bg-[#fbf8fc]">
                      <td className="py-3 px-3">
                        <p className="font-bold text-[#1b1b1e]">{p.full_name}</p>
                        <p className="text-[11px] text-slate-500">{p.email || p.active_email || '-'}</p>
                      </td>
                      <td className="py-3 px-3 font-medium">{p.whatsapp || p.phone_number || '-'}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-slate-300 font-mono text-[11px] font-bold">
                          {p.promo_code || '-'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-bold text-[#00652c]">
                        {formatRupiah(p.final_amount ?? p.amount ?? 50000)}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold text-[11px] border border-[#1b1b1e] ${
                            st === 'approved'
                              ? 'bg-[#6cf8bb] text-[#004d20]'
                              : st === 'rejected'
                              ? 'bg-[#ffdad6] text-[#93000a]'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {st}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-slate-500">
                        {new Date(p.created_at).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          disabled={deletingId === p.id}
                          onClick={() => handleDeletePayment(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#ffdad6] text-[#93000a] font-bold border border-[#ba1a1a] hover:bg-rose-200 cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === p.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Trash2 className="w-3 h-3" />
                          )}
                          Hapus
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
