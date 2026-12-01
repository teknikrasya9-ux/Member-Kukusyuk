import React, { useState, useEffect, useRef } from 'react';
import { UserProfile, EbookItem, EbookResource, EbookReview } from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';

interface EbookKosTabProps {
  profile: UserProfile;
  ebook: EbookItem;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
}

const DEFAULT_RESOURCES: EbookResource[] = [
  {
    id: 'res-1',
    title: 'Cheat Sheet: Kalender Belanja Pasar Surabaya',
    subtitle: 'Keputran, Pucang & Menur • PDF 2 Hal',
    icon_name: 'calendar_month',
    storage_path: 'resources/kalender-belanja-surabaya.pdf',
    sort_order: 1,
  },
  {
    id: 'res-2',
    title: 'Template Meal Prep Planner & Stiker Loker',
    subtitle: 'Pencatat Tgl Kedaluwarsa Kulkas • PDF / Goodnotes',
    icon_name: 'checklist',
    storage_path: 'resources/meal-prep-planner.pdf',
    sort_order: 2,
  },
  {
    id: 'res-3',
    title: 'Checklist Sayur Awet 7 Hari di Kulkas Mini',
    subtitle: 'Cara simpan tanpa layu & busuk • PDF 1 Hal',
    icon_name: 'kitchen',
    storage_path: 'resources/checklist-sayur-awet.pdf',
    sort_order: 3,
  },
  {
    id: 'res-4',
    title: 'Tabel Konversi Sendok Kosan (Tanpa Timbangan)',
    subtitle: '1 Sdm = X gram protein & kalori • PDF 1 Hal',
    icon_name: 'scale',
    storage_path: 'resources/tabel-konversi-sendok.pdf',
    sort_order: 4,
  },
];

const DEFAULT_REVIEWS: EbookReview[] = [
  {
    id: 'rev-1',
    reviewer_name: 'Rizky Ardiansyah',
    campus_label: 'Kedokteran UNAIR Kampus A',
    avatar_initial: 'R',
    avatar_bg_class: 'bg-primary-fixed text-on-primary-fixed',
    quote:
      '“Bisa makan dada ayam 40g protein tiap hari tanpa boncos. Sebulan kemarin catat pengeluaran makan cuma abis Rp 750 ribu, hemat Rp 400 ribu dibanding jajan warteg luar!”',
    rating: 5,
  },
  {
    id: 'rev-2',
    reviewer_name: 'Sarah Nabila',
    campus_label: 'FIB UNAIR Kampus B',
    avatar_initial: 'S',
    avatar_bg_class: 'bg-secondary-fixed text-on-secondary-fixed',
    quote:
      '“Resep ayam kukus jahe di Bab 3 penyelamat banget pas minggu UTS. Bahan tinggal cemplung rice cooker, ditinggal mandi 15 menit langsung jadi menu sehat wangi.”',
    rating: 5,
  },
  {
    id: 'rev-3',
    reviewer_name: 'Kevin Sanjaya',
    campus_label: 'Teknik Mesin ITS Surabaya',
    avatar_initial: 'K',
    avatar_bg_class: 'bg-tertiary-fixed text-on-tertiary-fixed',
    quote:
      '“Cheat sheet pasar Keputran beneran gokil. Sekarang tahu jam datang pas pedagang obral sayur segar murah. Uang 50 ribu bisa buat meal prep 4 hari di kos Sukolilo.”',
    rating: 5,
  },
];

type ChapterKey = 'chap-3' | 'chap-1' | 'chap-2' | 'chap-4' | 'chap-5';

