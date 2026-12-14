import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Logo } from './Logo';
import { Crown, ShieldCheck, CreditCard, Clock, LogOut, Menu, X, Sun, Moon } from 'lucide-react';
import { supabase, isStrictAdmin } from '../lib/supabaseClient';
import { useTheme } from '../lib/theme';

export const Navbar: React.FC = () => {
  const location = useLocation();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [currentProfile, setCurrentProfile] = useState<{ role?: string | null } | null>(null);
  const [hasWaitingVerification, setHasWaitingVerification] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();

  useEffect(() => {
    const fetchUserAndStatus = async () => {
      const { data } = await supabase.auth.getUser();
      if (data?.user) {
        setCurrentUser(data.user);
        try {
          const { data: prof } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.user.id)
            .maybeSingle();
          setCurrentProfile(prof || null);
        } catch {
          setCurrentProfile(null);
        }
        try {
          let sub: any = null;
          const { data: rows } = await supabase
            .from('vip_payments')
            .select('status')
            .eq('user_id', data.user.id)
            .order('created_at', { ascending: false })
            .limit(1);

          if (rows && rows.length > 0) {
            sub = rows[0];
          } else {
            const res = await supabase.rpc('get_my_vip_subscription');
            sub = res?.data;
          }

          // Only show if user has an active submission with waiting_confirmation or pending status
          if (sub && (sub.status === 'waiting_confirmation' || sub.status === 'pending')) {
            setHasWaitingVerification(true);
          } else {
            setHasWaitingVerification(false);
          }
        } catch {
          setHasWaitingVerification(false);
        }
      } else {
        setCurrentUser(null);
        setCurrentProfile(null);
        setHasWaitingVerification(false);
      }
    };
    fetchUserAndStatus();
  }, [location.pathname]);

  // Don't render general navbar on dedicated admin portal or VIP dashboard pages
  if (location.pathname.startsWith('/admin') || location.pathname.startsWith('/dashboard')) {
    return null;
  }

  const isAdmin = isStrictAdmin(currentUser, currentProfile);

  const navLinks = [
    { path: '/introduction', label: 'VIP Membership', icon: Crown },
    { path: '/payment', label: 'Form Pembayaran & QRIS', icon: CreditCard },
    ...(hasWaitingVerification
      ? [
          {
            path: '/payment/waiting',
            label: 'Status Verifikasi',
            icon: Clock,
            isPulsing: true,
            badge: 'Menunggu ACC',
          },
        ]
      : []),
    ...(isAdmin ? [{ path: '/admin/dashboard', label: 'Dashboard Admin', icon: ShieldCheck, badge: 'Admin' }] : []),
  ];

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const accountName =
    currentUser?.user_metadata?.first_name ||
    currentUser?.email?.split('@')[0] ||
    'Member';

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-40 backdrop-blur-xl border-b transition-colors duration-200 ${
        isDark
          ? 'bg-zinc-950/80 border-white/10 text-white'
          : 'bg-white/85 border-zinc-200/80 text-zinc-900 shadow-sm'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[68px] py-1.5 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <Link to="/introduction" className="flex items-center gap-3 group shrink-0">
          <div className="w-10 h-10 transition-transform group-hover:scale-105">
            <Logo size="sm" />
          </div>
          <div>
            <span
              className={`font-extrabold text-base tracking-tight flex items-center gap-1.5 ${
                isDark ? 'text-white' : 'text-zinc-900'
              }`}
            >
              <span>Kukusyuk</span>
              <span
                className={`font-semibold text-xs px-2 py-0.5 rounded-full border ${
                  isDark
                    ? 'text-emerald-400 bg-emerald-500/20 border-emerald-500/30'
                    : 'text-emerald-800 bg-emerald-100 border-emerald-300'
                }`}
              >
                CampusFit
              </span>
            </span>
            <span
              className={`block text-[10px] font-medium tracking-wider ${
                isDark ? 'text-neutral-400' : 'text-zinc-500'
              }`}
            >
              Healthy Meal Prep &amp; Steamer
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-1.5">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/25 border border-emerald-400/40'
                    : isDark
                    ? 'text-neutral-300 hover:text-white hover:bg-white/10'
                    : 'text-zinc-700 hover:text-zinc-950 hover:bg-zinc-900/5'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 ${
                    isActive ? 'text-white' : isDark ? 'text-emerald-400' : 'text-emerald-600'
                  }`}
                />
                <span>{link.label}</span>
                {link.badge && (
                  <span
                    className={`flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full border font-bold ${
                      isActive
                        ? 'bg-white/20 text-white border-white/30'
                        : isDark
                        ? 'bg-amber-500/25 text-amber-300 border-amber-500/40'
                        : 'bg-amber-100 text-amber-900 border-amber-300'
                    }`}
                  >
                    {link.isPulsing && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500"></span>
                      </span>
                    )}
                    <span>{link.badge}</span>
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Desktop Right Column: Theme Toggle directly ABOVE User Account */}
        <div className="hidden sm:flex flex-col items-end justify-center gap-1 shrink-0">
          {/* Theme Switch Button (Positioned directly above user account) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            title={isDark ? 'Klik untuk beralih ke Mode Terang' : 'Klik untuk beralih ke Mode Gelap'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
              isDark
                ? 'bg-zinc-900/90 hover:bg-zinc-800 text-amber-300 border-white/15 shadow-sm'
                : 'bg-amber-50 hover:bg-amber-100/80 text-zinc-800 border-amber-300/80 shadow-xs'
            }`}
          >
            {isDark ? (
              <>
                <Moon className="w-3 h-3 text-amber-300 fill-amber-300/25" />
                <span>Gelap</span>
              </>
            ) : (
              <>
                <Sun className="w-3 h-3 text-amber-500 fill-amber-400" />
                <span>Terang</span>
              </>
            )}
            <span
              className={`ml-0.5 inline-flex items-center w-6 h-3.5 rounded-full p-0.5 transition-colors ${
                isDark ? 'bg-emerald-500/40 justify-end' : 'bg-amber-300/80 justify-start'
              }`}
            >
              <span
                className={`w-2.5 h-2.5 rounded-full shadow-xs transition-all ${
                  isDark ? 'bg-emerald-300' : 'bg-white'
                }`}
              />
            </span>
          </button>

          {/* User Account Badge / Login Link */}
          {currentUser ? (
            <div
              className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs border transition-colors ${
                isDark
                  ? 'bg-white/10 border-white/15 text-neutral-200'
                  : 'bg-zinc-900/5 border-zinc-300/80 text-zinc-800'
              }`}
            >
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold truncate max-w-[130px]">{accountName}</span>
              {isAdmin ? (
                <span className="bg-amber-400 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                  <ShieldCheck className="w-2.5 h-2.5 fill-current" />
                  <span>ADMIN</span>
                </span>
              ) : currentUser.user_metadata?.is_vip ? (
                <span className="bg-amber-400 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                  <Crown className="w-2.5 h-2.5 fill-current" />
                  <span>VIP</span>
                </span>
              ) : null}
              <button
                onClick={handleLogout}
                title="Keluar"
                className={`ml-0.5 p-0.5 rounded transition cursor-pointer ${
                  isDark ? 'text-neutral-400 hover:text-red-400' : 'text-zinc-500 hover:text-red-600'
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/"
              className={`text-xs font-semibold px-3.5 py-1 rounded-full transition ${
                isDark
                  ? 'bg-white text-zinc-900 hover:bg-neutral-100'
                  : 'bg-zinc-900 text-white hover:bg-zinc-800'
              }`}
            >
              Masuk / Daftar
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className={`md:hidden p-2 rounded-lg focus:outline-none ${
            isDark ? 'text-neutral-300 hover:text-white' : 'text-zinc-700 hover:text-zinc-950'
          }`}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div
          className={`md:hidden border-b px-4 pt-2 pb-4 space-y-1.5 animate-fadeIn ${
            isDark
              ? 'bg-zinc-950/95 border-white/10 text-white'
              : 'bg-white/95 border-zinc-200 text-zinc-900'
          }`}
        >
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium ${
                  isActive
                    ? 'bg-emerald-600 text-white'
                    : isDark
                    ? 'text-neutral-300 hover:bg-white/5'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-emerald-500'}`} />
                  <span>{link.label}</span>
                </div>
                {link.badge && (
                  <span
                    className={`flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                      isDark
                        ? 'bg-amber-500/25 text-amber-300 border-amber-500/40'
                        : 'bg-amber-100 text-amber-900 border-amber-300'
                    }`}
                  >
                    {link.isPulsing && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500"></span>
                      </span>
                    )}
                    <span>{link.badge}</span>
                  </span>
                )}
              </Link>
            );
          })}

          {/* Mobile Account Section: Theme Toggle directly ABOVE User Account */}
          <div
            className={`pt-3 mt-2 border-t space-y-2 ${
              isDark ? 'border-white/10' : 'border-zinc-200'
            }`}
          >
            {/* Theme Toggle Row (Above user account) */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                isDark
                  ? 'bg-zinc-900 text-amber-300 border-white/15'
                  : 'bg-amber-50 text-zinc-800 border-amber-300/80'
              }`}
            >
              <span className="flex items-center gap-2">
                {isDark ? (
                  <>
                    <Moon className="w-4 h-4 text-amber-300 fill-amber-300/20" />
                    <span>Tema Tampilan: Gelap</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-4 h-4 text-amber-500 fill-amber-400" />
                    <span>Tema Tampilan: Terang</span>
                  </>
                )}
              </span>
              <span
                className={`inline-flex items-center w-8 h-4.5 rounded-full p-0.5 transition-colors ${
                  isDark ? 'bg-emerald-500/40 justify-end' : 'bg-amber-300 justify-start'
                }`}
              >
                <span
                  className={`w-3.5 h-3.5 rounded-full shadow-xs ${
                    isDark ? 'bg-emerald-300' : 'bg-white'
                  }`}
                />
              </span>
            </button>

            {/* User Account Row (Below theme toggle) */}
            {currentUser ? (
              <div
                className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs border ${
                  isDark
                    ? 'bg-white/5 border-white/15 text-neutral-200'
                    : 'bg-zinc-100 border-zinc-200 text-zinc-800'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                  <span className="font-bold truncate">{accountName}</span>
                  {isAdmin ? (
                    <span className="bg-amber-400 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      ADMIN
                    </span>
                  ) : currentUser.user_metadata?.is_vip ? (
                    <span className="bg-amber-400 text-black text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      VIP
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 text-red-500 hover:text-red-400 font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            ) : (
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className={`block text-center text-xs font-semibold py-2.5 rounded-xl ${
                  isDark ? 'bg-white text-zinc-900' : 'bg-zinc-900 text-white'
                }`}
              >
                Halaman Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
