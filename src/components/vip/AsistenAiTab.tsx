import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowUp,
  Bot,
  Flame,
  ImagePlus,
  Menu,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import { UserProfile, NutritionLog, AiChatMessage } from '../../types/vip';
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
  onOpenMobileMenu?: () => void;
  prefilledPrompt?: string | null;
  onClearPrefilledPrompt?: () => void;
}

const STARTER_PROMPTS = [
  {
    title: 'Rekomendasi Menu Kuliah',
    subtitle: 'Menu siang tinggi protein yang tidak bikin ngantuk di kelas',
    prompt:
      'Halo NutriBot! Hari ini jadwal kuliahku padat dari pagi sampai sore. Rekomendasikan menu kukus sehat yang tinggi protein dan tidak bikin ngantuk saat kelas siang.',
  },
  {
    title: 'Susun Meal Plan Anak Kos',
    subtitle: 'Rencana makan harian hemat & seimbang sesuai target kaloriku',
    prompt:
      'Bantu susunkan rencana makan sehat sehari penuh untuk mahasiswa kos sesuai target kalori harianku.',
  },
  {
    title: 'Hitung Kalori & Makro',
    subtitle: 'Cek estimasi kalori, protein, dan serat makanan harianmu',
    prompt:
      'Berapa estimasi kalori dan protein dari seporsi dada ayam kukus jahe, nasi merah setengah porsi, dan sayur brokoli?',
  },
  {
    title: 'Konsultasi Pantangan / Diet',
    subtitle: 'Alternatif menu tanpa minyak goreng, santan, atau alergen',
    prompt:
      'Saya sedang mengurangi gorengan dan santan untuk defisit kalori. Menu apa saja yang paling aman dan mengenyangkan?',
  },
];

