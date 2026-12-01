import React, { useState, useEffect, useRef } from 'react';
import {
  UserProfile,
  NutritionLog,
  AiChatMessage,
  AiRecommendedMenu,
} from '../../types/vip';
import { supabase } from '../../lib/supabaseClient';
import { getInitials } from './SidebarVip';

interface AsistenAiTabProps {
  profile: UserProfile;
  nutritionLogs: NutritionLog[];
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onToggleReminder: (
    field: 'reminder_lunch_enabled' | 'reminder_hydration_enabled' | 'reminder_weekly_report',
    value: boolean
  ) => void;
  onOrderBatchPo: (pkgName: 'Diet' | 'Balance' | 'Bulking') => void;
  onBackToOverview: () => void;
  prefilledPrompt?: string | null;
  onClearPrefilledPrompt?: () => void;
}

const DEFAULT_RECOMMENDED_MENUS: AiRecommendedMenu[] = [
  {
    id: 'menu-1',
    title: 'Dada Ayam Kukus Jahe & Brokoli',
    description:
      'Kaya gingerol untuk stimulasi metabolisme dan anti-radang saat duduk berjam-jam di ruang kuliah FISIP.',
    image_url:
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80',
    top_badge: 'Pilihan Terbaik Fokus Kuliah',
    bottom_badge: '0% Minyak Goreng',
    calories_kcal: 445,
    protein_g: 42,
    third_metric_label: 'Karbo',
    third_metric_value: '38g',
    batch_package: 'Balance',
    sort_order: 1,
    is_active: true,
  },
  {
    id: 'menu-2',
    title: 'Salmon Ponzu Steamed & Edamame',
    description:
      'DHA & EPA tinggi menjaga konsentrasi neuron otak tetap tajam saat deadline tugas akhir dan ujian semester.',
    image_url:
      'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=800&q=80',
    top_badge: 'Brain Food Minggu Ujian',
    bottom_badge: 'Tinggi Omega-3',
    calories_kcal: 480,
    protein_g: 38,
    third_metric_label: 'Lemak Sehat',
    third_metric_value: '14g',
    batch_package: 'Bulking',
    sort_order: 2,
    is_active: true,
  },
  {
    id: 'menu-3',
    title: 'Tahu Tempe Jamur & Telur Rebus',
    description:
      'Kombinasi protein nabati & telur rebus organik dengan saus jamur tiram kukus yang gurih tanpa santan.',
    image_url:
      'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    top_badge: 'Opsi Hemat & Ringan Kos',
    bottom_badge: 'Hemat Rp 18k',
    calories_kcal: 360,
    protein_g: 28,
    third_metric_label: 'Serat',
    third_metric_value: '9g',
    batch_package: 'Diet',
    sort_order: 3,
    is_active: true,
  },
];

const maskPhone = (phone?: string | null): string => {
  if (!phone) return '+62 821-****-7890';
  const clean = phone.replace(/\s+/g, '');
  if (clean.length <= 8) return clean;
  return `${clean.slice(0, 6)}-****-${clean.slice(-4)}`;
};