export const EbookKosTab: React.FC<EbookKosTabProps> = ({ profile, ebook, onShowToast }) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';
  const waGroupUrl =
    import.meta.env.VITE_WA_GROUP_URL ||
    `https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
      `Halo Admin, saya ${profile.full_name} (${profile.member_code || 'VIP'}) ingin masuk Grup Diskusi Masak Kos VIP!`
    )}`;

  const [resources, setResources] = useState<EbookResource[]>(DEFAULT_RESOURCES);
  const [reviews, setReviews] = useState<EbookReview[]>(DEFAULT_REVIEWS);

  // Download states
  const [dlState, setDlState] = useState<'idle' | 'loading' | 'done'>('idle');
  const [downloadingResId, setDownloadingResId] = useState<string | null>(null);

  // Interactive Reader Tabs
  const [activeChapter, setActiveChapter] = useState<ChapterKey>('chap-3');

  // Audio Companion State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioSignedUrl, setAudioSignedUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgressSec, setAudioProgressSec] = useState(340); // 05:40 default preview
  const audioDurationSec = 1122; // 18:42
  const [playbackRate, setPlaybackRate] = useState<1.0 | 1.2 | 1.5>(1.2);

  useEffect(() => {
    const loadEbookExtras = async () => {
      try {
        const { data: resData } = await supabase
          .from('ebook_resources')
          .select('*')
          .order('sort_order', { ascending: true });
        if (resData && resData.length > 0) {
          setResources(resData as EbookResource[]);
        }
      } catch {
        // keep defaults
      }

      try {
        const { data: revData } = await supabase.from('ebook_reviews').select('*');
        if (revData && revData.length > 0) {
          setReviews(revData as EbookReview[]);
        }
      } catch {
        // keep defaults
      }

      if (ebook.audio_storage_path) {
        try {
          const { data } = await supabase.storage
            .from('vip-ebooks')
            .createSignedUrl(ebook.audio_storage_path, 3600);
          if (data?.signedUrl) {
            setAudioSignedUrl(data.signedUrl);
          }
        } catch {
          // fallback simulation
        }
      }
    };

    loadEbookExtras();
  }, [ebook.audio_storage_path]);

  // Simulated audio progress if no real audio URL is playing
  useEffect(() => {
    if (!isPlaying) return;
    if (audioSignedUrl && audioRef.current) return;

    const timer = setInterval(() => {
      setAudioProgressSec((prev) => {
        if (prev >= audioDurationSec) {
          setIsPlaying(false);
          return 0;
        }
        return prev + Math.round(playbackRate);
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isPlaying, playbackRate, audioSignedUrl]);

  const triggerSignedDownload = async (storagePath: string, onMissingMsg: string) => {
    const { data, error } = await supabase.storage
      .from('vip-ebooks')
      .createSignedUrl(storagePath, 60);

    if (error || !data?.signedUrl) {
      onShowToast(onMissingMsg, 'info');
      return false;
    }

    const link = document.createElement('a');
    link.href = data.signedUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = storagePath.split('/').pop() || 'kukusyuk-ebook.pdf';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return true;
  };

  const handleDownloadMainEbook = async () => {
    setDlState('loading');
    try {
      const ok = await triggerSignedDownload(
        ebook.storage_path || 'hack-makanan-kos-v2.pdf',
        'File PDF sedang diperbarui admin. Silakan coba beberapa saat lagi.'
      );
      if (ok) {
        setDlState('done');
        onShowToast('E-Book PDF berhasil disiapkan untuk diunduh!', 'success');
        setTimeout(() => setDlState('idle'), 3000);
      } else {
        setDlState('idle');
      }
    } catch {
      setDlState('idle');
      onShowToast('File PDF sedang diperbarui admin.', 'info');
    }
  };

  const handleDownloadResource = async (res: EbookResource) => {
    setDownloadingResId(res.id);
    try {
      const ok = await triggerSignedDownload(
        res.storage_path,
        `File "${res.title}" sedang diperbarui admin.`
      );
      if (ok) {
        onShowToast(`Mengunduh ${res.title}...`, 'success');
      }
    } finally {
      setDownloadingResId(null);
    }
  };

  const handleDownloadBundleZip = async () => {
    await triggerSignedDownload(
      ebook.bundle_zip_path || 'bundle-hack-makanan-kos.zip',
      'File Bundle .ZIP sedang diperbarui admin.'
    );
  };

  const toggleAudioPlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    if (audioSignedUrl && audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
      if (next) {
        audioRef.current.play().catch(() => {});
      } else {
        audioRef.current.pause();
      }
    }
  };

  const cyclePlaybackRate = () => {
    const nextRate: 1.0 | 1.2 | 1.5 =
      playbackRate === 1.0 ? 1.2 : playbackRate === 1.2 ? 1.5 : 1.0;
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCopyGearCode = async () => {
    try {
      await navigator.clipboard.writeText('KUKUSVIP');
    } catch {
      // ignore
    }
    onShowToast('Kode diskon alat kos "KUKUSVIP" disalin!', 'success');
  };

  const versionLabel = ebook.version || ebook.version_label || 'v2.4';
  const pageCount = ebook.pages_count || 142;
  const ratingVal = ebook.rating || 4.9;
  const readerCount = ebook.reader_count || 1240;

  return (
    <div id="tab-ebook" className="flex flex-col w-full gap-8 font-sans text-on-surface">
      {/* Top Status Pill Strip */}
      <div className="flex flex-wrap items-center justify-between gap-y-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-highest/60 text-on-surface-variant text-xs font-bold">
            <span className="material-symbols-outlined text-[16px] text-primary">menu_book</span>
            <span>E-Book Eksklusif {versionLabel}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold">
            <span className="material-symbols-outlined text-[16px]">verified</span>
            <span>Akses Seumur Hidup (Lifetime)</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container text-on-surface text-xs font-bold">
            <span className="material-symbols-outlined text-[16px] text-secondary">cloud_download</span>
            <span>Offline Ready (PDF {ebook.file_size_label || '48 MB'})</span>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 text-[11px] font-bold text-on-surface-variant">
          <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
          <span>Sinkronisasi Cloud Aktif • Akun Terverifikasi</span>
        </div>
      </div>

      {/* Page Header & Hero Announcement */}
      <div className="relative overflow-hidden rounded-2xl bg-surface-container-lowest p-6 sm:p-8 shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b]">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-primary/5 blur-3xl pointer-events-none"></div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex flex-col gap-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-inverse-surface text-inverse-on-surface text-[11px] font-bold uppercase tracking-wider">
                FITUR EKSKLUSIF VIP #05
              </span>
              <span className="px-2.5 py-1 rounded-md bg-primary-fixed text-on-primary-fixed text-[11px] font-bold">
                E-Book &amp; Panduan Meal Prep Mandiri
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface tracking-tight">
              Hack Makanan Kos: Resep Kukus &amp; Rice Cooker Anti-Ribet
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              Buku panduan lengkap 65+ resep makanan sehat tinggi protein &amp; hemat kantong untuk mahasiswa. Cukup modal rice cooker kos dan mini steamer listrik tanpa kompor gas.
            </p>
          </div>

          {/* 3 Quick Action Buttons */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={handleDownloadMainEbook}
              disabled={dlState === 'loading'}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary-container text-on-primary text-xs sm:text-sm font-bold shadow-[3px_3px_0_0_#18181b] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform cursor-pointer"
            >
              <span className={`material-symbols-outlined text-[20px] ${dlState === 'loading' ? 'animate-spin' : ''}`}>
                {dlState === 'loading' ? 'refresh' : dlState === 'done' ? 'check_circle' : 'download'}
              </span>
              <span>
                {dlState === 'loading'
                  ? 'Menyiapkan Berkas...'
                  : dlState === 'done'
                  ? 'Unduhan Selesai ✓'
                  : `Unduh E-Book (PDF ${ebook.file_size_label || '48 MB'})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => document.getElementById('interactive-reader')?.scrollIntoView({ behavior: 'smooth' })}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-surface-container-lowest text-on-surface text-xs sm:text-sm font-bold border-2 border-[#18181b] shadow-[3px_3px_0_0_#18181b] hover:bg-surface-container-low transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">auto_stories</span>
              <span>Buka Interactive Reader</span>
            </button>

            <button
              type="button"
              onClick={() => {
                document.getElementById('audio-companion')?.scrollIntoView({ behavior: 'smooth' });
                if (!isPlaying) toggleAudioPlay();
              }}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-xs font-bold border border-[#18181b] shadow-[2px_2px_0_0_#18181b] hover:opacity-95 transition-opacity cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">headphones</span>
              <span>Dengar Audio Companion (18 Mnt)</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Stat Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[3px_3px_0_0_#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Variasi Hidangan
            </span>
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[20px]">soup_kitchen</span>
            </div>
          </div>
          <div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-primary">65+ Menu</div>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Sarapan Cepat, Menu Ngerjain Skripsi, &amp; High-Protein Hemat
            </p>
          </div>
          <div className="pt-1 text-primary text-[11px] font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">bolt</span>
            <span>Teruji di 12 Tipe Rice Cooker</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[3px_3px_0_0_#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Estimasi Anggaran
            </span>
            <div className="w-8 h-8 rounded-lg bg-secondary/10 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[20px]">payments</span>
            </div>
          </div>
          <div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-on-surface">Rp 8K - 15K</div>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Belanja pasar tradisional Keputran &amp; Pucang Surabaya
            </p>
          </div>
          <div className="pt-1 text-secondary text-[11px] font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">savings</span>
            <span>Hemat s/d Rp 600.000 / bln</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[3px_3px_0_0_#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Durasi Masak
            </span>
            <div className="w-8 h-8 rounded-lg bg-tertiary-container/10 flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[20px]">timer</span>
            </div>
          </div>
          <div>
            <div className="font-display text-2xl sm:text-3xl font-bold text-on-surface">&lt; 15 Menit</div>
            <p className="text-xs text-on-surface-variant mt-0.5">
              One-pot rice cooker &amp; teknik kukus tumpuk simultan
            </p>
          </div>
          <div className="pt-1 text-on-surface text-[11px] font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">power</span>
            <span>Hemat daya kos (300-400W)</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[3px_3px_0_0_#18181b] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
              Rating Mahasiswa
            </span>
            <div className="w-8 h-8 rounded-lg bg-secondary-fixed flex items-center justify-center text-on-secondary-fixed">
              <span className="material-symbols-outlined text-[20px]">star</span>
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-2xl sm:text-3xl font-bold text-on-surface">{ratingVal}</span>
              <span className="text-xs font-bold text-on-surface-variant">/ 5.0</span>
            </div>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Validasi dari {readerCount.toLocaleString('id-ID')}+ pembaca mahasiswa UNAIR, ITS, &amp; UB
            </p>
          </div>
          <div className="pt-1 text-secondary text-[11px] font-bold flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">thumb_up</span>
            <span>98% Rekomendasi Teman Kos</span>
          </div>
        </div>
      </div>

      {/* Main 2-Column Section (7 cols Left / 5 cols Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {/* 1. E-Book Showcase Card */}
          <div className="p-5 sm:p-6 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[4px_4px_0_0_#18181b] flex flex-col sm:flex-row gap-5 items-center">
            <div className="w-44 sm:w-52 flex-shrink-0 relative">
              <div className="rounded-xl overflow-hidden shadow-[4px_4px_0_0_#18181b] border-2 border-[#18181b] bg-surface-container-low aspect-[3/4] flex items-center justify-center">
                <img src={ebook.cover_url} alt={ebook.title} className="w-full h-full object-cover" />
              </div>
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-surface-container-lowest/90 text-[11px] font-bold text-primary shadow-sm backdrop-blur-sm">
                Edisi Surabaya
              </div>
            </div>

            <div className="flex flex-col gap-2 justify-center text-center sm:text-left">
              <div className="inline-flex self-center sm:self-start items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                <span className="material-symbols-outlined text-[14px]">local_fire_department</span>
                <span>Update Terbaru: Menu Akhir Bulan</span>
              </div>
              <h2 className="font-display text-xl font-bold text-on-surface">
                Hack Makanan Kos: Panduan Resep Sehat
              </h2>
              <p className="text-xs sm:text-sm text-on-surface-variant">
                Ditulis oleh <strong>{ebook.author_name || 'Aluna Pratama, S.Gz'}</strong> (
                {ebook.author_bio || 'Alumni Gizi Kesehatan & Eks-Anak Kos Dharmawangsa'}). Dilengkapi kalkulator takaran gramatur sendok makan.
              </p>
              <div className="grid grid-cols-2 gap-2 mt-2 bg-surface-container-low/80 p-3 rounded-xl text-left">
                <div>
                  <span className="block text-[10px] font-bold text-on-surface-variant uppercase">Format File</span>
                  <span className="text-xs font-bold text-on-surface">{ebook.format_label || 'PDF Interaktif + EPUB'}</span>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-on-surface-variant uppercase">Jumlah Halaman</span>
                  <span className="text-xs font-bold text-on-surface">{pageCount} Halaman Full Color</span>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Interactive Sample Chapter Reader */}
          <div
            id="interactive-reader"
            className="rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[4px_4px_0_0_#18181b] overflow-hidden flex flex-col"
          >
            <div className="p-4 bg-surface-container-low flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-[22px]">chrome_reader_mode</span>
                  <span className="font-display text-lg font-bold text-on-surface">
                    Cuplikan Buku &amp; Resep Praktis
                  </span>
                </div>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-surface-container text-on-surface-variant">
                  Pratinjau VIP
                </span>
              </div>

              {/* 5 Chapter Tabs */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(
                  [
                    { key: 'chap-3', label: 'Bab 3: 15 Resep Dada Ayam' },
                    { key: 'chap-1', label: 'Bab 1: Peralatan Wajib Kos' },
                    { key: 'chap-2', label: 'Bab 2: Meal Prep 1 Jam' },
                    { key: 'chap-4', label: 'Bab 4: Sambal Kukus' },
                    { key: 'chap-5', label: 'Bab 5: Belanja Pasar' },
                  ] as const
                ).map((ch) => {
                  const isAct = activeChapter === ch.key;
                  return (
                    <button
                      key={ch.key}
                      type="button"
                      onClick={() => setActiveChapter(ch.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shadow-[2px_2px_0_0_#18181b] transition-colors cursor-pointer ${
                        isAct
                          ? 'bg-primary-container text-on-primary'
                          : 'bg-surface-container-lowest text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {ch.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Chapter Content */}
            <div className="p-5 sm:p-6">
              {activeChapter === 'chap-3' && (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-[#18181b]/20 shadow-[2px_2px_0_0_#18181b] flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider text-primary font-bold">
                        Resep Pilihan Mahasiswa #07
                      </span>
                      <h3 className="font-display text-lg font-bold text-on-surface">
                        Ayam Kukus Bawang Putih Jahe Rice Cooker
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 text-primary text-xs font-bold">
                      <span className="material-symbols-outlined text-[18px]">verified</span>
                      <span>Kategori: Anti-Ribet</span>
                    </div>
                  </div>

                  {/* 4 Metric Badges */}
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface text-[11px] font-bold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">timer</span> 12 Menit Masak
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">paid</span> Rp 9.500 / porsi
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-bold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">fitness_center</span> Protein 38g
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant text-[11px] font-bold flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">local_fire_department</span> 390 kkal
                    </span>
                  </div>

                  {/* Ingredients & Steps Split */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface-container-low/50 p-3.5 rounded-xl">
                    <div className="flex flex-col gap-1.5">
                      <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-primary">shopping_basket</span>
                        Bahan Hemat Kos:
                      </h4>
                      <ul className="text-xs sm:text-sm text-on-surface-variant flex flex-col gap-1">
                        <li className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                          <span>180g Dada ayam potong fillet</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                          <span>3 siung bawang putih (geprek halus)</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                          <span>1 ruas jahe iris tipis &amp; daun bawang sisa</span>
                        </li>
                        <li className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                          <span>1 sdm kecap asin + 1/2 sdt minyak wijen</span>
                        </li>
                      </ul>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px] text-secondary">outdoor_grill</span>
                        3 Langkah Mudah:
                      </h4>
                      <ol className="text-xs sm:text-sm text-on-surface-variant flex flex-col gap-1.5 list-decimal pl-4">
                        <li>Marinasi ayam dengan kecap, jahe, &amp; bawang selama 5 menit di mangkok stainless kos.</li>
                        <li>Masukkan mangkok ke tray kukusan di atas nasi yang sedang dimasak di rice cooker.</li>
                        <li>
                          Pencet mode <strong>Cook</strong>, tunggu 12-14 menit sampai nasi &amp; ayam matang barengan!
                        </li>
                      </ol>
                    </div>
                  </div>

                  {/* Pro Tip Box */}
                  <div className="p-3 rounded-xl bg-secondary-fixed/30 flex items-start gap-2.5">
                    <span className="material-symbols-outlined text-primary text-[20px] flex-shrink-0 mt-0.5">
                      tips_and_updates
                    </span>
                    <div className="text-xs sm:text-sm text-on-surface">
                      <strong className="font-bold">Hack Mahasiswa Pro:</strong> Taruh brokoli atau buncis di wadah kukusan atas pada menit ke-8 agar tetap renyah, warna hijau segar, dan vitamin C tidak rusak karena overcook!
                    </div>
                  </div>
                </div>
              )}

              {activeChapter === 'chap-1' && (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-[#18181b]/20 shadow-[2px_2px_0_0_#18181b] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-on-surface">
                      Bab 1: Peralatan Wajib &amp; Setup Dapur Kos 1x1 Meter
                    </h3>
                    <span className="px-2.5 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-bold">
                      Budget Setup &lt; Rp 250K
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Kamu tidak perlu kompor gas portable atau wajan teflon mahal. Kunci bertahan hidup sehat di kos cukup 3 alat:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-lg bg-surface-container-low">
                      <span className="text-xs font-bold text-on-surface block">1. Rice Cooker 0.8L - 1.2L</span>
                      <span className="text-xs text-on-surface-variant">
                        Pastikan sudah ada baki pengukus plastik BPA Free bawaan pabrik.
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-surface-container-low">
                      <span className="text-xs font-bold text-on-surface block">2. Pisau Stainless &amp; Talenan</span>
                      <span className="text-xs text-on-surface-variant">
                        Cukup ukuran medium yang mudah dicuci di wastafel kamar mandi.
                      </span>
                    </div>
                    <div className="p-3 rounded-lg bg-surface-container-low">
                      <span className="text-xs font-bold text-on-surface block">3. Mangkok Stainless 16cm</span>
                      <span className="text-xs text-on-surface-variant">
                        Konduktor panas tercepat untuk mengukus daging di atas nasi.
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {activeChapter === 'chap-2' && (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-[#18181b]/20 shadow-[2px_2px_0_0_#18181b] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-on-surface">
                      Bab 2: Meal Prep Hari Minggu (1 Jam untuk 5 Hari Kuliah)
                    </h3>
                    <span className="px-2.5 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold">
                      Hemat Waktu UTS
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Rahasia tidak malas makan sehat: potong dan bumbui protein di hari Minggu sore. Simpan dalam wadah tertutup per porsi. Hari Senin-Jumat tinggal taruh di rice cooker saat bangun tidur!
                  </p>
                  <div className="p-3 rounded-xl bg-surface-container-low flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-on-surface">
                      Alur: Belanja (20 Mnt) → Cuci Potong (25 Mnt) → Marinasi (15 Mnt)
                    </span>
                    <span className="text-primary font-bold">Total: 60 Mnt Bersih</span>
                  </div>
                </div>
              )}

              {activeChapter === 'chap-4' && (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-[#18181b]/20 shadow-[2px_2px_0_0_#18181b] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-on-surface">
                      Bab 4: Sambal Kukus Nusantara Bebas Minyak Jahat
                    </h3>
                    <span className="px-2.5 py-1 rounded-full bg-primary-container text-on-primary text-[11px] font-bold">
                      0g Minyak Tambahan
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Makan diet tanpa sambal itu hambar bagi lidah Indonesia. Di bab ini ada 6 formula sambal kukus: Sambal Korek Kukus, Sambal Matah Steam, Sambal Tomat Rampai, hingga Sambal Dabu-Dabu Surabaya.
                  </p>
                </div>
              )}

              {activeChapter === 'chap-5' && (
                <div className="p-4 rounded-xl bg-surface-container-lowest border border-[#18181b]/20 shadow-[2px_2px_0_0_#18181b] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-on-surface">
                      Bab 5: Panduan Tawar Menawar &amp; Waktu Terbaik Pasar Tradisional
                    </h3>
                    <span className="px-2.5 py-1 rounded-full bg-surface-container-high text-on-surface text-[11px] font-bold">
                      Spesial Surabaya
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant">
                    Trik belanja di Pasar Keputran (Jam 05.00 - 06.30 WIB) untuk dapat potongan dada ayam segar tanpa tulang langsung dari peternak lokal dengan selisih harga Rp 7.000/kg lebih murah dari supermarket.
                  </p>
                </div>
              )}
            </div>

            {/* 3. Audio Companion Player Widget */}
            <div
              id="audio-companion"
              className="p-4 bg-surface-container flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-[#18181b]/15"
            >
              {audioSignedUrl && (
                <audio
                  ref={audioRef}
                  src={audioSignedUrl}
                  onTimeUpdate={() => {
                    if (audioRef.current) {
                      setAudioProgressSec(Math.floor(audioRef.current.currentTime));
                    }
                  }}
                  onEnded={() => setIsPlaying(false)}
                />
              )}
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={toggleAudioPlay}
                  className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[2px_2px_0_0_#18181b] hover:scale-105 active:scale-95 transition-transform flex-shrink-0 cursor-pointer"
                  aria-label="Play or Pause Audio Companion"
                >
                  <span className="material-symbols-outlined text-[22px]">
                    {isPlaying ? 'pause' : 'play_arrow'}
                  </span>
                </button>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-on-surface truncate">
                    Audio Companion • Bab 2: Trik Belanja Mentah
                  </span>
                  <span className="text-[11px] text-on-surface-variant">
                    Dengarkan saat jalan kaki ke kampus (18:42)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                <div className="w-32 h-2 rounded-full bg-surface-container-highest overflow-hidden relative">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((audioProgressSec / audioDurationSec) * 100))}%` }}
                  ></div>
                </div>
                <span className="text-[11px] font-bold text-on-surface-variant font-mono">
                  {formatTime(audioProgressSec)} / {formatTime(audioDurationSec)}
                </span>
                <button
                  type="button"
                  onClick={cyclePlaybackRate}
                  className="px-2 py-0.5 rounded bg-surface-container-lowest text-on-surface text-[11px] font-bold shadow-[1px_1px_0_0_#18181b] cursor-pointer"
                >
                  {playbackRate.toFixed(1)}x
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          {/* 1. Modul & Template PDF (ebook_resources) */}
          <div className="p-5 sm:p-6 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[4px_4px_0_0_#18181b] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[24px]">folder_zip</span>
                <h3 className="font-display text-lg font-bold text-on-surface">Modul &amp; Template PDF</h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                Printable
              </span>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant -mt-2">
              Kompatibel dengan aplikasi GoodNotes, Notability, atau dicetak di fotokopi kampus.
            </p>

            <div className="flex flex-col gap-2.5">
              {resources.map((res) => (
                <div
                  key={res.id}
                  className="p-3 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors flex items-center justify-between gap-2.5 shadow-[2px_2px_0_0_#18181b] border border-[#18181b]/20"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary flex-shrink-0">
                      <span className="material-symbols-outlined text-[20px]">{res.icon_name || 'description'}</span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-bold text-on-surface truncate">{res.title}</span>
                      <span className="text-[11px] text-on-surface-variant truncate">{res.subtitle}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDownloadResource(res)}
                    disabled={downloadingResId === res.id}
                    className="p-2 rounded-lg bg-surface-container-lowest text-primary hover:bg-primary hover:text-on-primary transition-colors shadow-[1px_1px_0_0_#18181b] cursor-pointer"
                    title={`Unduh ${res.title}`}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {downloadingResId === res.id ? 'refresh' : 'download'}
                    </span>
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleDownloadBundleZip}
              className="w-full py-2.5 rounded-xl bg-surface-container text-on-surface text-xs font-bold hover:bg-surface-container-high transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">download_for_offline</span>
              <span>Download Semua File (Bundle .ZIP 84 MB)</span>
            </button>
          </div>

          {/* 2. Peralatan Rendah Daya */}
          <div className="p-5 sm:p-6 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[4px_4px_0_0_#18181b] flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[24px]">electric_bolt</span>
                <h3 className="font-display text-lg font-bold text-on-surface">Peralatan Rendah Daya</h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-primary-fixed text-on-primary-fixed text-[10px] font-bold">
                Diskon VIP 20%
              </span>
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant -mt-2">
              Rekomendasi alat masak hemat listrik kos (450 - 900 VA) anti jeglek / korslet.
            </p>

            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low">
                <div className="w-12 h-12 rounded-lg bg-surface-container-lowest flex items-center justify-center text-primary flex-shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[26px]">skillet</span>
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-bold text-on-surface">Mini Steamer Elektrik 300 Watt</span>
                  <span className="text-[11px] text-on-surface-variant">Rp 129.000 (Partner Resmi Shopee)</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyGearCode}
                  className="text-[11px] text-primary font-bold hover:underline whitespace-nowrap cursor-pointer"
                >
                  KODE: KUKUSVIP
                </button>
              </div>

              <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-container-low">
                <div className="w-12 h-12 rounded-lg bg-surface-container-lowest flex items-center justify-center text-secondary flex-shrink-0 shadow-sm">
                  <span className="material-symbols-outlined text-[26px]">lunch_dining</span>
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-xs font-bold text-on-surface">Kontainer Kaca 3-Kompartemen</span>
                  <span className="text-[11px] text-on-surface-variant">Tahan panas kukusan &amp; microwave</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyGearCode}
                  className="text-[11px] text-primary font-bold hover:underline whitespace-nowrap cursor-pointer"
                >
                  KODE: KUKUSVIP
                </button>
              </div>
            </div>
          </div>

          {/* 3. Tanya Ahli Gizi Mahasiswa (Dark Card) */}
          <div className="p-5 sm:p-6 rounded-2xl bg-inverse-surface text-inverse-on-surface border-2 border-[#18181b] shadow-[4px_4px_0_0_#18181b] flex flex-col gap-3 relative overflow-hidden">
            <div className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-secondary-container/10 blur-xl"></div>
            <div className="flex items-center gap-2 relative z-10">
              <span className="material-symbols-outlined text-secondary-fixed text-[24px]">forum</span>
              <h3 className="font-display text-lg font-bold text-white">Tanya Ahli Gizi Mahasiswa</h3>
            </div>
            <p className="text-xs sm:text-sm text-surface-dim relative z-10">
              Bingung cara substitusi bahan atau rice cooker kamu cuma ada 1 tombol? Tanyakan ke tim chef &amp; nutritionist Kukusyuk di thread eksklusif WhatsApp.
            </p>
            <a
              href={waGroupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 w-full py-3 rounded-xl bg-secondary-fixed text-on-secondary-fixed text-xs font-bold border border-[#18181b] shadow-[3px_3px_0_0_#18181b] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform flex items-center justify-center gap-2 relative z-10"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              <span>Buka Grup Diskusi Masak Kos {profile.campus_name || 'Surabaya'}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Section: Reviews & License */}
      <div className="flex flex-col gap-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-on-surface">Ulasan &amp; Bukti Nyata Anak Kos</h2>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Cerita mahasiswa Surabaya yang berhasil menjaga gizi tanpa bikin kantong jebol.
            </p>
          </div>
          <div className="flex items-center gap-1 text-primary text-xs font-bold">
            <span className="material-symbols-outlined text-[18px]">verified_user</span>
            <span>100% Terverifikasi Member CampusFit</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-2xl bg-surface-container-lowest border-2 border-[#18181b] shadow-[3px_3px_0_0_#18181b] flex flex-col justify-between gap-3"
            >
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-0.5 text-primary">
                  {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                    <span key={i} className="material-symbols-outlined text-[18px]">
                      star
                    </span>
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-on-surface italic">{rev.quote}</p>
              </div>
              <div className="flex items-center gap-3 pt-1">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-display font-bold ${
                    rev.avatar_bg_class || 'bg-primary-fixed text-on-primary-fixed'
                  }`}
                >
                  {rev.avatar_initial}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-on-surface">{rev.reviewer_name}</span>
                  <span className="text-[11px] text-on-surface-variant">{rev.campus_label}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Copyright / Legal Notice Banner */}
      <div className="rounded-xl bg-surface-container-low p-4 text-center flex flex-col sm:flex-row items-center justify-between gap-2 border border-[#18181b]/30 shadow-[2px_2px_0_0_#18181b]">
        <div className="flex items-center gap-2 text-on-surface-variant text-xs text-left">
          <span className="material-symbols-outlined text-[18px] shrink-0">lock</span>
          <span>
            Semua materi dan resep dilindungi hak cipta eksklusif untuk member VIP Kukusyuk CampusFit. Dilarang memperjualbelikan atau menyebarluaskan kembali tanpa izin tertulis.
          </span>
        </div>
        <span className="text-[11px] font-bold text-outline flex-shrink-0 font-mono">
          ID Lisensi: VIP-{(profile.member_code || 'MHS-SBY-8821').replace('#', '')}
        </span>
      </div>
    </div>
  );
};
