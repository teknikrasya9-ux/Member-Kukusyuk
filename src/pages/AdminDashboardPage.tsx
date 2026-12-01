import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Flame,
  LayoutGrid,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Star,
  Truck,
  UserCheck,
  Utensils,
  X,
} from 'lucide-react';
import { supabase, VipSubscription } from '../lib/supabaseClient';
import {
  AdminAuditLog,
  AdminFinanceStats,
  AiRecommendedMenu,
  BatchPoItem,
  BatchPoMenu,
  BatchPoOrder,
  BrainFoodClaim,
  DeliveryZone,
  DropoffDelivery,
  DropoffTracker,
  EbookItem,
  SystemSettings,
  UserProfile,
  VipPromoCode,
} from '../types/vip';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminMasterControlTab } from '../components/admin/AdminMasterControlTab';
import { AdminBatchPoTab } from '../components/admin/AdminBatchPoTab';
import { AdminDropoffTab } from '../components/admin/AdminDropoffTab';
import { AdminMembersTab } from '../components/admin/AdminMembersTab';
import { AdminSystemCmsTab } from '../components/admin/AdminSystemCmsTab';

type AdminModuleId =
  | 'overview'
  | 'master'
  | 'batch-po'
  | 'dropoff'
  | 'members'
  | 'system';

const DEFAULT_SETTINGS: SystemSettings = {
  id: 'global',
  orders_open: true,
  maintenance_mode: false,
  maintenance_message: 'Sistem sedang dalam pemeliharaan terjadwal. Kami akan segera kembali.',
  vip_normal_price: 60000,
  vip_promo_price: 50000,
  wa_admin_number: '6285640743918',
  wa_vip_group_url: 'https://chat.whatsapp.com/kukusyuk-vip-sby',
  announcement_banner: 'Batch PO #43 dibuka! Gratis Ongkir Se-Surabaya untuk seluruh Member VIP.',
  feature_flags: {
    ongkir: true,
    ai: true,
    promo: true,
    'batch-po': true,
    ebook: true,
    dropoff: true,
    'brain-food': true,
    tracker: true,
  },
};

const DEFAULT_FINANCE_STATS: AdminFinanceStats = {
  total_vip_revenue: 74100000,
  month_vip_revenue: 3100000,
  promo_50k_count: 58,
  normal_60k_count: 4,
  total_batch_revenue: 14250000,
  active_vip_count: 1482,
  pending_count: 0,
  monthly_chart: [
    { month: 'Jun', revenue: 1450000, count: 29 },
    { month: 'Jul', revenue: 1850000, count: 37 },
    { month: 'Agu', revenue: 2150000, count: 43 },
    { month: 'Sep', revenue: 2600000, count: 52 },
    { month: 'Okt', revenue: 2950000, count: 59 },
    { month: 'Nov', revenue: 3100000, count: 62 },
  ],
};

const DEFAULT_EBOOK: EbookItem = {
  id: 'ebook-1',
  title: 'Hack Makanan Kos: Panduan Resep Sehat',
  description: 'Panduan lengkap 65+ resep makanan sehat tinggi protein & hemat kantong.',
  version_label: 'E-Book Eksklusif VIP Edition v2.4',
  file_size_label: '48 MB',
  pages_count: 142,
  cover_url: '',
  storage_path: 'hack-makanan-kos-v2.4.pdf',
  chapters: [],
};

