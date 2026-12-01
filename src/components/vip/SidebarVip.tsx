import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UserProfile, VipTabId } from '../../types/vip';
import { supabase, isStrictAdmin } from '../../lib/supabaseClient';

interface SidebarVipProps {
  profile: UserProfile;
  authUser?: { email?: string | null } | null;
  activeTab: VipTabId;
  onSelectTab: (tab: VipTabId) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: VipTabId;
  num?: string;
  label: string;
  icon: string;
}> = [
  { id: 'overview', label: 'Overview', icon: 'fa-solid fa-border-all' },
  { id: 'ongkir', num: '01', label: 'Gratis Ongkir Surabaya', icon: 'fa-solid fa-motorcycle' },
  { id: 'ai', num: '02', label: 'Asisten Pribadi AI & Diet', icon: 'fa-solid fa-robot' },
  { id: 'promo', num: '03', label: 'Kode Promo Khusus', icon: 'fa-solid fa-ticket' },
  { id: 'batch-po', num: '04', label: 'Batch PO Khusus Mingguan', icon: 'fa-solid fa-calendar-check' },
  { id: 'ebook', num: '05', label: 'Hack Makanan Kos (PDF)', icon: 'fa-solid fa-book-open' },
  { id: 'dropoff', num: '06', label: 'Lokasi Drop-Off', icon: 'fa-solid fa-building-columns' },
  { id: 'brain-food', num: '07', label: 'Bonus Brain Food Bulanan', icon: 'fa-solid fa-seedling' },
  { id: 'tracker', num: '08', label: 'Meal & Calorie Tracker', icon: 'fa-solid fa-chart-pie' },
];

export const getInitials = (name: string): string => {
  const parts = (name || 'VIP').trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'VP').toUpperCase();
};

const formatShortDate = (iso?: string | null, withYear = false): string => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = d.getDate();
  const mon = months[d.getMonth()];
  return withYear ? `${day} ${mon} ${d.getFullYear()}` : `${day} ${mon}`;
};

