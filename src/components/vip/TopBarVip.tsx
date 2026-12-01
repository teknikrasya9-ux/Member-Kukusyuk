import React from 'react';
import { useNavigate } from 'react-router-dom';
import { UserProfile, DropoffTracker } from '../../types/vip';
import { getInitials } from './SidebarVip';
import { isStrictAdmin } from '../../lib/supabaseClient';

interface TopBarVipProps {
  profile: UserProfile;
  authUser?: { email?: string | null } | null;
  activeTracker?: DropoffTracker | null;
  onOpenMobileMenu: () => void;
  onOpenNotifications?: () => void;
}

export const TopBarVip: React.FC<TopBarVipProps> = ({
  profile,
  authUser,
  activeTracker,
  onOpenMobileMenu,
  onOpenNotifications,
}) => {
  const navigate = useNavigate();
  const waBotNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  const lobbyDisplay = profile.faculty_lobby || activeTracker?.faculty_lobby || 'Lobi FEB, UPN Veteran Jatim';
  const timeBadge = activeTracker?.delivery_time_badge || 'Hari Ini 11:45';

  return (
    <header
      className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-7"
      data-purpose="top-navigation-bar"
    >
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden w-10 h-10 rounded-xl bg-white border border-stone-200 flex items-center justify-center text-stone-700 hover:bg-stone-100 shadow-sm cursor-pointer"
          aria-label="Buka Menu Sidebar"
        >
          <i className="fa-solid fa-bars text-base"></i>
        </button>

        <div>
          <div className="flex items-center space-x-2 text-xs text-stone-500 font-medium">
            <span>Portal Mahasiswa</span>
            <span>/</span>
            <span className="text-stone-800 font-semibold">VIP Dashboard Surabaya</span>
          </div>
          <h2 className="text-xl font-extrabold text-stone-900 tracking-tight mt-0.5">
            Ruang Eksklusif Member VIP
          </h2>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        {/* Dropoff Location Pill */}
        <div className="glass-light px-3.5 py-1.5 rounded-full flex items-center space-x-2 text-xs font-medium text-stone-700 shadow-sm border border-stone-200">
          <span className="text-rose-500">
            <i className="fa-solid fa-location-dot"></i>
          </span>
          <span className="truncate max-w-[180px] sm:max-w-[220px]">{lobbyDisplay}</span>
          <span className="text-stone-400">|</span>
          <span className="text-emerald-700 font-semibold text-[11px] bg-emerald-100 px-1.5 py-0.5 rounded">
            {timeBadge}
          </span>
        </div>

        {/* VIP Member Badge */}
        <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>VIP Member</span>
        </span>

        {/* Bot WA Button */}
        <a
          className="glass-light hover:bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-all"
          href={`https://wa.me/${waBotNumber}?text=${encodeURIComponent(
            `Halo Bot CampusFit, saya ${profile.full_name} (${profile.member_code || 'VIP'}) ingin konsultasi menu sehat.`
          )}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          <i className="fa-brands fa-whatsapp text-emerald-600 text-sm"></i>
          <span>Bot WA</span>
        </a>

        {/* Admin Panel Button (ONLY visible if strict admin) */}
        {isStrictAdmin(authUser, profile) && (
          <button
            type="button"
            onClick={() => navigate('/admin/dashboard')}
            className="glass-light hover:bg-amber-500 hover:text-stone-900 text-stone-700 border border-amber-400/50 px-3 py-1.5 rounded-full text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-all group cursor-pointer"
            title="Master Kontrol Admin Panel"
          >
            <span className="w-4 h-4 rounded-full bg-amber-400 text-stone-900 flex items-center justify-center text-[9px]">
              <i className="fa-solid fa-shield-halved"></i>
            </span>
            <span className="tracking-wide">Admin Panel</span>
            <span className="text-[9px] bg-amber-500/20 text-amber-800 px-1.5 py-0.2 rounded font-extrabold uppercase">
              OPS
            </span>
          </button>
        )}

        {/* Notification Bell */}
        <button
          type="button"
          onClick={onOpenNotifications}
          className="relative w-9 h-9 rounded-full bg-white border border-stone-200 flex items-center justify-center text-stone-600 hover:text-stone-900 shadow-sm transition-all cursor-pointer"
          aria-label="Notifikasi"
        >
          <i className="fa-regular fa-bell text-sm"></i>
          <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500"></span>
        </button>

        {/* User Initials Avatar */}
        <div className="w-9 h-9 rounded-full bg-stone-900 text-white font-bold text-xs flex items-center justify-center border border-stone-200 shadow-sm cursor-pointer">
          {getInitials(profile.full_name)}
        </div>
      </div>
    </header>
  );
};
