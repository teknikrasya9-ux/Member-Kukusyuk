import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Download,
  Plus,
  Save,
  Settings,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import {
  AdminAuditLog,
  AiRecommendedMenu,
  EbookItem,
  SystemSettings,
} from '../../types/vip';

interface AdminSystemCmsTabProps {
  systemSettings: SystemSettings;
  ebook: EbookItem;
  aiMenus: AiRecommendedMenu[];
  auditLogs: AdminAuditLog[];
  onUpdateSettings: (updates: Partial<SystemSettings>) => Promise<void>;
  onRefresh: () => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminSystemCmsTab: React.FC<AdminSystemCmsTabProps> = ({
  systemSettings,
  ebook,
  aiMenus,
  auditLogs,
  onUpdateSettings,
  onRefresh,
  onShowToast,
}) => {
  const [innerTab, setInnerTab] = useState<'system' | 'ebook' | 'ai' | 'audit'>('system');

  // System Settings Local Form
  const [maintenanceMsg, setMaintenanceMsg] = useState(systemSettings.maintenance_message);
  const [vipNormalPrice, setVipNormalPrice] = useState(systemSettings.vip_normal_price);
  const [vipPromoPrice, setVipPromoPrice] = useState(systemSettings.vip_promo_price);
  const [waAdmin, setWaAdmin] = useState(systemSettings.wa_admin_number);
  const [waGroup, setWaGroup] = useState(systemSettings.wa_vip_group_url);
  const [bannerText, setBannerText] = useState(systemSettings.announcement_banner);

  // Ebook Form
  const [ebookTitle, setEbookTitle] = useState(ebook.title);
  const [ebookDesc, setEbookDesc] = useState(ebook.description);
  const [ebookVersion, setEbookVersion] = useState(ebook.version_label);

  // AI Menu Add Form
  const [aiTitle, setAiTitle] = useState('');
  const [aiDesc, setAiDesc] = useState('');
  const [aiCalories, setAiCalories] = useState(420);
  const [aiProtein, setAiProtein] = useState(38);

  const handleSaveSystem = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateSettings({
      maintenance_message: maintenanceMsg,
      vip_normal_price: Number(vipNormalPrice) || 60000,
      vip_promo_price: Number(vipPromoPrice) || 50000,
      wa_admin_number: waAdmin.trim(),
      wa_vip_group_url: waGroup.trim(),
      announcement_banner: bannerText.trim(),
    });
  };

  const handleSaveEbook = async (e: React.FormEvent) => {
    e.preventDefault();
    await supabase
      .from('ebooks')
      .update({
        title: ebookTitle,
        description: ebookDesc,
        version_label: ebookVersion,
      })
      .eq('id', ebook.id);
    onShowToast('Informasi E-Book diperbarui!', 'success');
    await onRefresh();
  };

  const handleUploadEbookAsset = async (type: 'pdf' | 'audio', file: File) => {
    const path = `${type}-${Date.now()}-${file.name}`;
    await supabase.storage.from('vip-ebooks').upload(path, file);
    await supabase
      .from('ebooks')
      .update(type === 'pdf' ? { storage_path: path } : { audio_storage_path: path })
      .eq('id', ebook.id);
    onShowToast(`File ${type.toUpperCase()} berhasil diunggah ke bucket vip-ebooks!`, 'success');
    await onRefresh();
  };