export const SidebarVip: React.FC<SidebarVipProps> = ({
  profile,
  authUser,
  activeTab,
  onSelectTab,
  isMobileOpen,
  onCloseMobile,
}) => {
  const navigate = useNavigate();

  const now = Date.now();
  const expiresMs = profile.vip_expires_at
    ? new Date(profile.vip_expires_at).getTime()
    : now + 28 * 24 * 60 * 60 * 1000;
  const remainingDays = Math.max(0, Math.ceil((expiresMs - now) / (1000 * 60 * 60 * 24)));
  const progressPct = Math.min(100, Math.max(4, Math.round((remainingDays / 30) * 100)));

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate('/introduction');
  };

  const handleNavClick = (tab: VipTabId) => {
    onSelectTab(tab);
    onCloseMobile();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`w-[280px] h-screen fixed top-0 left-0 glass-dark text-stone-200 z-50 flex flex-col justify-between border-r border-stone-800/80 shadow-2xl transition-transform duration-300 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
        data-purpose="vip-navigation-sidebar"
      >
        {/* Top Brand & Member Status Wrapper */}
        <div className="px-5 pt-6 pb-2 overflow-y-auto flex-1">
          {/* Brand Logo Header */}
          <div className="flex items-center justify-between mb-6" data-purpose="brand-header">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center shadow-lg shadow-emerald-600/20 text-white font-black text-xl">
                <i className="fa-solid fa-fire-burner"></i>
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h1 className="font-bold text-base tracking-tight text-white">Kukusyuk</h1>
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 uppercase tracking-wider">
                    CAMPUSFIT VIP
                  </span>
                </div>
                <p className="text-[11px] text-stone-400 font-medium tracking-wide">
                  Surabaya Member Portal ✨
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden text-stone-400 hover:text-white p-1.5 rounded-lg"
              aria-label="Tutup Menu"
            >
              <i className="fa-solid fa-xmark text-base"></i>
            </button>
          </div>

          {/* Member VIP Status Widget */}
          <div
            className="p-3.5 rounded-2xl bg-stone-900/90 border border-stone-800/90 mb-6 shadow-inner"
            data-purpose="member-status-card"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-semibold text-emerald-400 tracking-wide">
                  VIP Aktif ({profile.vip_plan_label || 'Paket 50K'})
                </span>
              </div>
              <span className="text-[10px] bg-stone-800 px-2 py-0.5 rounded-full text-stone-400 font-mono">
                {profile.member_code || '#MHS-SBY-8821'}
              </span>
            </div>
            <div className="mt-2 text-xs text-stone-300 flex justify-between font-medium">
              <span>Masa Aktif:</span>
              <span className="text-amber-400 font-semibold">{remainingDays} Hari Tersisa</span>
            </div>
            <div className="w-full bg-stone-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div
                className="bg-gradient-to-r from-emerald-500 to-amber-500 h-1.5 rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              ></div>
            </div>
            <div className="flex justify-between items-center mt-1.5 text-[10px] text-stone-500">
              <span>Aktivasi: {formatShortDate(profile.vip_activated_at)}</span>
              <span>s/d {formatShortDate(profile.vip_expires_at, true)}</span>
            </div>
          </div>

          {/* Navigation Menu (Overview + 01 to 08) */}
          <nav className="space-y-1" data-purpose="portal-navigation">
            <p className="text-[10px] uppercase font-bold tracking-wider text-stone-500 mb-2 px-3">
              Navigasi VIP Portal
            </p>
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={
                    isActive
                      ? 'nav-item w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold text-xs shadow-sm shadow-amber-500/10 transition-all text-left group cursor-pointer'
                      : 'nav-item w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-stone-300 hover:text-white hover:bg-stone-800/60 transition-all text-xs text-left group cursor-pointer'
                  }
                >
                  {item.num ? (
                    <>
                      <span
                        className={`w-5 text-[11px] font-mono font-bold ${
                          isActive ? 'text-amber-400' : 'text-stone-500 group-hover:text-amber-400'
                        }`}
                      >
                        {item.num}
                      </span>
                      <i
                        className={`${item.icon} w-4 text-center ${
                          isActive ? 'text-amber-400' : 'text-stone-400 group-hover:text-amber-400'
                        }`}
                      ></i>
                      <span className={`truncate ${isActive ? 'font-bold text-amber-300' : 'font-medium'}`}>
                        {item.label}
                      </span>
                    </>
                  ) : (
                    <>
                      <span
                        className={`w-5 text-[11px] font-mono font-bold ${
                          isActive ? 'text-amber-400' : 'text-stone-500 group-hover:text-amber-400'
                        }`}
                      >
                        <i className={item.icon}></i>
                      </span>
                      <span className={`truncate ${isActive ? 'text-amber-300 font-bold' : 'font-medium'}`}>
                        {item.label}
                      </span>
                    </>
                  )}
                  {isActive && <span className="ml-auto w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>}
                </button>
              );
            })}

            {/* Admin Panel Link (ONLY for Strict Admin) */}
            {isStrictAdmin(authUser, profile) && (
              <div className="pt-2 mt-2 border-t border-stone-800/80">
                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile();
                    navigate('/admin/dashboard');
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 border border-amber-500/20 transition-all text-xs text-left group cursor-pointer"
                >
                  <span className="w-5 text-[11px] font-mono font-bold text-amber-400 flex items-center justify-center">
                    <i className="fa-solid fa-shield-halved"></i>
                  </span>
                  <span className="font-bold truncate">Admin Panel</span>
                  <span className="ml-auto text-[9px] bg-amber-400 text-stone-950 px-1.5 py-0.5 rounded font-extrabold uppercase tracking-wider">
                    KONTROL
                  </span>
                </button>
              </div>
            )}
          </nav>
        </div>

        {/* Bottom Sidebar: User Mini Profile */}
        <div className="p-4 border-t border-stone-800/90 bg-stone-950/40" data-purpose="sidebar-profile">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5 truncate">
              <div className="w-9 h-9 rounded-full bg-emerald-700 flex items-center justify-center font-bold text-white border border-emerald-500/30 shrink-0 text-xs shadow-sm">
                {getInitials(profile.full_name)}
              </div>
              <div className="truncate">
                <h4 className="text-xs font-semibold text-white truncate">{profile.full_name}</h4>
                <p className="text-[10px] text-stone-400 truncate">{profile.campus_name || 'UNAIR Kampus B'}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="text-stone-400 hover:text-rose-400 transition-colors p-1.5 rounded-lg hover:bg-stone-800 cursor-pointer"
              title="Keluar Akun"
            >
              <i className="fa-solid fa-arrow-right-from-bracket text-xs"></i>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