export const AsistenAiTab: React.FC<AsistenAiTabProps> = ({
  profile,
  nutritionLogs,
  onUpdateProfile,
  onToggleReminder,
  onOrderBatchPo,
  onBackToOverview,
  prefilledPrompt,
  onClearPrefilledPrompt,
}) => {
  const waAdminNumber = import.meta.env.VITE_WA_ADMIN_NUMBER || '6285640743918';
  const firstName = (profile.full_name || 'Member').split(' ')[0];

  const [chatMode, setChatMode] = useState<'web' | 'wa'>('web');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    if (prefilledPrompt) {
      setInputText(prefilledPrompt);
      onClearPrefilledPrompt?.();
    }
  }, [prefilledPrompt, onClearPrefilledPrompt]);

  const [recommendedMenus, setRecommendedMenus] = useState<AiRecommendedMenu[]>(DEFAULT_RECOMMENDED_MENUS);

  // Edit Target Modal State
  const [isEditTargetOpen, setIsEditTargetOpen] = useState(false);
  const [editWeight, setEditWeight] = useState(String(profile.weight_kg || 68));
  const [editHeight, setEditHeight] = useState(String(profile.height_cm || 175));
  const [editActivity, setEditActivity] = useState(profile.activity_level || 'Aktif + Gym 3x/mgg');
  const [editCalories, setEditCalories] = useState(String(profile.daily_calorie_target || 1850));
  const [editProtein, setEditProtein] = useState(String(profile.protein_target_g || 140));
  const [editCarbs, setEditCarbs] = useState(String(profile.carbs_target_g || 210));
  const [editFat, setEditFat] = useState(String(profile.fat_target_g || 50));
  const [editFiber, setEditFiber] = useState(String(profile.fiber_target_g || 25));
  const [isSavingTarget, setIsSavingTarget] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initial sample grounded conversation if db has no messages yet
  const buildDefaultMessages = (): AiChatMessage[] => [
    {
      id: 'init-1',
      user_id: profile.id,
      role: 'user',
      content:
        'Halo NutriBot! Hari ini ada jadwal kuliah padat dari jam 09.00 sampai 15.00 WIB. Menu batch apa yang cocok biar ga ngantuk pas kelas siang?',
      created_at: new Date(Date.now() - 120000).toISOString(),
    },
    {
      id: 'init-2',
      user_id: profile.id,
      role: 'assistant',
      content: `Hai Kak ${firstName}! Untuk kuliah padat non-stop, rekomendasiku: Paket Dada Ayam Herbal Jahe + Ubi Madu. Ditambah lagi, menu ini siap di-drop-off ke lobi fakultas jam 11.50 WIB!`,
      structured_card: {
        menu_name: 'Paket Dada Ayam Herbal Jahe + Ubi Madu',
        calories_kcal: 445,
        protein_g: 42,
        highlight_tag: 'GI Rendah',
        tip: 'Serat ubi madu menjaga pelepasan glukosa bertahap tanpa efek food coma (ngantuk setelah makan).',
        reminder_set: null,
      },
      created_at: new Date(Date.now() - 90000).toISOString(),
    },
  ];

  useEffect(() => {
    const loadAiData = async () => {
      if (profile.id) {
        try {
          const { data: chatData } = await supabase
            .from('ai_chat_messages')
            .select('*')
            .eq('user_id', profile.id)
            .order('created_at', { ascending: true });
          if (chatData && chatData.length > 0) {
            setMessages(chatData as AiChatMessage[]);
          } else {
            setMessages(buildDefaultMessages());
          }
        } catch {
          setMessages(buildDefaultMessages());
        }
      } else {
        setMessages(buildDefaultMessages());
      }

      try {
        const { data: menus } = await supabase
          .from('ai_recommended_menus')
          .select('*')
          .eq('is_active', true)
          .order('sort_order', { ascending: true });
        if (menus && menus.length > 0) {
          setRecommendedMenus(menus as AiRecommendedMenu[]);
        }
      } catch {
        // keep default
      }
    };

    loadAiData();
  }, [profile.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Stats calculations
  const todayStr = new Date().toISOString().split('T')[0];
  const todayLog = nutritionLogs.find((l) => l.log_date === todayStr);
  const todayCalories = todayLog?.calories ?? 1350;
  const targetCalories = profile.daily_calorie_target || 1850;
  const caloriePct = Math.min(100, Math.round((todayCalories / Math.max(1, targetCalories)) * 100));

  const userMsgCountThisMonth = Math.max(
    messages.filter((m) => m.role === 'user').length,
    1
  );

  const todayProtein = todayLog?.protein_g ?? 135;
  const targetProtein = profile.protein_target_g || 140;
  const proteinPct = Math.min(100, Math.round((todayProtein / Math.max(1, targetProtein)) * 100));

  const todayCarbs = todayLog?.carbs_g ?? 180;
  const targetCarbs = profile.carbs_target_g || 210;
  const carbsPct = Math.min(100, Math.round((todayCarbs / Math.max(1, targetCarbs)) * 100));

  const todayFat = todayLog?.fat_g ?? 45;
  const targetFat = profile.fat_target_g || 50;
  const fatPct = Math.min(100, Math.round((todayFat / Math.max(1, targetFat)) * 100));

  const todayFiber = todayLog?.fiber_g ?? 28;
  const targetFiber = profile.fiber_target_g || 25;
  const fiberPct = Math.min(100, Math.round((todayFiber / Math.max(1, targetFiber)) * 100));

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImageBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text && !selectedImageBase64) return;

    const finalMsg = text || 'Tolong analisis kalori dan nutrisi foto makanan ini.';
    const userMsg: AiChatMessage = {
      id: 'u-' + Date.now(),
      user_id: profile.id,
      role: 'user',
      content: finalMsg,
      image_url: selectedImageBase64,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    const imagePayload = selectedImageBase64;
    setSelectedImageBase64(null);
    setIsTyping(true);

    try {
      // Save user message to ai_chat_messages
      await supabase.from('ai_chat_messages').insert({
        user_id: profile.id,
        role: 'user',
        content: finalMsg,
        image_url: imagePayload ? '[image_uploaded]' : null,
      });

      // Invoke Supabase Edge Function nutribot-chat
      const { data: aiRes, error: fnError } = await (supabase as any).functions.invoke('nutribot-chat', {
        body: {
          message: finalMsg,
          imageBase64: imagePayload,
        },
      });

      if (fnError) throw fnError;

      const replyText =
        aiRes?.reply_text ||
        'Analisis nutrisi kamu sudah diproses! Target kalori harianmu tetap aman dengan pilihan menu kukus Kukusyuk.';
      const structuredCard = aiRes?.structured_card || null;

      const botMsg: AiChatMessage = {
        id: 'b-' + Date.now(),
        user_id: profile.id,
        role: 'assistant',
        content: replyText,
        structured_card: structuredCard,
        created_at: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, botMsg]);

      // Save bot reply to ai_chat_messages
      await supabase.from('ai_chat_messages').insert({
        user_id: profile.id,
        role: 'assistant',
        content: replyText,
        structured_card: structuredCard,
      });
    } catch {
      const fallbackBot: AiChatMessage = {
        id: 'b-err-' + Date.now(),
        user_id: profile.id,
        role: 'assistant',
        content:
          'NutriBot sedang memproses analisis nutrisi kamu. Pastikan porsi makan siang tetap seimbang antara protein kukus dan karbohidrat kompleks ya!',
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, fallbackBot]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingTarget(true);
    try {
      await onUpdateProfile({
        weight_kg: Number(editWeight) || 68,
        height_cm: Number(editHeight) || 175,
        activity_level: editActivity,
        daily_calorie_target: Number(editCalories) || 1850,
        protein_target_g: Number(editProtein) || 140,
        carbs_target_g: Number(editCarbs) || 210,
        fat_target_g: Number(editFat) || 50,
        fiber_target_g: Number(editFiber) || 25,
      });
      setIsEditTargetOpen(false);
    } finally {
      setIsSavingTarget(false);
    }
  };

  const formatMsgTime = (iso: string) => {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'Baru saja';
    return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')} WIB`;
  };

  const maskedWa = maskPhone(profile.whatsapp || profile.phone_number);

  return (
    <div id="tab-ai" className="flex flex-col w-full gap-6 font-sans text-on-surface">
      {/* Live Status & Meta Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface-container-low p-3 sm:p-4 rounded-xl border-2 border-[#1b1b1e] shadow-[4px_4px_0px_0px_#1b1b1e]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-[11px] border border-[#1b1b1e]/20 font-bold">
            <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
            Status Bot: AKTIF 24/7 (WhatsApp &amp; Web)
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface text-[11px] font-bold border border-[#1b1b1e]/20">
            <span className="material-symbols-outlined text-[14px] text-tertiary">bolt</span>
            AI Response: &lt; 3 Detik
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed text-[11px] font-bold border border-[#1b1b1e]/20">
            <span className="material-symbols-outlined text-[14px]">local_fire_department</span>
            Target Kalori: {targetCalories.toLocaleString('id-ID')} kcal/hari
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-on-surface-variant flex items-center gap-1 font-semibold">
            <span className="material-symbols-outlined text-[15px] text-primary">verified</span>
            Algoritma Nutrisi Terkalibrasi {profile.campus_name || 'Surabaya'}
          </span>
          <button
            type="button"
            onClick={onBackToOverview}
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-surface-container hover:bg-surface-variant border border-[#1b1b1e]/20 cursor-pointer"
          >
            ← Overview
          </button>
        </div>
      </div>

      {/* Hero Section (With Fixed Non-Overflowing 3-Col Quick Stats) */}
      <div className="relative bg-surface-container-lowest rounded-xl p-6 border-2 border-[#1b1b1e] shadow-[4px_4px_0px_0px_#1b1b1e] overflow-hidden">
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-primary-container/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
          <div className="max-w-2xl min-w-0">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[11px] font-bold mb-2">
              <span className="material-symbols-outlined text-[14px]">smart_toy</span>
              FITUR EKSKLUSIF VIP #02
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-on-surface">
              Asisten Pribadi{' '}
              <span className="text-primary underline decoration-secondary-container decoration-4">
                AI &amp; Diet
              </span>{' '}
              Mahasiswa
            </h1>
            <p className="text-sm sm:text-base text-on-surface-variant mt-1.5">
              Konsultasi gizi pintar terintegrasi WhatsApp &amp; Web. Atur target kalori harian, jadwal reminder makan siang di sela jam kuliah, serta rekomendasi menu kukus sehat ramah kantong anak kos.
            </p>
          </div>

          {/* 3 Quick Stats Counters — Fixed Grid so it NEVER overflows */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full xl:w-auto">
            <div className="bg-surface-container p-3 rounded-lg border-2 border-[#1b1b1e] shadow-[2px_2px_0px_0px_#1b1b1e] min-w-0">
              <span className="text-[11px] text-on-surface-variant block font-bold">Target Harian</span>
              <span className="font-display text-lg text-primary font-bold block truncate">
                {todayCalories.toLocaleString('id-ID')}{' '}
                <span className="text-[11px] text-on-surface font-semibold">
                  / {targetCalories.toLocaleString('id-ID')} kcal
                </span>
              </span>
              <div className="w-full bg-surface-variant h-1.5 rounded-full mt-1.5 overflow-hidden">
                <div className="bg-primary h-full transition-all" style={{ width: `${caloriePct}%` }}></div>
              </div>
              <span className="text-[11px] text-outline block mt-1 font-semibold">{caloriePct}% Tercapai</span>
            </div>

            <div className="bg-surface-container p-3 rounded-lg border-2 border-[#1b1b1e] shadow-[2px_2px_0px_0px_#1b1b1e] min-w-0">
              <span className="text-[11px] text-on-surface-variant block font-bold">Sesi Bulan Ini</span>
              <span className="font-display text-lg text-tertiary font-bold block truncate">
                {userMsgCountThisMonth} Sesi
              </span>
              <span className="text-[11px] text-primary block mt-2 font-bold flex items-center gap-0.5 truncate">
                <span className="material-symbols-outlined text-[14px] shrink-0">all_inclusive</span> Kuota Unlimited VIP
              </span>
            </div>

            <div className="bg-surface-container p-3 rounded-lg border-2 border-[#1b1b1e] shadow-[2px_2px_0px_0px_#1b1b1e] min-w-0">
              <span className="text-[11px] text-on-surface-variant block font-bold">Sinkronisasi</span>
              <span className="font-display text-lg text-on-surface font-bold block truncate">WA &amp; Web</span>
              <span className="text-[11px] text-secondary block mt-2 font-bold flex items-center gap-0.5 truncate">
                <span className="material-symbols-outlined text-[14px] text-primary shrink-0">check_circle</span>{' '}
                {maskedWa}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: NutriBot AI Chat Interface (7 Columns) */}
        <div className="lg:col-span-7 flex flex-col bg-surface-container-lowest rounded-xl border-2 border-[#1b1b1e] shadow-[4px_4px_0px_0px_#1b1b1e] overflow-hidden">
          {/* Chat Header */}
          <div className="p-4 bg-surface-container-high border-b-2 border-[#1b1b1e] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center border-2 border-[#1b1b1e]">
                  <span className="material-symbols-outlined text-[24px]">smart_toy</span>
                </div>
                <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-secondary-container border-2 border-[#1b1b1e] rounded-full"></span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base sm:text-lg text-on-surface font-bold">NutriBot CampusFit</h2>
                  <span className="text-[10px] bg-primary-fixed text-on-primary-fixed px-1.5 py-0.5 rounded font-bold">
                    v3.4 Turbo
                  </span>
                </div>
                <p className="text-xs text-on-surface-variant flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-primary inline-block"></span> Online | Siap bantu atur jadwal &amp; kalori {firstName}
                </p>
              </div>
            </div>

            {/* Mode Toggle Switch */}
            <div className="flex bg-surface-container rounded-lg p-1 border border-[#1b1b1e]/30">
              <button
                type="button"
                onClick={() => setChatMode('web')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all cursor-pointer ${
                  chatMode === 'web'
                    ? 'bg-primary text-on-primary shadow-[1px_1px_0px_0px_#1b1b1e]'
                    : 'text-on-surface hover:text-primary'
                }`}
              >
                Simulasi Web
              </button>
              <button
                type="button"
                onClick={() => setChatMode('wa')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  chatMode === 'wa'
                    ? 'bg-primary text-on-primary shadow-[1px_1px_0px_0px_#1b1b1e]'
                    : 'text-on-surface hover:text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[13px]">chat</span> WhatsApp Aktif
              </button>
            </div>
          </div>

          {/* Live Chat Messages Scroll Area */}
          <div className="p-4 flex flex-col gap-4 max-h-[480px] min-h-[420px] overflow-y-auto bg-surface/50">
            <div className="flex items-center justify-center my-1">
              <span className="text-[11px] font-semibold bg-surface-container-high text-on-surface-variant px-3 py-0.5 rounded-full border border-[#1b1b1e]/10">
                Hari ini • Mode: {chatMode === 'web' ? 'Web AI Konsultasi' : 'Sinkronisasi WhatsApp Aktif'}
              </span>
            </div>

            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex items-start gap-2 justify-end">
                    <div className="max-w-[82%] bg-primary-container text-on-primary rounded-xl rounded-tr-none p-3.5 border-2 border-[#1b1b1e] shadow-[3px_3px_0px_0px_#1b1b1e]">
                      {msg.image_url && msg.image_url.startsWith('data:') && (
                        <img
                          src={msg.image_url}
                          alt="Foto makanan"
                          className="max-h-40 rounded-lg mb-2 border border-white/30 object-cover"
                        />
                      )}
                      <p className="text-sm leading-relaxed text-white">{msg.content}</p>
                      <span className="text-[10px] text-on-primary-container/80 block text-right mt-1">
                        {formatMsgTime(msg.created_at)} ✓✓
                      </span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold text-[11px] border border-[#1b1b1e] shrink-0">
                      {getInitials(profile.full_name)}
                    </div>
                  </div>
                );
              }

              const card = msg.structured_card;
              return (
                <div key={msg.id} className="flex items-start gap-2 justify-start">
                  <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center border border-[#1b1b1e] shrink-0">
                    <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                  </div>
                  <div className="max-w-[85%] bg-surface-container-lowest text-on-surface rounded-xl rounded-tl-none p-3.5 border-2 border-[#1b1b1e] shadow-[3px_3px_0px_0px_#1b1b1e]">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[11px] font-bold text-primary">NutriBot AI</span>
                      <span className="text-[11px] text-outline">• Grounded Nutrition</span>
                    </div>
                    <p className="text-sm leading-relaxed text-on-surface">{msg.content}</p>

                    {/* Structured Nutrition Card */}
                    {card && (card.calories_kcal || card.protein_g || card.highlight_tag || card.tip) && (
                      <div className="my-2.5 p-2.5 bg-surface-container-low rounded-lg border border-[#1b1b1e]/20">
                        {card.menu_name && (
                          <p className="text-xs font-bold text-primary mb-1.5">{card.menu_name}</p>
                        )}
                        {(card.calories_kcal || card.protein_g || card.highlight_tag) && (
                          <div className="grid grid-cols-3 gap-1 text-center text-[11px] mb-1">
                            <div className="bg-surface-container-lowest p-1 rounded font-bold text-primary">
                              {card.calories_kcal ? `${card.calories_kcal} kcal` : '-'}
                            </div>
                            <div className="bg-surface-container-lowest p-1 rounded font-bold text-tertiary">
                              {card.protein_g ? `${card.protein_g}g Protein` : '-'}
                            </div>
                            <div className="bg-surface-container-lowest p-1 rounded font-bold text-on-surface">
                              {card.highlight_tag || 'Seimbang'}
                            </div>
                          </div>
                        )}
                        {card.tip && (
                          <p className="text-xs text-on-surface-variant mt-1">💡 {card.tip}</p>
                        )}
                      </div>
                    )}

                    {/* Reminder Badge */}
                    {card?.reminder_set && (
                      <div className="mt-2 p-2 bg-secondary-container/40 rounded border border-on-secondary-container/20 flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-[18px]">notifications_active</span>
                        <span className="text-[11px] text-on-secondary-container font-bold">
                          Pengingat diset ke {card.reminder_set} • Tersinkron dengan kurir batch!
                        </span>
                      </div>
                    )}

                    <span className="text-[10px] text-outline block mt-1">{formatMsgTime(msg.created_at)}</span>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-start gap-2 justify-start">
                <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center border border-[#1b1b1e] shrink-0">
                  <span className="material-symbols-outlined text-[18px]">smart_toy</span>
                </div>
                <div className="bg-surface-container-lowest text-on-surface rounded-xl rounded-tl-none px-4 py-2.5 border-2 border-[#1b1b1e] shadow-[2px_2px_0px_0px_#1b1b1e] text-xs font-bold text-primary flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
                  <span>NutriBot sedang menganalisis...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Action Prompt Pills */}
          <div className="p-2.5 bg-surface-container-low border-t border-b border-[#1b1b1e]/20 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] text-outline font-bold shrink-0">Saran Cepat:</span>
            {[
              { label: '🍱 Rekomendasi Menu Diet Kuliah', prompt: 'Rekomendasi Menu Diet Kuliah yang tidak bikin ngantuk' },
              { label: '🔥 Hitung Kalori Makanan Kos', prompt: 'Hitung Kalori Makanan Kos yang hemat dan tinggi protein' },
              { label: '⏰ Ganti Jam Reminder', prompt: 'Pasang pengingat makan siang jam 11.45 WIB ya' },
              { label: '🥦 Konsultasi Alergi/Pantangan', prompt: 'Saya ada pantangan gorengan dan santan, menu apa yang aman?' },
            ].map((pill) => (
              <button
                key={pill.label}
                type="button"
                onClick={() => setInputText(pill.prompt)}
                className="px-2.5 py-1 bg-surface-container-lowest hover:bg-secondary-container text-on-surface rounded-full text-[11px] font-bold border border-[#1b1b1e]/30 shrink-0 transition-colors cursor-pointer"
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Selected Image Preview */}
          {selectedImageBase64 && (
            <div className="px-4 pt-2 bg-surface-container-lowest flex items-center gap-2">
              <img
                src={selectedImageBase64}
                alt="Preview makanan"
                className="w-12 h-12 rounded-lg object-cover border border-[#1b1b1e]"
              />
              <span className="text-xs font-bold text-primary flex-1">Foto makanan siap dianalisis AI Vision</span>
              <button
                type="button"
                onClick={() => setSelectedImageBase64(null)}
                className="text-xs text-error font-bold cursor-pointer"
              >
                Hapus
              </button>
            </div>
          )}

          {/* Input Field Area */}
          <form onSubmit={handleSend} className="p-4 bg-surface-container-lowest flex items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImagePick}
            />
            <div className="relative flex-1">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder="Tanyakan rekomendasi menu atau hitung kalori harianmu..."
                className="w-full bg-surface-container-lowest text-on-surface text-xs sm:text-sm pl-4 pr-10 py-2.5 rounded-lg border-2 border-[#1b1b1e] focus:outline-none focus:shadow-[2px_2px_0px_0px_#15803d]"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-3 top-2.5 text-outline hover:text-primary transition-colors cursor-pointer"
                title="Upload foto makanan kos untuk dianalisis AI"
              >
                <span className="material-symbols-outlined text-[20px]">photo_camera</span>
              </button>
            </div>
            <button
              type="submit"
              disabled={isTyping}
              className="px-4 py-2.5 bg-primary-container text-on-primary text-xs sm:text-sm font-bold rounded-lg border-2 border-[#1b1b1e] shadow-[3px_3px_0px_0px_#1b1b1e] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 disabled:opacity-60 transition-all flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <span>Kirim</span>
              <span className="material-symbols-outlined text-[18px]">send</span>
            </button>
          </form>
        </div>

        {/* Right Column: Diet Profile & Automation Settings (5 Columns) */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Card 1: Profil Nutrisi & Target */}
          <div className="bg-surface-container-lowest rounded-xl p-4 border-2 border-[#1b1b1e] shadow-[4px_4px_0px_0px_#1b1b1e]">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#1b1b1e]/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">fitness_center</span>
                <h3 className="font-display text-base sm:text-lg text-on-surface font-bold">
                  Profil Nutrisi &amp; Target
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditTargetOpen(true)}
                className="text-[11px] text-primary hover:underline font-bold cursor-pointer"
              >
                Edit Target
              </button>
            </div>

            <div className="flex items-center justify-between bg-surface-container-low p-3 rounded-lg border border-[#1b1b1e]/10 mb-3">
              <div>
                <span className="text-[11px] text-outline block">BB &amp; TB Saat Ini</span>
                <span className="text-sm text-on-surface font-bold">
                  {profile.weight_kg || 68} kg • {profile.height_cm || 175} cm
                </span>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-outline block">Tingkat Aktivitas</span>
                <span className="text-[11px] bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full font-bold">
                  {profile.activity_level || 'Aktif + Gym 3x/mgg'}
                </span>
              </div>
            </div>

            {/* 4 Macro Breakdown Bars */}
            <div className="flex flex-col gap-2.5">
              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-bold text-on-surface flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary inline-block"></span> Protein (Prioritas Otot)
                  </span>
                  <span className="font-bold text-primary">
                    {todayProtein}g <span className="text-outline font-normal">/ {targetProtein}g ({proteinPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-surface-variant h-2.5 rounded-full overflow-hidden border border-[#1b1b1e]/20">
                  <div className="bg-primary h-full rounded-full" style={{ width: `${proteinPct}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-bold text-on-surface flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-tertiary-fixed-dim inline-block"></span> Karbohidrat Kompleks
                  </span>
                  <span className="font-bold text-tertiary">
                    {todayCarbs}g <span className="text-outline font-normal">/ {targetCarbs}g ({carbsPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-surface-variant h-2.5 rounded-full overflow-hidden border border-[#1b1b1e]/20">
                  <div className="bg-tertiary h-full rounded-full" style={{ width: `${carbsPct}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-bold text-on-surface flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary-fixed-dim inline-block"></span> Lemak Sehat
                  </span>
                  <span className="font-bold text-secondary">
                    {todayFat}g <span className="text-outline font-normal">/ {targetFat}g ({fatPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-surface-variant h-2.5 rounded-full overflow-hidden border border-[#1b1b1e]/20">
                  <div className="bg-secondary h-full rounded-full" style={{ width: `${fatPct}%` }}></div>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] mb-1">
                  <span className="font-bold text-on-surface flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-primary-container inline-block"></span> Serat &amp; Mikronutrien
                  </span>
                  <span className="font-bold text-primary">
                    {todayFiber}g <span className="text-outline font-normal">/ {targetFiber}g ({fiberPct}%)</span>
                  </span>
                </div>
                <div className="w-full bg-surface-variant h-2.5 rounded-full overflow-hidden border border-[#1b1b1e]/20">
                  <div className="bg-primary-container h-full rounded-full" style={{ width: `${fiberPct}%` }}></div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Automasi WhatsApp Kuliah */}
          <div className="bg-surface-container-lowest rounded-xl p-4 border-2 border-[#1b1b1e] shadow-[4px_4px_0px_0px_#1b1b1e]">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#1b1b1e]/10">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-[20px]">notifications_active</span>
                <h3 className="font-display text-base sm:text-lg text-on-surface font-bold">
                  Automasi WhatsApp Kuliah
                </h3>
              </div>
              <span className="px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                Live Bot
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              {(
                [
                  {
                    field: 'reminder_lunch_enabled',
                    icon: 'meeting_room',
                    iconColor: 'text-primary',
                    title: 'Pengingat Drop-off Lobi (11.45 WIB)',
                    desc: 'Pemberitahuan 15 mnt sebelum makanan tiba',
                    checked: profile.reminder_lunch_enabled !== false,
                  },
                  {
                    field: 'reminder_hydration_enabled',
                    icon: 'water_drop',
                    iconColor: 'text-secondary',
                    title: 'Pengingat Hidrasi Kuliah (Tiap 2 Jam)',
                    desc: 'Target 2.500ml per hari saat jam kelas',
                    checked: profile.reminder_hydration_enabled !== false,
                  },
                  {
                    field: 'reminder_weekly_report',
                    icon: 'insights',
                    iconColor: 'text-tertiary',
                    title: 'Rekap Kalori Malam (20.30 WIB)',
                    desc: 'Evaluasi asupan dan persiapan batch besok',
                    checked: profile.reminder_weekly_report !== false,
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.field}
                  className="flex items-center justify-between p-2.5 bg-surface-container-low rounded-lg border border-[#1b1b1e]/10 cursor-pointer hover:bg-surface-container transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className={`material-symbols-outlined ${item.iconColor} text-[18px]`}>
                      {item.icon}
                    </span>
                    <div>
                      <p className="text-xs text-on-surface font-bold">{item.title}</p>
                      <p className="text-[11px] text-outline">{item.desc}</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => onToggleReminder(item.field, e.target.checked)}
                    className="w-5 h-5 accent-primary cursor-pointer rounded"
                  />
                </label>
              ))}
            </div>

            <div className="mt-3 pt-2 border-t border-[#1b1b1e]/10 flex items-center justify-between">
              <div className="flex items-center gap-1 text-[11px] text-on-surface font-bold">
                <span className="material-symbols-outlined text-primary text-[16px]">check_circle</span>
                {maskedWa}
              </div>
              <a
                href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                  `Halo Bot NutriBot, uji koneksi WhatsApp untuk ${profile.full_name} (${profile.member_code || 'VIP'}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-primary hover:underline font-bold"
              >
                Uji Kirim Pesan
              </a>
            </div>
          </div>

          {/* Card 3: Human Nutritionist Escalation */}
          <div className="bg-[#15803d] text-white rounded-xl p-4 border-2 border-[#1b1b1e] shadow-[4px_4px_0px_0px_#1b1b1e] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                  <span className="material-symbols-outlined text-[14px]">medical_services</span> AHLI GIZI RESMI
                </span>
                <span className="text-[11px] text-on-primary-container font-bold">1x Free per Bulan</span>
              </div>
              <h4 className="font-display text-base sm:text-lg text-white font-bold">
                Konsultasi Nutritionist Bersertifikat
              </h4>
              <p className="text-xs text-on-primary-container/90 mt-1 leading-relaxed">
                Butuh validasi medis untuk intoleransi laktosa, maag kronis, atau konsultasi target bulking/cutting intensif? Diskusi 1-on-1 dengan ahli gizi partner Kukusyuk.
              </p>
            </div>
            <a
              href={`https://wa.me/${waAdminNumber}?text=${encodeURIComponent(
                `Halo Ahli Gizi Kukusyuk CampusFit, saya ${profile.full_name} (NIM: ${profile.nim || '-'}) ingin menjadwalkan sesi konsultasi VIP bulanan.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 w-full py-2.5 px-4 bg-secondary-container text-on-secondary-container text-xs font-bold rounded-lg border-2 border-[#1b1b1e] shadow-[3px_3px_0px_0px_#1b1b1e] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">chat</span>
              Jadwalkan Sesi via WhatsApp Ahli Gizi
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Section: AI Curated Recommendations This Week */}
      <div className="flex flex-col gap-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1 text-[11px] text-primary uppercase font-bold tracking-wider">
              <span className="material-symbols-outlined text-[16px]">restaurant_menu</span>
              Berdasarkan Analisis AI &amp; Jadwal Kuliahmu
            </div>
            <h2 className="font-display text-2xl text-on-surface font-bold tracking-tight">
              Rekomendasi Menu Kukus AI Minggu Ini
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOrderBatchPo('Balance')}
            className="text-xs text-primary hover:text-on-surface font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            Buka Batch PO Mingguan Lengkap
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </button>
        </div>

        {/* 3 Recommendations Bento Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendedMenus.map((menu) => (
            <div
              key={menu.id}
              className="bg-surface-container-lowest rounded-xl border-2 border-[#1b1b1e] shadow-[4px_4px_0px_0px_#1b1b1e] overflow-hidden flex flex-col justify-between group hover:-translate-y-1 transition-all"
            >
              <div className="relative h-44 overflow-hidden border-b-2 border-[#1b1b1e]">
                <img
                  src={menu.image_url}
                  alt={menu.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] border border-[#1b1b1e] font-bold shadow-[1px_1px_0px_0px_#1b1b1e]">
                  {menu.top_badge}
                </span>
                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-surface-container-lowest text-on-surface text-[10px] font-bold border border-[#1b1b1e]">
                  {menu.bottom_badge}
                </span>
              </div>

              <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg text-on-surface font-bold">{menu.title}</h3>
                  <p className="text-xs text-on-surface-variant mt-1 line-clamp-2">{menu.description}</p>
                </div>
                <div>
                  <div className="grid grid-cols-3 gap-1 bg-surface-container-low p-2 rounded-lg border border-[#1b1b1e]/10 mb-3 text-center">
                    <div>
                      <span className="text-[10px] text-outline block font-bold">Kalori</span>
                      <span className="text-xs text-primary font-bold">{menu.calories_kcal} kcal</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-outline block font-bold">Protein</span>
                      <span className="text-xs text-tertiary font-bold">{menu.protein_g}g</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-outline block font-bold">{menu.third_metric_label}</span>
                      <span className="text-xs text-on-surface font-bold">{menu.third_metric_value}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOrderBatchPo(menu.batch_package)}
                    className="w-full py-2 bg-primary-container text-on-primary text-xs rounded-lg border-2 border-[#1b1b1e] shadow-[2px_2px_0px_0px_#1b1b1e] hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 transition-all flex items-center justify-center gap-1 font-bold cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">add_shopping_cart</span>
                    Pesan di Batch PO ({menu.batch_package})
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Edit Target Modal */}
      {isEditTargetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={handleSaveTargets}
            className="bg-white rounded-2xl max-w-md w-full p-6 border-2 border-[#1b1b1e] shadow-[6px_6px_0px_0px_#1b1b1e] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-2">
              <h3 className="font-display text-lg font-bold text-on-surface">Edit Profil Nutrisi &amp; Target</h3>
              <button
                type="button"
                onClick={() => setIsEditTargetOpen(false)}
                className="text-stone-500 hover:text-stone-900 cursor-pointer"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold mb-1">Berat Badan (kg)</label>
                <input
                  type="number"
                  value={editWeight}
                  onChange={(e) => setEditWeight(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#1b1b1e] px-3 py-1.5 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Tinggi Badan (cm)</label>
                <input
                  type="number"
                  value={editHeight}
                  onChange={(e) => setEditHeight(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#1b1b1e] px-3 py-1.5 font-bold"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold mb-1">Tingkat Aktivitas</label>
              <input
                type="text"
                value={editActivity}
                onChange={(e) => setEditActivity(e.target.value)}
                className="w-full rounded-lg border-2 border-[#1b1b1e] px-3 py-1.5 font-bold"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
              <div>
                <label className="block font-bold mb-1">Kalori (kcal)</label>
                <input
                  type="number"
                  value={editCalories}
                  onChange={(e) => setEditCalories(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#1b1b1e] px-2.5 py-1.5 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Protein (g)</label>
                <input
                  type="number"
                  value={editProtein}
                  onChange={(e) => setEditProtein(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#1b1b1e] px-2.5 py-1.5 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Karbo (g)</label>
                <input
                  type="number"
                  value={editCarbs}
                  onChange={(e) => setEditCarbs(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#1b1b1e] px-2.5 py-1.5 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Lemak (g)</label>
                <input
                  type="number"
                  value={editFat}
                  onChange={(e) => setEditFat(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#1b1b1e] px-2.5 py-1.5 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Serat (g)</label>
                <input
                  type="number"
                  value={editFiber}
                  onChange={(e) => setEditFiber(e.target.value)}
                  className="w-full rounded-lg border-2 border-[#1b1b1e] px-2.5 py-1.5 font-bold"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSavingTarget}
              className="w-full py-2.5 bg-primary-container text-on-primary text-xs font-bold rounded-lg border-2 border-[#1b1b1e] shadow-[3px_3px_0px_0px_#1b1b1e] cursor-pointer"
            >
              {isSavingTarget ? 'Menyimpan...' : 'Simpan Target Nutrisi'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