  const handleAddAiMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiTitle.trim()) return;
    await supabase.from('ai_recommended_menus').insert([
      {
        title: aiTitle.trim(),
        description: aiDesc.trim() || 'Menu kukus sehat rekomendasi NutriBot AI.',
        image_url:
          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
        top_badge: 'Rekomendasi AI',
        bottom_badge: '0% Minyak',
        calories_kcal: Number(aiCalories) || 420,
        protein_g: Number(aiProtein) || 38,
        third_metric_label: 'Karbo',
        third_metric_value: '35g',
        batch_package: 'Balance',
        sort_order: aiMenus.length + 1,
        is_active: true,
      },
    ]);
    setAiTitle('');
    setAiDesc('');
    onShowToast('Menu rekomendasi AI ditambahkan!', 'success');
    await onRefresh();
  };

  const handleDeleteAiMenu = async (id: string) => {
    await supabase.from('ai_recommended_menus').delete().eq('id', id);
    onShowToast('Menu rekomendasi AI dihapus.', 'info');
    await onRefresh();
  };

  const handleExportAuditCsv = () => {
    const header = ['Waktu', 'Admin', 'Aksi', 'Target', 'Detail'];
    const rows = auditLogs.map((l) => [
      l.created_at,
      l.admin_email,
      l.action,
      `"${(l.target_label || '').replace(/"/g, '""')}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_log_kukusyuk_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onShowToast('Audit Log CSV diunduh!', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab switcher */}
      <div className="bg-white p-4 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#00652c]">
            MODUL 6 • PENGATURAN SISTEM &amp; CMS KONTEN
          </p>
          <h2 className="font-display text-lg font-bold text-[#1b1b1e]">
            Kontrol Global, CMS E-Book &amp; Log Audit Admin
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'system', label: 'Sistem & Sakelar' },
              { id: 'ebook', label: 'CMS E-Book & PDF' },
              { id: 'ai', label: 'Menu AI' },
              { id: 'audit', label: 'Log Audit Admin' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setInnerTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] cursor-pointer ${
                innerTab === t.id ? 'bg-[#00652c] text-white' : 'bg-[#f6f2f7] text-[#1b1b1e]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {innerTab === 'system' && (
        <div className="space-y-6">
          {/* Global Big Switches */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                  Sakelar Pemesanan Global (orders_open)
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Jika ditutup, tombol checkout Page 04 otomatis dinonaktifkan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateSettings({ orders_open: !systemSettings.orders_open })}
                className={`px-4 py-2 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] cursor-pointer shrink-0 ${
                  systemSettings.orders_open
                    ? 'bg-[#6cf8bb] text-[#004d20]'
                    : 'bg-[#ffdad6] text-[#93000a]'
                }`}
              >
                {systemSettings.orders_open ? 'BUKA ORDER' : 'TUTUP ORDER'}
              </button>
            </div>

            <div className="bg-white p-5 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex items-center justify-between gap-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#ba1a1a] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                    Mode Emergency Maintenance
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Mengunci akses seluruh halaman user non-admin sementara.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ maintenance_mode: !systemSettings.maintenance_mode })
                }
                className={`px-4 py-2 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] cursor-pointer shrink-0 ${
                  systemSettings.maintenance_mode
                    ? 'bg-[#ba1a1a] text-white'
                    : 'bg-slate-100 text-[#1b1b1e]'
                }`}
              >
                {systemSettings.maintenance_mode ? 'AKTIF (LOCKED)' : 'MATI (NORMAL)'}
              </button>
            </div>
          </div>

          <form
            onSubmit={handleSaveSystem}
            className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4"
          >
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#00652c]" />
              <h3 className="font-display font-bold text-base">Konfigurasi Harga &amp; Kontak</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Harga VIP Normal (Rp)</label>
                <input
                  type="number"
                  value={vipNormalPrice}
                  onChange={(e) => setVipNormalPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Harga VIP Promo (Rp)</label>
                <input
                  type="number"
                  value={vipPromoPrice}
                  onChange={(e) => setVipPromoPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Nomor WA Admin / Bot</label>
                <input
                  type="text"
                  value={waAdmin}
                  onChange={(e) => setWaAdmin(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Link Grup WA VIP</label>
                <input
                  type="text"
                  value={waGroup}
                  onChange={(e) => setWaGroup(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold mb-1">Banner Pengumuman Global</label>
                <input
                  type="text"
                  value={bannerText}
                  onChange={(e) => setBannerText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-bold mb-1">Pesan Maintenance Mode</label>
                <textarea
                  rows={2}
                  value={maintenanceMsg}
                  onChange={(e) => setMaintenanceMsg(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#00652c] text-white text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Simpan Pengaturan Sistem
              </button>
            </div>
          </form>
        </div>
      )}

      {innerTab === 'ebook' && (
        <form
          onSubmit={handleSaveEbook}
          className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4"
        >
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#00652c]" />
            <h3 className="font-display font-bold text-lg">CMS E-Book &amp; Audio Companion</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1">Judul E-Book</label>
              <input
                type="text"
                value={ebookTitle}
                onChange={(e) => setEbookTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Label Versi</label>
              <input
                type="text"
                value={ebookVersion}
                onChange={(e) => setEbookVersion(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold mb-1">Deskripsi</label>
              <textarea
                rows={2}
                value={ebookDesc}
                onChange={(e) => setEbookDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-2">
              <label className="px-3 py-2 rounded-lg bg-[#f6f2f7] border-2 border-[#1b1b1e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#00652c]" /> Upload PDF Baru
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadEbookAsset('pdf', f);
                  }}
                />
              </label>
              <label className="px-3 py-2 rounded-lg bg-[#f6f2f7] border-2 border-[#1b1b1e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#00652c]" /> Upload Audio Companion
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadEbookAsset('audio', f);
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#00652c] text-white text-xs font-bold border-2 border-[#1b1b1e] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" /> Simpan E-Book
            </button>
          </div>
        </form>
      )}

      {innerTab === 'ai' && (
        <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#00652c]" />
            <h3 className="font-display font-bold text-lg">
              CMS Menu Rekomendasi AI ({aiMenus.length})
            </h3>
          </div>

          <form onSubmit={handleAddAiMenu} className="grid grid-cols-1 md:grid-cols-5 gap-2">
            <input
              type="text"
              required
              placeholder="Nama Menu AI"
              value={aiTitle}
              onChange={(e) => setAiTitle(e.target.value)}
              className="md:col-span-2 px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
            />
            <input
              type="text"
              placeholder="Deskripsi singkat"
              value={aiDesc}
              onChange={(e) => setAiDesc(e.target.value)}
              className="px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
            />
            <div className="flex gap-1">
              <input
                type="number"
                value={aiCalories}
                onChange={(e) => setAiCalories(Number(e.target.value))}
                placeholder="kkal"
                className="w-1/2 px-2 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
              <input
                type="number"
                value={aiProtein}
                onChange={(e) => setAiProtein(Number(e.target.value))}
                placeholder="Pro"
                className="w-1/2 px-2 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-2 rounded-lg bg-[#00652c] text-white text-xs font-bold border-2 border-[#1b1b1e] inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {aiMenus.map((m) => (
              <div
                key={m.id}
                className="p-4 rounded-xl bg-[#f6f2f7] border-2 border-[#1b1b1e] flex flex-col justify-between gap-2"
              >
                <div>
                  <p className="font-bold text-sm text-[#1b1b1e]">{m.title}</p>
                  <p className="text-xs text-slate-600 mt-1">{m.description}</p>
                  <p className="text-[11px] font-bold text-[#00652c] mt-2">
                    {m.calories_kcal} kkal • {m.protein_g}g Protein
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAiMenu(m.id)}
                  className="self-end px-2.5 py-1 rounded bg-[#ffdad6] text-[#93000a] border border-[#ba1a1a] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" /> Hapus
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {innerTab === 'audit' && (
        <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[#00652c]" />
              <h3 className="font-display font-bold text-lg">
                20 Aktivitas Admin Terakhir (admin_audit_logs)
              </h3>
            </div>
            <button
              type="button"
              onClick={handleExportAuditCsv}
              className="px-3 py-1.5 rounded-lg bg-[#6cf8bb] text-[#004d20] text-xs font-bold border-2 border-[#1b1b1e] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-[#1b1b1e] text-slate-500 uppercase">
                  <th className="py-2 px-3">Waktu</th>
                  <th className="py-2 px-3">Admin</th>
                  <th className="py-2 px-3">Aksi</th>
                  <th className="py-2 px-3">Target</th>
                  <th className="py-2 px-3">Detail</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      Belum ada aktivitas admin tercatat.
                    </td>
                  </tr>
                ) : (
                  auditLogs.slice(0, 20).map((log) => (
                    <tr key={log.id} className="border-b border-slate-200">
                      <td className="py-2.5 px-3 text-slate-500">
                        {new Date(log.created_at).toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-3 font-semibold">{log.admin_email}</td>
                      <td className="py-2.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-slate-100 border border-[#1b1b1e] font-mono font-bold text-[11px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold">{log.target_label}</td>
                      <td className="py-2.5 px-3 text-slate-600">{log.details || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
