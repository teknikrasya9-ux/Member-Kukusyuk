import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabase, ADMIN_EMAIL, isStrictAdmin } from '../lib/supabaseClient';

interface AdminGuardProps {
  children: React.ReactNode;
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [isVipActive, setIsVipActive] = useState(false);

  useEffect(() => {
    let mounted = true;

    const verifyAdminSession = async () => {
      setAuthLoading(true);
      setProfileLoading(true);

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const { data: userData } = await supabase.auth.getUser();
        const session = sessionData?.session;
        const user = session?.user || userData?.user;

        if (!mounted) return;

        if (!user) {
          setHasSession(false);
          setAuthLoading(false);
          setProfileLoading(false);
          return;
        }

        setHasSession(true);
        setAuthLoading(false);

        const { data: prof } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();

        if (!mounted) return;

        const effectiveProfile = {
          role:
            prof?.role === 'admin' || user.user_metadata?.role === 'admin'
              ? 'admin'
              : prof?.role || 'member',
        };

        const isAdmin =
          user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
          isStrictAdmin(user, effectiveProfile);

        setIsAuthorizedAdmin(isAdmin);
        setIsVipActive(prof?.membership_status === 'active');
      } catch (err) {
        console.error('AdminGuard verification error:', err);
        if (mounted) {
          setIsAuthorizedAdmin(false);
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
          setProfileLoading(false);
        }
      }
    };

    verifyAdminSession();

    return () => {
      mounted = false;
    };
  }, []);

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-[#fbf8fc] flex flex-col items-center justify-center p-6">
        <div className="w-12 h-12 rounded-2xl bg-[#00652c] border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] flex items-center justify-center mb-4">
          <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="text-sm font-bold text-[#1b1b1e]">Memverifikasi Sesi Administrator...</p>
        <p className="text-xs text-slate-500 mt-1">Mohon tunggu sebentar</p>
      </div>
    );
  }

  if (!hasSession) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAuthorizedAdmin) {
    return <Navigate to={isVipActive ? '/dashboard' : '/introduction'} replace />;
  }

  return <>{children}</>;
};