export const AsistenAiTab: React.FC<AsistenAiTabProps> = ({
  profile,
  nutritionLogs,
  onUpdateProfile,
  onToggleReminder,
  onOrderBatchPo,
  onBackToOverview,
  onOpenMobileMenu,
  prefilledPrompt,
  onClearPrefilledPrompt,
}) => {
  const firstName = (profile.full_name || 'Member').split(' ')[0];

  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedImageBase64, setSelectedImageBase64] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);

  // Settings Drawer / Modal (Target Nutrisi & Pengingat WA)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editWeight, setEditWeight] = useState(String(profile.weight_kg || 68));
  const [editHeight, setEditHeight] = useState(String(profile.height_cm || 175));
  const [editActivity, setEditActivity] = useState(profile.activity_level || 'Aktif Kuliah');
  const [editCalories, setEditCalories] = useState(String(profile.daily_calorie_target || 1850));
  const [editProtein, setEditProtein] = useState(String(profile.protein_target_g || 140));
  const [editCarbs, setEditCarbs] = useState(String(profile.carbs_target_g || 210));
  const [editFat, setEditFat] = useState(String(profile.fat_target_g || 50));
  const [editFiber, setEditFiber] = useState(String(profile.fiber_target_g || 25));
  const [isSavingTarget, setIsSavingTarget] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (prefilledPrompt) {
      setInputText(prefilledPrompt);
      onClearPrefilledPrompt?.();
      setTimeout(() => textareaRef.current?.focus(), 80);
    }
  }, [prefilledPrompt, onClearPrefilledPrompt]);

  // Load saved conversation from Supabase (empty welcome screen if none)
  useEffect(() => {
    const loadChatHistory = async () => {
      if (!profile.id) return;
      try {
        const { data: chatData } = await supabase
          .from('ai_chat_messages')
          .select('*')
          .eq('user_id', profile.id)
          .order('created_at', { ascending: true });
        if (chatData && chatData.length > 0) {
          setMessages(chatData as AiChatMessage[]);
        }
      } catch {
        // start with clean welcome screen
      }
    };
    loadChatHistory();
  }, [profile.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Auto-resize textarea height like ChatGPT
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [inputText]);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayLog = nutritionLogs.find((l) => l.log_date === todayStr);
  const todayCalories = todayLog?.calories ?? 0;
  const targetCalories = profile.daily_calorie_target || 1850;

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImageBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sendMessage = async (overridePrompt?: string) => {
    const text = (overridePrompt !== undefined ? overridePrompt : inputText).trim();
    if ((!text && !selectedImageBase64) || isTyping) return;

    const finalMsg = text || 'Tolong analisis estimasi kalori dan nutrisi dari foto makanan ini.';
    const imagePayload = selectedImageBase64;

    const userMsg: AiChatMessage = {
      id: 'u-' + Date.now(),
      user_id: profile.id,
      role: 'user',
      content: finalMsg,
      image_url: imagePayload,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (overridePrompt === undefined) {
      setInputText('');
    }
    setSelectedImageBase64(null);
    setIsTyping(true);

    try {
      if (profile.id) {
        await supabase.from('ai_chat_messages').insert({
          user_id: profile.id,
          role: 'user',
          content: finalMsg,
          image_url: imagePayload ? '[image_uploaded]' : null,
        });
      }

      const { data: aiRes, error: fnError } = await (supabase as any).functions.invoke(
        'nutribot-chat',
        {
          body: {
            message: finalMsg,
            imageBase64: imagePayload,
          },
        }
      );

      if (fnError) throw fnError;

      const replyText =
        aiRes?.reply_text ||
        'Analisis nutrisi kamu sudah diproses! Pastikan kombinasi protein kukus dan serat sayur tetap seimbang sesuai target kalori harianmu.';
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

      if (profile.id) {
        await supabase.from('ai_chat_messages').insert({
          user_id: profile.id,
          role: 'assistant',
          content: replyText,
          structured_card: structuredCard,
        });
      }
    } catch {
      const fallbackBot: AiChatMessage = {
        id: 'b-err-' + Date.now(),
        user_id: profile.id,
        role: 'assistant',
        content:
          'Maaf, koneksi ke server NutriBot sedang sibuk. Untuk menjaga energi selama kuliah, utamakan sumber protein kukus rendah minyak (seperti dada ayam herbal atau ikan dori/salmon) dengan karbohidrat kompleks ya!',
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, fallbackBot]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleNewChat = async () => {
    setMessages([]);
    setInputText('');
    setSelectedImageBase64(null);
    if (profile.id) {
      try {
        await supabase.from('ai_chat_messages').delete().eq('user_id', profile.id);
      } catch {
        // ignore
      }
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
      setIsSettingsOpen(false);
    } finally {
      setIsSavingTarget(false);
    }
  };

  const canSend = Boolean((inputText.trim() || selectedImageBase64) && !isTyping);

  return (
    <div
      id="tab-ai"
      className="flex flex-col w-full h-[calc(100vh-1.5rem)] sm:h-[calc(100vh-2rem)] bg-[#171717] text-zinc-100 rounded-2xl border border-zinc-800 shadow-2xl overflow-hidden font-sans"
    >
      {/* Top ChatGPT-Style Minimal Header */}
      <header className="h-14 px-3 sm:px-5 border-b border-white/10 bg-[#171717]/95 backdrop-blur-md flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden w-9 h-9 rounded-xl bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-200 cursor-pointer shrink-0"
              aria-label="Buka Menu"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-zinc-800/80 transition-colors">
            <div className="w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold text-sm text-zinc-100 truncate">NutriBot CampusFit</span>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              AI Gizi
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-800/90 hover:bg-zinc-700 border border-white/10 text-[11px] text-zinc-300 transition-colors cursor-pointer"
            title="Klik untuk ubah target kalori harian"
          >
            <Flame className="w-3 h-3 text-amber-400" />
            <span>
              {todayCalories.toLocaleString('id-ID')} / {targetCalories.toLocaleString('id-ID')} kcal
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
            title="Mulai percakapan baru"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Chat Baru</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
            title="Pengaturan Target Kalori & Pengingat WA"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Target &amp; Reminder</span>
          </button>

          <button
            type="button"
            onClick={onBackToOverview}
            className="px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/10 text-xs font-semibold text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer"
          >
            ← Overview
          </button>
        </div>
      </header>

      {/* Main Scrollable Chat Stream (Centered Full-Width Container like ChatGPT) */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6">
        {messages.length === 0 ? (
          /* Empty State Welcome Screen (ChatGPT Style) */
          <div className="min-h-full max-w-3xl mx-auto flex flex-col items-center justify-center py-10 text-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-5 shadow-lg shadow-emerald-500/10">
              <Sparkles className="w-7 h-7" />
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Ada yang bisa NutriBot bantu, Kak {firstName}?
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-lg mt-2 leading-relaxed">
              Asisten AI gizi mahasiswa Kukusyuk CampusFit. Tanyakan rekomendasi menu kukus, analisis foto makanan kos, atau rencana kalori harianmu.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full mt-8 text-left">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => sendMessage(item.prompt)}
                  className="p-4 rounded-2xl bg-[#212121] hover:bg-[#2a2a2a] border border-white/10 hover:border-emerald-500/40 transition-all group cursor-pointer flex flex-col justify-between gap-1"
                >
                  <span className="text-xs sm:text-sm font-bold text-zinc-100 group-hover:text-emerald-300 transition-colors">
                    {item.title}
                  </span>
                  <span className="text-[11px] sm:text-xs text-zinc-400 leading-snug">
                    {item.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Active Conversation Messages */
          <div className="max-w-3xl mx-auto w-full py-6 space-y-6">
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end items-start gap-3">
                    <div className="max-w-[85%] sm:max-w-[78%] bg-[#2f2f2f] text-zinc-100 rounded-3xl rounded-tr-md px-4 py-3 border border-white/5 shadow-sm">
                      {msg.image_url && msg.image_url.startsWith('data:') && (
                        <img
                          src={msg.image_url}
                          alt="Foto makanan"
                          className="max-h-52 rounded-2xl mb-2.5 border border-white/15 object-cover"
                        />
                      )}
                      <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-line">
                        {msg.content}
                      </p>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-amber-500 text-stone-950 font-extrabold text-xs flex items-center justify-center shrink-0 mt-1">
                      {getInitials(profile.full_name)}
                    </div>
                  </div>
                );
              }

              const card = msg.structured_card;
              return (
                <div key={msg.id} className="flex justify-start items-start gap-3.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-3">
                    <div className="text-sm sm:text-[15px] leading-7 text-zinc-100 whitespace-pre-line">
                      {msg.content}
                    </div>

                    {/* Optional Structured Nutrition Recommendation Card */}
                    {card &&
                      (card.menu_name ||
                        card.calories_kcal ||
                        card.protein_g ||
                        card.highlight_tag ||
                        card.tip) && (
                        <div className="rounded-2xl bg-[#212121] border border-white/10 p-4 space-y-3 max-w-xl">
                          {card.menu_name && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                                <Utensils className="w-3.5 h-3.5" />
                                {card.menu_name}
                              </span>
                              <button
                                type="button"
                                onClick={() => onOrderBatchPo('Balance')}
                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors cursor-pointer shrink-0"
                              >
                                Lihat Batch PO →
                              </button>
                            </div>
                          )}

                          {(card.calories_kcal || card.protein_g || card.highlight_tag) && (
                            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                              <div className="bg-zinc-900/90 border border-white/5 rounded-xl p-2">
                                <span className="text-[10px] text-zinc-400 block">Kalori</span>
                                <span className="font-bold text-amber-300">
                                  {card.calories_kcal ? `${card.calories_kcal} kcal` : '-'}
                                </span>
                              </div>
                              <div className="bg-zinc-900/90 border border-white/5 rounded-xl p-2">
                                <span className="text-[10px] text-zinc-400 block">Protein</span>
                                <span className="font-bold text-emerald-300">
                                  {card.protein_g ? `${card.protein_g}g` : '-'}
                                </span>
                              </div>
                              <div className="bg-zinc-900/90 border border-white/5 rounded-xl p-2">
                                <span className="text-[10px] text-zinc-400 block">Kategori</span>
                                <span className="font-bold text-zinc-200">
                                  {card.highlight_tag || 'Seimbang'}
                                </span>
                              </div>
                            </div>
                          )}

                          {card.tip && (
                            <p className="text-xs text-zinc-300 leading-relaxed bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2.5">
                              💡 {card.tip}
                            </p>
                          )}
                        </div>
                      )}
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex justify-start items-center gap-3.5">
                <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-pulse" />
                </div>
                <div className="inline-flex items-center gap-1.5 bg-[#212121] border border-white/10 px-4 py-2.5 rounded-2xl">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" />
                  <span
                    className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>
        )}
      </div>

      {/* Bottom ChatGPT Composer Bar */}
      <div className="px-3 sm:px-6 pb-3 sm:pb-4 pt-2 bg-[#171717] shrink-0">
        <form onSubmit={handleFormSubmit} className="max-w-3xl mx-auto w-full">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImagePick}
          />

          <div className="rounded-3xl bg-[#2f2f2f] border border-white/10 focus-within:border-white/25 px-3.5 py-2.5 shadow-xl transition-colors">
            {/* Attached Photo Chip */}
            {selectedImageBase64 && (
              <div className="mb-2.5 inline-flex items-center gap-2.5 bg-zinc-800 border border-white/10 rounded-2xl p-1.5 pr-3">
                <img
                  src={selectedImageBase64}
                  alt="Preview makanan"
                  className="w-11 h-11 rounded-xl object-cover"
                />
                <div className="text-left">
                  <span className="text-xs font-bold text-emerald-300 block">Foto Makanan</span>
                  <span className="text-[10px] text-zinc-400">Siap dianalisis AI Vision</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedImageBase64(null)}
                  className="w-6 h-6 rounded-full bg-zinc-700 hover:bg-zinc-600 text-zinc-200 flex items-center justify-center cursor-pointer"
                  aria-label="Hapus foto"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-9 h-9 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                title="Unggah foto makanan untuk analisis kalori"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              <textarea
                ref={textareaRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Kirim pesan ke NutriBot..."
                className="flex-1 max-h-44 bg-transparent text-sm sm:text-[15px] text-zinc-100 placeholder-zinc-400 resize-none focus:outline-none py-1.5 leading-relaxed"
              />

              <button
                type="submit"
                disabled={!canSend}
                className={`w-9 h-9 rounded-full flex items-center justify-center transition-all shrink-0 ${
                  canSend
                    ? 'bg-white text-zinc-950 hover:bg-zinc-200 cursor-pointer shadow'
                    : 'bg-zinc-700 text-zinc-500 cursor-not-allowed'
                }`}
                aria-label="Kirim pesan"
              >
                <ArrowUp className="w-5 h-5" />
              </button>
            </div>
          </div>

          <p className="text-[11px] text-zinc-500 text-center mt-2">
            NutriBot AI dikalibrasi untuk panduan nutrisi mahasiswa Kukusyuk CampusFit • Tekan Enter untuk kirim
          </p>
        </form>
      </div>

      {/* Slide-Over / Modal: Target Nutrisi & Pengingat WA */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1f1f1f] text-zinc-100 border border-white/15 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  Pengaturan Target Gizi &amp; Reminder WA
                </h3>
                <p className="text-xs text-zinc-400">
                  Disesuaikan otomatis dengan rekomendasi NutriBot AI
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="w-8 h-8 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center text-zinc-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTargets} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Berat Badan (kg)
                  </label>
                  <input
                    type="number"
                    value={editWeight}
                    onChange={(e) => setEditWeight(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Tinggi Badan (cm)
                  </label>
                  <input
                    type="number"
                    value={editHeight}
                    onChange={(e) => setEditHeight(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Target Kalori / Hari (kcal)
                  </label>
                  <input
                    type="number"
                    value={editCalories}
                    onChange={(e) => setEditCalories(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1">
                    Aktivitas Harian
                  </label>
                  <input
                    type="text"
                    value={editActivity}
                    onChange={(e) => setEditActivity(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Protein (g)</label>
                  <input
                    type="number"
                    value={editProtein}
                    onChange={(e) => setEditProtein(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Karbo (g)</label>
                  <input
                    type="number"
                    value={editCarbs}
                    onChange={(e) => setEditCarbs(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Lemak (g)</label>
                  <input
                    type="number"
                    value={editFat}
                    onChange={(e) => setEditFat(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Serat (g)</label>
                  <input
                    type="number"
                    value={editFiber}
                    onChange={(e) => setEditFiber(e.target.value)}
                    className="w-full bg-zinc-900 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 space-y-2">
                <span className="text-xs font-bold text-zinc-200 block">
                  Pengingat Otomatis WhatsApp
                </span>
                {(
                  [
                    {
                      field: 'reminder_lunch_enabled',
                      label: 'Pengingat Makan Siang Kuliah (11.45 WIB)',
                      checked: profile.reminder_lunch_enabled !== false,
                    },
                    {
                      field: 'reminder_hydration_enabled',
                      label: 'Pengingat Minum Air Putih (Tiap 2 Jam)',
                      checked: profile.reminder_hydration_enabled !== false,
                    },
                    {
                      field: 'reminder_weekly_report',
                      label: 'Evaluasi Asupan Kalori Malam (20.30 WIB)',
                      checked: profile.reminder_weekly_report !== false,
                    },
                  ] as const
                ).map((rem) => (
                  <label
                    key={rem.field}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-900/90 border border-white/10 text-xs cursor-pointer"
                  >
                    <span className="text-zinc-200">{rem.label}</span>
                    <input
                      type="checkbox"
                      checked={rem.checked}
                      onChange={(e) => onToggleReminder(rem.field, e.target.checked)}
                      className="w-4 h-4 accent-emerald-500 cursor-pointer"
                    />
                  </label>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(false)}
                  className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingTarget}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {isSavingTarget ? 'Menyimpan...' : 'Simpan Pengaturan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
