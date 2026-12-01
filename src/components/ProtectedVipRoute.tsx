import React, { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Clock, XCircle, AlertTriangle, MessageCircle, Upload, Crown, ArrowRight, RotateCw, LogOut } from 'lucide-react';
import { supabase, isStrictAdmin } from '../lib/supabaseClient';
import { UserProfile, VipPayment } from '../types/vip';

interface ProtectedVipRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  allowFree?: boolean; // e.g., for /payment where logged-in free/rejected/expired users are allowed
}

export const ProtectedVipRoute: React.FC<ProtectedVipRouteProps> = ({
  children,
  requireAdmin = false,
  allowFree = false,
}) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [authUser, setAuthUser] = useState<{ email?: string | null } | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [latestPayment, setLatestPayment] = useState<VipPayment | null>(null);
  const [maintenanceState, setMaintenanceState] = useState<{ active: boolean; message: string }>({
    active: false,
    message: 'Sistem sedang dalam pemeliharaan terjadwal. Kami akan segera kembali.',
  });

  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';

  const checkAccess = async () => {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const { data: userData } = await supabase.auth.getUser();
      const user = sessionData?.session?.user || userData?.user;

      if (!user) {
        setHasSession(false);
        setAuthUser(null);
        setLoading(false);
        return;
      }

      setHasSession(true);
      setAuthUser(user);

      // Fetch system_settings (maintenance_mode)
      try {
        const { data: settingsRows } = await supabase
          .from('system_settings')
          .select('*')
          .limit(1);
        if (settingsRows && settingsRows.length > 0) {
          const s = settingsRows[0] as any;
          setMaintenanceState({
            active: Boolean(s.maintenance_mode),
            message: s.maintenance_message || 'Sistem sedang dalam pemeliharaan terjadwal. Kami akan segera kembali.',
          });
        }
      } catch {
        // ignore if table not yet migrated
      }

      // Fetch profile from public.profiles
      let fetchedProfile: any = null;
      try {
        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        fetchedProfile = prof;
      } catch {
        // fallback below
      }

      // Fetch latest payment from vip_payments or fallback RPC get_my_vip_subscription
      let paymentObj: VipPayment | null = null;
      try {
        const { data: payments } = await supabase
          .from('vip_payments')
          .select('*')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);

        if (payments && payments.length > 0) {
          paymentObj = payments[0] as VipPayment;
        }
      } catch {
        // fallback to RPC
      }

      if (!paymentObj) {
        try {
          const { data: sub } = await supabase.rpc('get_my_vip_subscription');
          if (sub) {
            paymentObj = sub as VipPayment;
          }
        } catch {
          // ignore
        }
      }

      setLatestPayment(paymentObj);

      const meta = user.user_metadata || {};
      const effectiveRoleSource = {
        role:
          fetchedProfile?.role === 'admin' || meta?.role === 'admin'
            ? 'admin'
            : fetchedProfile?.role || 'member',
      };
      const isOfficialAdmin = isStrictAdmin(user, effectiveRoleSource);

      // Determine effective membership_status
      let status: UserProfile['membership_status'] =
        fetchedProfile?.membership_status ||
        (meta.is_vip ? 'active' : 'free');

      if (!fetchedProfile?.membership_status && paymentObj) {
        if (paymentObj.status === 'approved') status = 'active';
        else if (paymentObj.status === 'pending' || paymentObj.status === 'waiting_confirmation') status = 'pending';
        else if (paymentObj.status === 'rejected') status = 'rejected';
      }

      const expiresAt =
        fetchedProfile?.vip_expires_at ||
        (status === 'active'
          ? new Date(Date.now() + 28 * 24 * 60 * 60 * 1000).toISOString()
          : null);

      // Check expiration
      if (status === 'active' && expiresAt && new Date(expiresAt).getTime() < Date.now()) {
        status = 'expired';
      }

      const fullName =
        fetchedProfile?.full_name ||
        meta.full_name ||
        `${meta.first_name || ''} ${meta.surname || ''}`.trim() ||
        user.email?.split('@')[0] ||
        'Member VIP';

      const normalizedProfile: UserProfile = {
        id: user.id,
        full_name: fullName,
        email: fetchedProfile?.email || user.email || '',
        phone_number: fetchedProfile?.phone_number || meta.phone_number || null,
        campus_name: fetchedProfile?.campus_name || meta.campus_name || 'UNAIR Kampus B',
        faculty_lobby: fetchedProfile?.faculty_lobby || meta.faculty_lobby || 'Lobi FEB, UPN Veteran Jatim',
        member_code: fetchedProfile?.member_code || '#MHS-SBY-8821',
        membership_status: status,
        vip_plan_label: fetchedProfile?.vip_plan_label || 'Paket 50K',
        vip_activated_at: fetchedProfile?.vip_activated_at || paymentObj?.approved_at || new Date().toISOString(),
        vip_expires_at: expiresAt,
        vip_month_count: fetchedProfile?.vip_month_count || 1,
        role: isOfficialAdmin ? 'admin' : 'member',
        is_suspended: Boolean(fetchedProfile?.is_suspended),
        suspended_reason: fetchedProfile?.suspended_reason || null,
        daily_calorie_target: fetchedProfile?.daily_calorie_target || 1800,
        reminder_lunch_enabled: fetchedProfile?.reminder_lunch_enabled ?? true,
        reminder_hydration_enabled: fetchedProfile?.reminder_hydration_enabled ?? true,
        reminder_weekly_report: fetchedProfile?.reminder_weekly_report ?? true,
      };

      setProfile(normalizedProfile);
    } catch (err) {
      console.error('ProtectedVipRoute check failed:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAccess();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/auth', { replace: true });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-cream flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-stone-900 flex items-center justify-center shadow-lg mb-4">
          <div className="w-6 h-6 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm font-bold text-stone-800">Memverifikasi Akses VIP CampusFit...</p>
        <p className="text-xs text-stone-500 mt-1">Mohon tunggu sebentar</p>
      </div>
    );
  }

  // 1. Admin route protection (AdminGuard) — redirect immediately if unauthenticated or not strict admin
  if (requireAdmin) {
    if (!hasSession || !profile || !isStrictAdmin(authUser, profile)) {
      return profile?.membership_status === 'active'
        ? <Navigate to="/dashboard" replace />
        : <Navigate to="/introduction" replace />;
    }
    return <>{children}</>;
  }

  // 2. Belum login -> Redirect ke /auth
  if (!hasSession || !profile) {
    return <Navigate to="/auth" replace />;
  }

  // Admin can bypass VIP status restriction to inspect /dashboard or /payment
  if (isStrictAdmin(authUser, profile)) {
    return <>{children}</>;
  }

  // Maintenance mode check for non-admin users
  if (maintenanceState.active) {
    return (
      <div className="min-h-screen bg-[#fbf8fc] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white rounded-2xl border-2 border-[#1b1b1e] shadow-[4px_4px_0px_#1b1b1e] p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto border-2 border-[#1b1b1e]">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-[#1b1b1e] mb-2">
              Mode Maintenance Aktif
            </span>
            <h1 className="text-2xl font-extrabold text-[#1b1b1e]">Sistem Sedang Dalam Perbaikan</h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              {maintenanceState.message}
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              onClick={checkAccess}
              className="w-full bg-[#00652c] hover:bg-[#15803d] text-white font-bold text-sm py-3 px-5 rounded-xl border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              <span>Cek Status Lagi</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Suspended user check
  if (profile.is_suspended) {
    return (
      <div className="min-h-screen bg-[#fbf8fc] flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white rounded-2xl border-2 border-[#1b1b1e] shadow-[4px_4px_0px_#1b1b1e] p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-[#ffdad6] text-[#93000a] flex items-center justify-center mx-auto border-2 border-[#1b1b1e]">
            <XCircle className="w-8 h-8" />
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[#ffdad6] text-[#93000a] border border-[#1b1b1e] mb-2">
              Akun Ditangguhkan (Suspended)
            </span>
            <h1 className="text-2xl font-extrabold text-[#1b1b1e]">Akses VIP Dinonaktifkan</h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              Halo <span className="font-bold text-[#1b1b1e]">{profile.full_name}</span>, akun Anda sedang ditangguhkan oleh Admin CampusFit.
            </p>
          </div>
          <div className="bg-[#ffdad6]/50 border-2 border-[#ba1a1a] rounded-xl p-4 text-left text-xs sm:text-sm text-[#93000a]">
            <p className="font-bold mb-1">Alasan Penangguhan:</p>
            <p>{profile.suspended_reason || 'Pelanggaran ketentuan layanan member VIP Kukusyuk.'}</p>
          </div>
          <div className="space-y-2.5 pt-2">
            <a
              href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                `Halo Admin Kukusyuk, akun saya (${profile.email}) sedang ditangguhkan. Mohon bantuannya untuk klarifikasi.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-[#00652c] hover:bg-[#15803d] text-white font-bold text-sm py-3 px-5 rounded-xl border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] flex items-center justify-center gap-2 transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Hubungi Admin via WhatsApp</span>
            </a>
            <button
              onClick={handleLogout}
              className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 3. Payment route: allow free, rejected, or expired (block pending duplicate submit!)
  if (allowFree) {
    if (profile.membership_status === 'pending') {
      // Block duplicate submit -> show waiting screen
      return renderPendingScreen(profile, latestPayment, waAdminNumber, checkAccess, handleLogout);
    }
    if (profile.membership_status === 'active') {
      return <Navigate to="/dashboard" replace />;
    }
    return <>{children}</>;
  }

  // 4. Dashboard route guards by membership_status
  if (profile.membership_status === 'free') {
    return <Navigate to="/introduction" replace />;
  }

  if (profile.membership_status === 'pending') {
    return renderPendingScreen(profile, latestPayment, waAdminNumber, checkAccess, handleLogout);
  }

  if (profile.membership_status === 'rejected') {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-stone-200 shadow-xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
            <XCircle className="w-8 h-8" />
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-rose-100 text-rose-800 border border-rose-200 mb-2">
              Pembayaran Ditolak
            </span>
            <h1 className="text-2xl font-extrabold text-stone-900">Bukti Pembayaran Perlu Diperbaiki</h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              Mohon maaf Kak <span className="font-bold text-stone-900">{profile.full_name}</span>, pengajuan VIP Anda belum dapat disetujui oleh Admin.
            </p>
          </div>

          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-left text-xs sm:text-sm text-rose-900">
            <p className="font-bold text-rose-950 mb-1">Alasan Penolakan:</p>
            <p>{latestPayment?.rejection_reason || 'Bukti transfer tidak terbaca atau nominal transfer tidak sesuai.'}</p>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              onClick={() => navigate('/payment')}
              className="w-full bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm py-3.5 px-5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Upload className="w-4 h-4 text-amber-400" />
              <span>Unggah Ulang Bukti Pembayaran</span>
            </button>
            <button
              onClick={handleLogout}
              className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (profile.membership_status === 'expired') {
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-lg w-full bg-white rounded-3xl border border-stone-200 shadow-xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div>
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200 mb-2">
              Masa Aktif VIP Berakhir
            </span>
            <h1 className="text-2xl font-extrabold text-stone-900">Langganan VIP Anda Telah Berakhir</h1>
            <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
              Perpanjang membership VIP Anda untuk terus menikmati Gratis Ongkir Surabaya, Early Access Batch PO, dan Asisten AI Diet.
            </p>
          </div>
          <div className="space-y-2.5 pt-2">
            <button
              onClick={() => navigate('/payment')}
              className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-stone-950 font-extrabold text-sm py-3.5 px-5 rounded-xl shadow-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              <span>Perpanjang VIP Sekarang</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="w-full bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Akun</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active VIP
  return <>{children}</>;
};

function renderPendingScreen(
  profile: UserProfile,
  latestPayment: VipPayment | null,
  waAdminNumber: string,
  onRefresh: () => void,
  onLogout: () => void
) {
  const amountText = (latestPayment?.amount || 60000).toLocaleString('id-ID');
  const waMsg = encodeURIComponent(
    `Halo Admin Kukusyuk CampusFit, saya ${profile.full_name} (${profile.email}) sudah mengirim bukti transfer VIP sebesar Rp${amountText}. Mohon bantuannya untuk verifikasi. Terima kasih!`
  );

  return (
    <div className="min-h-screen bg-brand-cream flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-stone-200 shadow-xl p-6 sm:p-8 text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
          <Clock className="w-8 h-8 animate-pulse" />
        </div>
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-200 mb-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
            <span>Menunggu Konfirmasi Admin (Maksimal 1x24 Jam)</span>
          </span>
          <h1 className="text-2xl font-extrabold text-stone-900">Pembayaran Sedang Diverifikasi</h1>
          <p className="text-xs sm:text-sm text-stone-600 mt-2 leading-relaxed">
            Terima kasih Kak <span className="font-bold text-stone-900">{profile.full_name}</span>! Bukti transfer Anda telah diterima dan sedang dicek oleh Admin (maksimal 1x24 jam).
          </p>
        </div>

        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-4 text-xs sm:text-sm space-y-2 text-left">
          <div className="flex justify-between border-b border-stone-200 pb-2">
            <span className="text-stone-500">Nama Akun:</span>
            <span className="font-bold text-stone-900">{profile.full_name}</span>
          </div>
          <div className="flex justify-between border-b border-stone-200 pb-2">
            <span className="text-stone-500">Nominal Transfer:</span>
            <span className="font-extrabold text-emerald-700">Rp {amountText}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500">Status:</span>
            <span className="font-bold text-amber-700">Pending Verifikasi</span>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <a
            href={`https://wa.me/${waAdminNumber}?text=${waMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm py-3.5 px-4 rounded-xl shadow-md flex items-center justify-center gap-2 transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat Admin WA untuk Percepat Verifikasi</span>
          </a>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRefresh}
              className="bg-stone-100 hover:bg-stone-200 text-stone-800 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Cek Status</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="bg-stone-100 hover:bg-stone-200 text-stone-600 font-semibold text-xs py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