const NAV_ITEMS: Array<{ id: AdminModuleId; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'overview', label: 'Dashboard Overview', icon: LayoutGrid },
  { id: 'master', label: 'Master Kontrol 8 Fitur VIP', icon: Star },
  { id: 'batch-po', label: 'Manajemen Batch PO & Menu', icon: Utensils },
  { id: 'dropoff', label: 'Monitoring Drop-off Kurir', icon: Truck },
  { id: 'members', label: 'Verifikasi Klaim & Member', icon: UserCheck },
  { id: 'system', label: 'Pengaturan Sistem & Konten', icon: Settings },
];

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const [activeModule, setActiveModule] = useState<AdminModuleId>('master');
  const [masterSubTab, setMasterSubTab] = useState<'verifikasi' | 'promo' | 'preview'>('verifikasi');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [stats, setStats] = useState<AdminFinanceStats>(DEFAULT_FINANCE_STATS);
  const [payments, setPayments] = useState<VipSubscription[]>([]);
  const [pendingQueue, setPendingQueue] = useState<VipSubscription[]>([]);
  const [queueError, setQueueError] = useState<string | null>(null);
  const [promoCodes, setPromoCodes] = useState<VipPromoCode[]>([]);
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  const [batches, setBatches] = useState<BatchPoMenu[]>([]);
  const [batchItems, setBatchItems] = useState<BatchPoItem[]>([]);
  const [batchOrders, setBatchOrders] = useState<BatchPoOrder[]>([]);
  const [trackers, setTrackers] = useState<DropoffTracker[]>([]);
  const [zones, setZones] = useState<DeliveryZone[]>([]);
  const [deliveries, setDeliveries] = useState<DropoffDelivery[]>([]);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [brainFoodClaims, setBrainFoodClaims] = useState<BrainFoodClaim[]>([]);
  const [ebook, setEbook] = useState<EbookItem>(DEFAULT_EBOOK);
  const [aiMenus, setAiMenus] = useState<AiRecommendedMenu[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);

  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((msg: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAllAdminData = useCallback(async () => {
    try {
      const [
        statsRes,
        allPaymentsRes,
        pendingRes,
        promoRes,
        settingsRes,
        batchesRes,
        itemsRes,
        ordersRes,
        trackersRes,
        zonesRes,
        delivRes,
        profilesRes,
        claimsRes,
        ebooksRes,
        aiRes,
        auditRes,
      ] = await Promise.all([
        supabase.rpc('admin_get_finance_stats'),
        supabase.from('vip_payments').select('*').order('created_at', { ascending: false }),
        supabase
          .from('vip_payments')
          .select('*')
          .eq('status', 'pending')
          .order('created_at', { ascending: true }),
        supabase.from('promo_codes').select('*'),
        supabase.from('system_settings').select('*').limit(1),
        supabase.from('batch_po_menus').select('*'),
        supabase.from('batch_po_items').select('*'),
        supabase.from('batch_po_orders').select('*'),
        supabase.from('dropoff_trackers').select('*'),
        supabase.from('delivery_zones').select('*'),
        supabase.from('dropoff_deliveries').select('*'),
        supabase.from('profiles').select('*'),
        supabase.from('brain_food_claims').select('*'),
        supabase.from('ebooks').select('*').limit(1),
        supabase.from('ai_recommended_menus').select('*'),
        supabase.from('admin_audit_logs').select('*').limit(20),
      ]);

      if (statsRes.data) setStats(statsRes.data as AdminFinanceStats);
      if (allPaymentsRes.data) setPayments(allPaymentsRes.data as VipSubscription[]);
      if (pendingRes.error) {
        console.error('Error fetching pending vip_payments:', pendingRes.error);
        setQueueError(pendingRes.error.message);
        setPendingQueue([]);
      } else {
        setQueueError(null);
        setPendingQueue((pendingRes.data || []) as VipSubscription[]);
      }
      if (promoRes.data && promoRes.data.length > 0) setPromoCodes(promoRes.data as VipPromoCode[]);
      if (settingsRes.data && settingsRes.data.length > 0) {
        setSystemSettings({ ...DEFAULT_SETTINGS, ...(settingsRes.data[0] as SystemSettings) });
      }
      if (batchesRes.data && batchesRes.data.length > 0) setBatches(batchesRes.data as BatchPoMenu[]);
      if (itemsRes.data && itemsRes.data.length > 0) setBatchItems(itemsRes.data as BatchPoItem[]);
      if (ordersRes.data) setBatchOrders(ordersRes.data as BatchPoOrder[]);
      if (trackersRes.data && trackersRes.data.length > 0) setTrackers(trackersRes.data as DropoffTracker[]);
      if (zonesRes.data) setZones(zonesRes.data as DeliveryZone[]);
      if (delivRes.data) setDeliveries(delivRes.data as DropoffDelivery[]);
      if (profilesRes.data) setMembers(profilesRes.data as UserProfile[]);
      if (claimsRes.data) setBrainFoodClaims(claimsRes.data as BrainFoodClaim[]);
      if (ebooksRes.data && ebooksRes.data.length > 0) setEbook(ebooksRes.data[0] as EbookItem);
      if (aiRes.data) setAiMenus(aiRes.data as AiRecommendedMenu[]);
      if (auditRes.data) setAuditLogs(auditRes.data as AdminAuditLog[]);
    } catch (err) {
      console.error('Error loading admin dashboard:', err);
    }
  }, []);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const handleUpdateSettings = async (updates: Partial<SystemSettings>) => {
    const next = { ...systemSettings, ...updates, updated_at: new Date().toISOString() };
    setSystemSettings(next);
    await supabase.from('system_settings').upsert(next);
    showToast('Pengaturan sistem berhasil diperbarui!', 'success');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/admin/login', { replace: true });
  };

  const pendingPayments = pendingQueue;

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between py-5">
      <div className="space-y-5">
        {/* Brand */}
        <div className="px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-lg bg-[#00652c] flex items-center justify-center border-2 border-[#1b1b1e]">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-display font-bold text-lg text-[#00652c] leading-none">
                Kukusyuk
              </div>
              <div className="text-[10px] font-bold text-slate-600 tracking-wider uppercase mt-0.5">
                CampusFit BO
              </div>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#6cf8bb] text-[#004d20] border border-[#1b1b1e]">
            v2.4
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex flex-col gap-1 px-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveModule(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-xs font-bold transition-all text-left cursor-pointer ${
                  isActive
                    ? 'bg-[#15803d] text-[#d3ffd5] border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e]'
                    : 'text-[#3f493f] hover:bg-[#eae7eb] hover:text-[#1b1b1e]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer */}
      <div className="px-4 space-y-2">
        <div className="bg-[#f0edf1] p-2.5 rounded-lg border border-[#1b1b1e]/20 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#15803d] animate-pulse" />
            <span className="font-bold text-[#1b1b1e]">Server Production</span>
          </div>
          <span className="font-bold text-[#00652c]">99.98%</span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-2 rounded-lg bg-white border border-[#1b1b1e]/30 hover:bg-[#ffdad6] hover:text-[#93000a] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Keluar Admin
        </button>
        <p className="text-[10px] text-center text-slate-500">© 2024 Kukusyuk Indonesia</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#fbf8fc] text-[#1b1b1e] font-sans">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block fixed left-0 top-0 h-full w-72 bg-[#f6f2f7] border-r-2 border-[#1b1b1e] z-40">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex">
          <div className="w-72 bg-[#f6f2f7] h-full border-r-2 border-[#1b1b1e] relative">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-white border border-[#1b1b1e]"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="lg:pl-72">
        {/* Sticky Top Header Bar */}
        <header className="sticky top-0 h-16 bg-[#fbf8fc]/90 backdrop-blur-xl border-b-2 border-[#1b1b1e]/15 z-30 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-white border-2 border-[#1b1b1e]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 bg-[#f0edf1] px-3 py-1.5 rounded-lg border-2 border-[#1b1b1e]/20">
              <ShieldCheck className="w-4 h-4 text-[#00652c]" />
              <div className="leading-tight">
                <span className="text-[11px] font-bold text-[#1b1b1e] block">
                  Admin Control Hub
                </span>
                <span className="text-[10px] text-slate-500 block">
                  UNAIR &amp; ITS CampusFit
                </span>
              </div>
            </div>
          </div>

          {/* Center Switcher (visible when in Master Kontrol) */}
          {activeModule === 'master' && (
            <div className="hidden md:flex items-center gap-1 bg-[#eae7eb] p-1 rounded-xl border-2 border-[#1b1b1e]">
              {(
                [
                  { id: 'verifikasi', label: 'Antrean Verifikasi' },
                  { id: 'promo', label: 'Kelola Promo & Batch' },
                  { id: 'preview', label: 'Preview Page 1–8' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMasterSubTab(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    masterSubTab === tab.id
                      ? 'bg-white text-[#1b1b1e] border border-[#1b1b1e]/40 shadow-sm'
                      : 'text-slate-600 hover:text-[#1b1b1e]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          {/* Right User Mode Switch + Avatar */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6cf8bb] text-[#004d20] hover:bg-[#4edea3] text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] transition-all cursor-pointer"
            >
              <span className="hidden sm:inline">Kembali ke Web User (Mode VIP)</span>
              <span className="sm:hidden">Mode VIP</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <div className="w-9 h-9 rounded-full bg-[#00652c] text-white flex items-center justify-center border-2 border-[#1b1b1e]">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
        </header>

        {/* Active Module Content */}
        <main className="p-4 lg:p-6 max-w-7xl mx-auto">
          {activeModule === 'overview' && (
            <AdminOverviewTab
              stats={stats}
              payments={payments}
              onRefresh={loadAllAdminData}
              onShowToast={showToast}
            />
          )}

          {activeModule === 'master' && (
            <AdminMasterControlTab
              stats={stats}
              pendingPayments={pendingPayments}
              queueError={queueError}
              promoCodes={promoCodes}
              systemSettings={systemSettings}
              subTab={masterSubTab}
              onRefresh={loadAllAdminData}
              onUpdateSettings={handleUpdateSettings}
              onShowToast={showToast}
            />
          )}

          {activeModule === 'batch-po' && (
            <AdminBatchPoTab
              batches={batches}
              items={batchItems}
              orders={batchOrders}
              onRefresh={loadAllAdminData}
              onShowToast={showToast}
            />
          )}

          {activeModule === 'dropoff' && (
            <AdminDropoffTab
              trackers={trackers}
              zones={zones}
              deliveries={deliveries}
              onRefresh={loadAllAdminData}
              onShowToast={showToast}
            />
          )}

          {activeModule === 'members' && (
            <AdminMembersTab
              members={members}
              brainFoodClaims={brainFoodClaims}
              onRefresh={loadAllAdminData}
              onShowToast={showToast}
            />
          )}

          {activeModule === 'system' && (
            <AdminSystemCmsTab
              systemSettings={systemSettings}
              ebook={ebook}
              aiMenus={aiMenus}
              auditLogs={auditLogs}
              onUpdateSettings={handleUpdateSettings}
              onRefresh={loadAllAdminData}
              onShowToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Neo-Brutalist Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] text-xs font-bold flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-[#ffdad6] text-[#93000a]'
              : toast.type === 'info'
              ? 'bg-amber-100 text-amber-950'
              : 'bg-[#303033] text-white'
          }`}
        >
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
};
