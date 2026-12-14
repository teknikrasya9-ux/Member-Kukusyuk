import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Eye, EyeOff, AlertCircle, ArrowLeft, ArrowRight } from 'lucide-react';
import {
  supabase,
  ADMIN_EMAIL,
  isSupabaseConfigured,
  SUPABASE_PROJECT_URL,
} from '../lib/supabaseClient';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Auto-redirect if already logged in as official admin
  useEffect(() => {
    let mounted = true;
    const checkExistingSession = async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (mounted && data?.user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
          navigate('/admin', { replace: true });
        }
      } catch {
        // ignore
      }
    };
    checkExistingSession();
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const emailTrimmed = email.trim().toLowerCase();

    if (!emailTrimmed || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }

    setIsLoading(true);

    try {
      // 1. Authenticate directly via Supabase Auth
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      // 2. Display exact Supabase error.message if login fails
      if (authError) {
        console.error('Admin Login Error:', authError);
        setError(authError.message);
        return;
      }

      if (!data.user) {
        setError('Sesi admin gagal dibuat.');
        return;
      }

      // 3. Verify official admin email
      if (data.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        await supabase.auth.signOut();
        setError('Akses ditolak: akun ini tidak terdaftar sebagai Administrator');
        return;
      }

      // 4. Fetch public.profiles for data.user.id and ensure admin role
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();

      if (profileData?.role !== 'admin') {
        try {
          await supabase.auth.updateUser({
            data: { role: 'admin', is_vip: true, full_name: profileData?.full_name || 'Admin Kukusyuk' },
          });
          await supabase
            .from('profiles')
            .upsert({
              id: data.user.id,
              email: data.user.email,
              full_name: profileData?.full_name || 'Admin Kukusyuk',
              role: 'admin',
              membership_status: 'active',
            });
        } catch {
          // non-blocking
        }
      }

      // 5. Navigate directly to /admin
      navigate('/admin', { replace: true });
    } catch (err: any) {
      console.error('Admin Login Error:', err);
      setError(err?.message || String(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/admin`,
        },
      });
      if (oauthError) {
        console.error(oauthError);
        setError(oauthError.message);
        return;
      }
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      console.error(err);
      setError(err?.message || String(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 sm:p-6 overflow-x-hidden">
      {/* Background Image with Dark Mood Overlay */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat min-h-screen w-full"
        style={{ backgroundImage: "url('/bg-auth.jpg'), url('/images/bg-auth.jpg')" }}
      >
        <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm pointer-events-none" />
      </div>

      {/* Main Glassmorphism Card */}
      <div className="relative z-10 w-full max-w-md bg-zinc-900/80 backdrop-blur-xl border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl text-white animate-fadeIn">
        {/* Back Link */}
        <div className="mb-4">
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Halaman Member</span>
          </button>
        </div>

        {/* Header Icon & Logo */}
        <div className="text-center mb-6">
          <img
            src="/logo-kukusyuk.png"
            alt="Logo Kukusyuk"
            className="w-16 h-16 object-contain mx-auto mb-3 rounded-full shadow-lg border border-white/20"
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.src.includes('/images/logo-kukusyuk.png')) {
                target.src = '/images/logo-kukusyuk.png';
              }
            }}
          />

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 mb-2">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Portal Khusus Administrator</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Admin Sign In
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Masukkan kredensial administrator resmi Kukusyuk untuk mengelola data keanggotaan.
          </p>
        </div>

        {/* Env Warning Banner */}
        {!isSupabaseConfigured && (
          <div className="mb-4 p-4 rounded-xl bg-rose-600/25 border-2 border-rose-500 text-rose-100 text-xs font-bold flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-300 mt-0.5" />
            <span>
              Konfigurasi VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum terbaca di Vercel!
            </span>
          </div>
        )}

        {/* Error Alert Box */}
        {error && (
          <div className="mb-5 bg-red-950/80 border border-red-500/40 text-red-200 text-xs sm:text-sm rounded-xl p-3.5 flex items-start gap-2.5 shadow-md animate-shake">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <div className="flex-1">
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1">
              Email Administrator
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="Masukkan email administrator"
                required
                className="w-full bg-white/5 border border-white/15 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-500 text-sm outline-none transition"
              />
              <Mail className="w-4 h-4 text-neutral-400 absolute right-3 top-3" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1">
              Password Administrator
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Masukkan kata sandi admin"
                required
                className="w-full bg-white/5 border border-white/15 focus:border-amber-400 rounded-xl px-3.5 py-2.5 text-white placeholder-neutral-500 text-sm outline-none transition pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-neutral-400 hover:text-white transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 active:from-amber-600 active:to-amber-700 text-zinc-950 font-bold text-sm rounded-xl py-3 px-4 shadow-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-zinc-950 border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Masuk ke Dashboard Admin</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={handleGoogleAdminLogin}
              className="mt-3 w-full bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-xs rounded-xl py-2.5 px-4 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                />
              </svg>
              <span>Masuk dengan Google (Khusus Admin)</span>
            </button>
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-white/10 text-center space-y-1">
          <p className="text-[11px] text-neutral-500">
            Halaman ini diproteksi khusus tim operasional Kukusyuk: CampusFit.
          </p>
          <p className="text-[10px] font-mono text-neutral-400">
            Host:{' '}
            {SUPABASE_PROJECT_URL
              ? (() => {
                  try {
                    return new URL(SUPABASE_PROJECT_URL).hostname;
                  } catch {
                    return 'URL_INVALID';
                  }
                })()
              : 'BELUM TERSET'}
          </p>
        </div>
      </div>
    </div>
  );
};

