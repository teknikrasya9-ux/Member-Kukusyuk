import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  Droplets,
  Flame,
  Loader2,
  Plus,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  Utensils,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { MealEntry, NutritionLog, UserProfile } from '../../types/vip';

interface MealTrackerTabProps {
  profile: UserProfile;
  nutritionLogs: NutritionLog[];
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onAskDietitianAi: (prompt: string) => void;
  onNavigateToBatchPo: () => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const getTodayDateStr = () => new Date().toISOString().split('T')[0];

const buildDefaultMeals = (userId: string, lobby: string): MealEntry[] => {
  const today = getTodayDateStr();
  return [
    {
      id: 'meal-seed-1',
      user_id: userId,
      entry_date: today,
      time_label: '07.30 WIB • SARAPAN',
      meal_slot: 'Sarapan',
      badge_label: 'Resep Hack Makanan Kos #14',
      title: 'Telur Kukus Tomat & Oat Gandum Rice Cooker',
      calories: 320,
      protein_g: 22,
      carbs_g: 38,
      fat_g: 8,
      fiber_g: 6,
      sodium_mg: 310,
      is_consumed: true,
      is_auto_logged: false,
    },
    {
      id: 'meal-seed-2',
      user_id: userId,
      entry_date: today,
      time_label: '12.15 WIB • MAKAN SIANG KAMPUS',
      meal_slot: 'Makan Siang',
      badge_label: 'Auto-Logged Kukusyuk',
      title: 'Dada Ayam Herb Jahe Wangi + Nasi Merah + Brokoli',
      subtitle: `Drop-off ${lobby} (12.00 WIB)`,
      calories: 445,
      protein_g: 42,
      carbs_g: 44,
      fat_g: 6.5,
      fiber_g: 9,
      sodium_mg: 480,
      is_consumed: true,
      is_auto_logged: true,
      image_url:
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=240&q=80',
    },
    {
      id: 'meal-seed-3',
      user_id: userId,
      entry_date: today,
      time_label: '15.30 WIB • BRAIN FOOD KULIAH SORE',
      meal_slot: 'Snack',
      badge_label: 'Bonus VIP Bulanan',
      title: 'Deep Focus Trail Mix (Walnut, Almond, Dark Cacao)',
      calories: 195,
      protein_g: 6,
      carbs_g: 14,
      fat_g: 12,
      fiber_g: 4,
      sodium_mg: 45,
      is_consumed: true,
      is_auto_logged: true,
    },
    {
      id: 'meal-seed-4',
      user_id: userId,
      entry_date: today,
      time_label: 'ESTIMASI 19.00 WIB • MAKAN MALAM KOS',
      meal_slot: 'Makan Malam',
      badge_label: 'Rencana menu',
      title: 'Tahu Tempe Kukus Sambal Matah & Sayur Bening Bayam',
      calories: 265,
      protein_g: 28,
      carbs_g: 22,
      fat_g: 5,
      fiber_g: 5,
      sodium_mg: 345,
      is_consumed: false,
      is_auto_logged: false,
    },
  ];
};

const RECOMMENDED_PO_MENUS = [
  {
    badge: 'Tinggi Omega-3',
    badgeClass: 'bg-[#6cf8bb] text-[#004d20]',
    calories: '420 kkal',
    title: 'Salmon Ponzu Steamed Bowl',
    desc: 'Fillet salmon kukus saus ponzu citrus segar, quinoa organik, dan edamame renyah.',
    macros: '36g Protein • 38g Karbo',
  },
  {
    badge: 'Defisit Kalori',
    badgeClass: 'bg-emerald-100 text-[#00652c]',
    calories: '310 kkal',
    title: 'Dori Lemon Steam Kemangi',
    desc: 'Ikan dori lembut dengan aroma daun kemangi wangi dan perasan lemon segar khas Surabaya.',
    macros: '30g Protein • 24g Karbo',
  },
  {
    badge: 'Extra Protein',
    badgeClass: 'bg-emerald-50 text-[#00652c]',
    calories: '435 kkal',
    title: 'Sapi Rendang Steam Sehat',
    desc: 'Daging sapi tanpa lemak dimasak kukus rempah rendang tanpa santan minyak jenuh berlebih.',
    macros: '44g Protein • 32g Karbo',
  },
];

export const MealTrackerTab: React.FC<MealTrackerTabProps> = ({
  profile,
  nutritionLogs,
  onUpdateProfile,
  onAskDietitianAi,
  onNavigateToBatchPo,
  onShowToast,
}) => {
  const todayStr = getTodayDateStr();
  const lobbyLabel = profile.faculty_lobby || 'Lobi Gedung FISIP UNAIR';
  const campusLabel = profile.campus_name || 'Kampus B UNAIR';

  const [meals, setMeals] = useState<MealEntry[]>([]);
  const [loadingMeals, setLoadingMeals] = useState<boolean>(true);
  const [waterMl, setWaterMl] = useState<number>(1800);
  const [autoSyncSchedule, setAutoSyncSchedule] = useState<boolean>(
    profile.auto_sync_schedule ?? true
  );

  // Add Meal Modal
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [isSavingMeal, setIsSavingMeal] = useState<boolean>(false);
  const [newMealTitle, setNewMealTitle] = useState<string>('');
  const [newMealSlot, setNewMealSlot] = useState<
    'Sarapan' | 'Makan Siang' | 'Snack' | 'Makan Malam'
  >('Snack');
  const [newMealTime, setNewMealTime] = useState<string>('16.30 WIB');
  const [newMealCalories, setNewMealCalories] = useState<number>(250);
  const [newMealProtein, setNewMealProtein] = useState<number>(18);
  const [newMealCarbs, setNewMealCarbs] = useState<number>(24);
  const [newMealFat, setNewMealFat] = useState<number>(6);

  // TDEE Target Modal
  const [showTargetModal, setShowTargetModal] = useState<boolean>(false);
  const [isSavingTargets, setIsSavingTargets] = useState<boolean>(false);
  const [targetCaloriesInput, setTargetCaloriesInput] = useState<number>(
    profile.daily_calorie_target || 1850
  );
  const [targetProteinInput, setTargetProteinInput] = useState<number>(
    profile.protein_target_g || 130
  );
  const [targetCarbsInput, setTargetCarbsInput] = useState<number>(
    profile.carbs_target_g || 185
  );
  const [targetFatInput, setTargetFatInput] = useState<number>(profile.fat_target_g || 50);
  const [targetWaterInput, setTargetWaterInput] = useState<number>(
    profile.water_target_ml || 2500
  );
  const [targetGoalInput, setTargetGoalInput] = useState<string>(
    profile.diet_goal_label || 'Lean Muscle & Anti-Ngantuk'
  );

  const calorieTarget = profile.daily_calorie_target || 1850;
  const proteinTarget = profile.protein_target_g || 130;
  const carbsTarget = profile.carbs_target_g || 185;
  const fatTarget = profile.fat_target_g || 50;
  const fiberTarget = 28;
  const sodiumTarget = profile.sodium_target_mg || 2000;
  const waterTargetMl = profile.water_target_ml || 2500;

  // Load today's meal_entries & water_ml
  useEffect(() => {
    let mounted = true;
    const loadTrackerData = async () => {
      setLoadingMeals(true);
      try {
        const { data } = await supabase
          .from('meal_entries')
          .select('*')
          .eq('user_id', profile.id)
          .eq('entry_date', todayStr);

        if (mounted) {
          if (data && data.length > 0) {
            setMeals(data as MealEntry[]);
          } else {
            const seeded = buildDefaultMeals(profile.id, lobbyLabel);
            setMeals(seeded);
            await supabase.from('meal_entries').insert(seeded);
          }
        }
      } catch {
        if (mounted) {
          setMeals(buildDefaultMeals(profile.id, lobbyLabel));
        }
      } finally {
        if (mounted) setLoadingMeals(false);
      }
    };

    loadTrackerData();

    const todayLog = nutritionLogs.find((l) => l.log_date === todayStr);
    if (todayLog?.water_ml) {
      setWaterMl(todayLog.water_ml);
    }

    return () => {
      mounted = false;
    };
  }, [profile.id, todayStr, lobbyLabel, nutritionLogs]);

  // Sync nutrition_logs whenever meals or water changes
  const syncTodayNutritionLog = async (currentMeals: MealEntry[], nextWaterMl: number) => {
    const confirmed = currentMeals.filter((m) => m.is_consumed);
    const totalCal = confirmed.reduce((s, m) => s + Number(m.calories || 0), 0);
    const totalPro = confirmed.reduce((s, m) => s + Number(m.protein_g || 0), 0);
    const totalCarb = confirmed.reduce((s, m) => s + Number(m.carbs_g || 0), 0);
    const totalFat = confirmed.reduce((s, m) => s + Number(m.fat_g || 0), 0);
    const totalFiber = confirmed.reduce((s, m) => s + Number(m.fiber_g || 0), 0);
    const totalSodium = confirmed.reduce((s, m) => s + Number(m.sodium_mg || 0), 0);

    await supabase.from('nutrition_logs').upsert({
      user_id: profile.id,
      log_date: todayStr,
      calories: Math.round(totalCal),
      protein_g: Math.round(totalPro),
      carbs_g: Math.round(totalCarb),
      fat_g: Math.round(totalFat),
      fiber_g: Math.round(totalFiber),
      sodium_mg: Math.round(totalSodium),
      water_ml: nextWaterMl,
    });
  };

  // Compute totals across confirmed meals
  const confirmedMeals = useMemo(() => meals.filter((m) => m.is_consumed), [meals]);
  const totals = useMemo(() => {
    // Include confirmed meals in consumed totals
    const source = confirmedMeals.length > 0 ? confirmedMeals : meals;
    const calories = Math.round(source.reduce((sum, m) => sum + Number(m.calories || 0), 0));
    const protein = Math.round(source.reduce((sum, m) => sum + Number(m.protein_g || 0), 0));
    const carbs = Math.round(source.reduce((sum, m) => sum + Number(m.carbs_g || 0), 0));
    const fat = Math.round(source.reduce((sum, m) => sum + Number(m.fat_g || 0), 0));
    const fiber = Math.round(source.reduce((sum, m) => sum + Number(m.fiber_g || 4), 0));
    const sodium = Math.round(source.reduce((sum, m) => sum + Number(m.sodium_mg || 250), 0));
    return { calories, protein, carbs, fat, fiber, sodium };
  }, [confirmedMeals, meals]);

  const remainingCalories = Math.max(0, calorieTarget - totals.calories);
  const caloriePct = Math.min(100, Math.round((totals.calories / calorieTarget) * 100));
  const proteinPct = Math.min(100, Math.round((totals.protein / proteinTarget) * 100));
  const carbsPct = Math.min(100, Math.round((totals.carbs / carbsTarget) * 100));
  const fatPct = Math.min(100, Math.round((totals.fat / fatTarget) * 100));
  const fiberPct = Math.min(100, Math.round((totals.fiber / fiberTarget) * 100));
  const autoSyncedCount = meals.filter((m) => m.is_auto_logged).length;

  const cleanCompliancePct = useMemo(() => {
    if (meals.length === 0) return 94;
    const ratio = confirmedMeals.length / meals.length;
    return Math.min(100, Math.max(78, Math.round(70 + ratio * 28)));
  }, [meals.length, confirmedMeals.length]);

  const weeklyBars = useMemo(
    () => [
      { day: 'Jum', kcal: 1780, protein: 118, isToday: false },
      { day: 'Sab', kcal: 1920, protein: 124, isToday: false },
      { day: 'Min', kcal: 1640, protein: 110, isToday: false },
      { day: 'Sen', kcal: 1810, protein: 128, isToday: false },
      { day: 'Sel', kcal: 1860, protein: 132, isToday: false },
      { day: 'Rab', kcal: 1890, protein: 135, isToday: false },
      { day: 'Hari Ini', kcal: totals.calories || 1225, protein: totals.protein || 98, isToday: true },
    ],
    [totals.calories, totals.protein]
  );

  const handleConfirmMeal = async (mealId: string) => {
    const updated = meals.map((m) =>
      m.id === mealId ? { ...m, is_consumed: true, badge_label: 'Terkonfirmasi Makan' } : m
    );
    setMeals(updated);
    await supabase
      .from('meal_entries')
      .update({ is_consumed: true, badge_label: 'Terkonfirmasi Makan' })
      .eq('id', mealId);
    await syncTodayNutritionLog(updated, waterMl);
    onShowToast('Asupan makanan berhasil dikonfirmasi ke log harian!', 'success');
  };

  const handleDeleteMeal = async (mealId: string) => {
    const updated = meals.filter((m) => m.id !== mealId);
    setMeals(updated);
    await supabase.from('meal_entries').delete().eq('id', mealId);
    await syncTodayNutritionLog(updated, waterMl);
    onShowToast('Entri makanan dihapus dari log hari ini.', 'info');
  };

  const handleAddMealSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMealTitle.trim() || isSavingMeal) return;
    setIsSavingMeal(true);

    const newEntry: MealEntry = {
      id: 'meal-' + Date.now(),
      user_id: profile.id,
      entry_date: todayStr,
      time_label: `${newMealTime.trim() || '16.30 WIB'} • ${newMealSlot.toUpperCase()}`,
      meal_slot: newMealSlot,
      badge_label: 'Input Manual Mahasiswa',
      title: newMealTitle.trim(),
      calories: Number(newMealCalories) || 0,
      protein_g: Number(newMealProtein) || 0,
      carbs_g: Number(newMealCarbs) || 0,
      fat_g: Number(newMealFat) || 0,
      fiber_g: 4,
      sodium_mg: 280,
      is_consumed: true,
      is_auto_logged: false,
    };

    try {
      await supabase.from('meal_entries').insert([newEntry]);
      const updated = [newEntry, ...meals];
      setMeals(updated);
      await syncTodayNutritionLog(updated, waterMl);
      onShowToast(`"${newEntry.title}" ditambahkan ke log hari ini.`, 'success');
      setShowAddModal(false);
      setNewMealTitle('');
    } catch {
      onShowToast('Gagal menyimpan menu tambahan.', 'error');
    } finally {
      setIsSavingMeal(false);
    }
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingTargets) return;
    setIsSavingTargets(true);
    try {
      await onUpdateProfile({
        daily_calorie_target: Number(targetCaloriesInput) || 1850,
        protein_target_g: Number(targetProteinInput) || 130,
        carbs_target_g: Number(targetCarbsInput) || 185,
        fat_target_g: Number(targetFatInput) || 50,
        water_target_ml: Number(targetWaterInput) || 2500,
        diet_goal_label: targetGoalInput.trim() || 'Lean Muscle & Anti-Ngantuk',
      });
      onShowToast('Target TDEE & makronutrisi berhasil diperbarui!', 'success');
      setShowTargetModal(false);
    } catch {
      onShowToast('Gagal memperbarui target TDEE.', 'error');
    } finally {
      setIsSavingTargets(false);
    }
  };

  const handleAddWater = async () => {
    const nextWater = Math.min(4000, waterMl + 250);
    setWaterMl(nextWater);
    await syncTodayNutritionLog(meals, nextWater);
    onShowToast(`Hidrasi dicatat! Total hari ini ${(nextWater / 1000).toFixed(2)}L.`, 'success');
  };

  const handleToggleAutoSync = async () => {
    const nextVal = !autoSyncSchedule;
    setAutoSyncSchedule(nextVal);
    await onUpdateProfile({ auto_sync_schedule: nextVal });
    onShowToast(
      nextVal
        ? 'Auto-Sync Jadwal Kuliah diaktifkan.'
        : 'Auto-Sync Jadwal Kuliah dinonaktifkan.',
      'info'
    );
  };

  const formattedToday = useMemo(() => {
    return new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 font-sans text-[#1b1b1e]">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>Portal Mahasiswa</span>
          <span>/</span>
          <span>VIP Dashboard</span>
          <span>/</span>
          <span className="font-semibold text-[#1b1b1e]">08. Meal &amp; Calorie Tracker</span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-[#00652c] font-semibold">
          {profile.full_name} ({campusLabel})
        </span>
      </div>

      {/* Page Hero & Controls */}
      <section className="bg-white rounded-2xl p-6 md:p-7 shadow-sm border border-slate-200/80">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#6cf8bb]/70 text-[#004d20] text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                Sinkronisasi Dapur Kukusyuk Aktif (Auto-Logged)
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                Target: {profile.diet_goal_label || 'Lean Muscle & Anti-Ngantuk'}
              </span>
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[#1b1b1e]">
              Meal &amp; Calorie Tracker Mahasiswa
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pantau asupan kalori harian, target makronutrisi (protein, karbohidrat, lemak sehat),
              dan sinkronisasi otomatis pesanan batch meal prep Kukusyuk tanpa ribet input manual.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 print:hidden">
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#00652c] hover:bg-[#15803d] text-white text-sm font-semibold shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              Catat Menu Tambahan
            </button>
            <button
              type="button"
              onClick={() => setShowTargetModal(true)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#f0edf1] hover:bg-slate-200 text-[#1b1b1e] text-sm font-semibold transition-all"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Atur Target TDEE
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              title="Cetak Laporan Nutrisi"
              className="p-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 transition-all"
            >
              <Printer className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Remaining Calories */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              SISA KALORI HARI INI
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold text-[#00652c]">
              {remainingCalories}
            </span>
            <span className="text-xs text-slate-500">kkal tersisa</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">Target: {calorieTarget.toLocaleString('id-ID')} kkal</span>
              <span className="font-bold text-[#00652c]">{caloriePct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#00652c] transition-all duration-500"
                style={{ width: `${caloriePct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">
              Terkonsumsi {totals.calories} kkal • Maks {calorieTarget} kkal
            </p>
          </div>
        </div>

        {/* Card 2: Protein Target */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              TARGET PROTEIN
            </span>
            <span className="w-8 h-8 rounded-lg bg-[#6cf8bb]/50 text-[#00652c] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-3xl font-bold text-[#1b1b1e]">{totals.protein}</span>
            <span className="text-sm text-slate-500 font-medium">/ {proteinTarget}g</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">Optimal Imunitas Otot</span>
              <span className="font-bold text-[#00652c]">{proteinPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#15803d] transition-all duration-500"
                style={{ width: `${proteinPct}%` }}
              />
            </div>
            <p className="text-[11px] font-semibold text-[#00652c]">
              +18% lebih tinggi dari pekan lalu
            </p>
          </div>
        </div>

        {/* Card 3: Healthy Fat */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              LEMAK SEHAT &amp; NABATI
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-3xl font-bold text-[#1b1b1e]">{totals.fat}</span>
            <span className="text-sm text-slate-500 font-medium">/ {fatTarget}g</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">Rendah Minyak Jenuh</span>
              <span className="font-bold text-[#00652c]">{fatPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#00652c] transition-all duration-500"
                style={{ width: `${fatPct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">0% Minyak Jelantah / Gorengan</p>
          </div>
        </div>

        {/* Card 4: Clean Eating Compliance */}
        <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
              KEPATUHAN CLEAN EATING
            </span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-[#00652c] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-display text-3xl font-bold text-[#1b1b1e]">
              {cleanCompliancePct}
            </span>
            <span className="text-sm text-slate-500 font-medium">%</span>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600">Streak Kampus</span>
              <span className="font-bold text-[#00652c]">6 Hari Berturut</span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#00652c]"
                style={{ width: `${cleanCompliancePct}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-400">Bebas mie instan &amp; soda manis</p>
          </div>
        </div>
      </section>

      {/* Main 12-Col Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Columns */}
        <div className="lg:col-span-8 space-y-6">
          {/* Daily Food Record */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#00652c]">
                  DAILY FOOD RECORD
                </p>
                <h2 className="font-display text-xl font-bold text-[#1b1b1e]">
                  Log Makanan Hari Ini
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {formattedToday} • {campusLabel}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#6cf8bb]/60 text-[#004d20] text-xs font-semibold shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {autoSyncedCount} Menu Otomatis Tersinkron
              </span>
            </div>

            {loadingMeals ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#00652c]" />
                Memuat log makanan hari ini...
              </div>
            ) : (
              <div className="space-y-3">
                {meals.map((meal) => (
                  <div
                    key={meal.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      meal.is_auto_logged && meal.image_url
                        ? 'bg-[#fbf8fc] border-emerald-200/80'
                        : 'bg-[#f6f2f7]/60 border-slate-200/70'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      {meal.image_url ? (
                        <div className="relative w-14 h-14 rounded-xl overflow-hidden shrink-0 border border-slate-200">
                          <img
                            src={meal.image_url}
                            alt={meal.title}
                            className="w-full h-full object-cover"
                          />
                          {meal.is_auto_logged && (
                            <span className="absolute bottom-0 inset-x-0 bg-[#1b1b1e]/80 text-white text-[9px] font-bold text-center py-0.5">
                              PO #42
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-[#00652c] shrink-0">
                          <Utensils className="w-4 h-4" />
                        </div>
                      )}

                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-bold text-slate-500">
                            {meal.time_label}
                          </span>
                          {meal.badge_label && (
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${
                                meal.is_auto_logged
                                  ? 'bg-[#00652c] text-white'
                                  : 'bg-white border border-slate-200 text-slate-600'
                              }`}
                            >
                              {meal.badge_label}
                            </span>
                          )}
                        </div>
                        <h3 className="font-display font-bold text-sm md:text-base text-[#1b1b1e]">
                          {meal.title}
                        </h3>
                        {meal.subtitle && (
                          <p className="text-xs text-slate-500">{meal.subtitle}</p>
                        )}
                        <p className="text-xs text-slate-600">
                          <strong className="text-[#1b1b1e]">{meal.calories} kkal</strong> •{' '}
                          <span className="text-[#00652c] font-semibold">
                            {meal.protein_g}g Protein
                          </span>{' '}
                          • {meal.carbs_g}g Karbo • {meal.fat_g}g Lemak
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                      {meal.is_consumed ? (
                        meal.image_url ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#6cf8bb]/70 text-[#004d20] text-xs font-bold">
                            <Check className="w-3.5 h-3.5" />
                            Terkonfirmasi Diambil
                          </span>
                        ) : (
                          <span className="w-8 h-8 rounded-full bg-emerald-100 text-[#00652c] flex items-center justify-center">
                            <CheckCircle2 className="w-4 h-4" />
                          </span>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConfirmMeal(meal.id)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 hover:border-[#00652c] hover:text-[#00652c] text-xs font-bold text-[#1b1b1e] shadow-sm transition-all"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Konfirmasi Makan
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteMeal(meal.id)}
                        title="Hapus entri"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors print:hidden"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Weekly Energy Consistency */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold tracking-wider uppercase text-slate-500">
                  WEEKLY ENERGY CONSISTENCY
                </p>
                <h2 className="font-display text-xl font-bold text-[#1b1b1e]">
                  Tren Kalori &amp; Makronutrisi 7 Hari
                </h2>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00652c]" />
                  Kalori (kkal)
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#6cf8bb]" />
                  Protein (g)
                </span>
              </div>
            </div>

            {/* 7-Day Bar Chart */}
            <div className="grid grid-cols-7 gap-2 md:gap-4 items-end pt-4 pb-2 h-48">
              {weeklyBars.map((bar) => {
                const heightPct = Math.min(100, Math.max(25, Math.round((bar.kcal / 2100) * 100)));
                return (
                  <div key={bar.day} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span
                      className={`text-[11px] font-bold ${
                        bar.isToday ? 'text-[#00652c]' : 'text-slate-500'
                      }`}
                    >
                      {bar.kcal.toLocaleString('id-ID')}
                      {bar.isToday ? '*' : ''}
                    </span>
                    <div className="w-7 sm:w-9 flex-1 flex items-end justify-center">
                      <div
                        className={`w-full rounded-t-lg overflow-hidden flex flex-col justify-end transition-all duration-500 ${
                          bar.isToday ? 'ring-2 ring-[#6cf8bb]' : ''
                        }`}
                        style={{ height: `${heightPct}%` }}
                      >
                        <div className="w-full h-1/3 bg-[#15803d]" />
                        <div className="w-full h-2/3 bg-[#00652c]" />
                      </div>
                    </div>
                    <span
                      className={`text-xs ${
                        bar.isToday ? 'font-bold text-[#00652c]' : 'font-medium text-slate-500'
                      }`}
                    >
                      {bar.day}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Insight Banner */}
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/70 flex items-start gap-3">
              <TrendingUp className="w-4 h-4 text-[#00652c] mt-0.5 shrink-0" />
              <p className="text-xs text-slate-700 leading-relaxed">
                <strong className="text-[#00652c]">Insight Pekan Ini:</strong> Asupan protein
                harianmu naik <strong>+18%</strong> dibanding pekan kuis UTS kemarin. Indeks energi
                sore stabil tanpa efek mengantuk sehabis kuliah jam 13.00 WIB!
              </p>
            </div>
          </div>
        </div>

        {/* Right 4 Columns */}
        <div className="lg:col-span-4 space-y-5">
          {/* Makronutrisi Harian */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                Makronutrisi Harian
              </h3>
              <span className="text-xs font-semibold text-[#00652c]">Real-time</span>
            </div>

            <div className="space-y-3.5">
              {/* Protein */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1b1b1e]">• Protein Bersih</span>
                  <span>
                    <strong className="text-[#1b1b1e]">{totals.protein}g</strong>{' '}
                    <span className="text-slate-400">/ {proteinTarget}g</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#00652c]"
                    style={{ width: `${proteinPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">
                  Sisa {Math.max(0, proteinTarget - totals.protein)}g untuk makan malam kos
                </p>
              </div>

              {/* Karbohidrat */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1b1b1e]">• Karbohidrat Kompleks</span>
                  <span>
                    <strong className="text-[#1b1b1e]">{totals.carbs}g</strong>{' '}
                    <span className="text-slate-400">/ {carbsTarget}g</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#15803d]"
                    style={{ width: `${carbsPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">Dominasi Nasi Merah &amp; Ubi Kukus</p>
              </div>

              {/* Lemak */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1b1b1e]">• Lemak Nabati Sehat</span>
                  <span>
                    <strong className="text-[#1b1b1e]">{totals.fat}g</strong>{' '}
                    <span className="text-slate-400">/ {fatTarget}g</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#00652c]"
                    style={{ width: `${fatPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">Almond &amp; Walnut kukus (Omega-3)</p>
              </div>

              {/* Serat */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#1b1b1e]">• Serat Pangan</span>
                  <span>
                    <strong className="text-[#1b1b1e]">{totals.fiber}g</strong>{' '}
                    <span className="text-slate-400">/ {fiberTarget}g</span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#00652c]"
                    style={{ width: `${fiberPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-400">Pencernaan lancar &amp; kenyang lebih lama</p>
              </div>
            </div>

            {/* Sodium Guard */}
            <div className="p-3.5 rounded-xl bg-[#f6f2f7] border border-slate-200/70 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[#1b1b1e]">Natrium / Sodium</p>
                <p className="text-[11px] text-slate-500">
                  {totals.sodium.toLocaleString('id-ID')} mg / {sodiumTarget.toLocaleString('id-ID')} mg
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  totals.sodium <= sodiumTarget
                    ? 'bg-[#6cf8bb] text-[#004d20]'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {totals.sodium <= sodiumTarget ? 'Aman (Non-Micin)' : 'Dekat Batas'}
              </span>
            </div>
          </div>

          {/* Fitur Cerdas Kampus */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#00652c]" />
              <h3 className="font-display font-bold text-base text-[#1b1b1e]">
                Fitur Cerdas Kampus
              </h3>
            </div>

            {/* Auto-Sync Jadwal Kuliah */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs font-bold text-[#1b1b1e]">Auto-Sync Jadwal Kuliah</p>
                <p className="text-[11px] text-slate-500">
                  Penyesuaian TDEE saat hari praktikum lab
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoSyncSchedule}
                onClick={handleToggleAutoSync}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                  autoSyncSchedule ? 'bg-[#00652c]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    autoSyncSchedule ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Tanya Dietitian AI */}
            <button
              type="button"
              onClick={() =>
                onAskDietitianAi(
                  `Apakah sisa kalori malam ini (${remainingCalories} kkal) cukup jika saya berencana belajar kelompok hingga jam 23.00?`
                )
              }
              className="w-full text-left p-3.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/80 transition-all space-y-1.5 group"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#00652c]">
                  <Bot className="w-4 h-4" />
                  Tanya Dietitian AI
                </span>
                <span className="text-xs font-bold text-[#00652c] group-hover:translate-x-0.5 transition-transform">
                  →
                </span>
              </div>
              <p className="text-[11px] text-slate-600 italic leading-relaxed">
                &ldquo;Apakah sisa kalori malam ini cukup jika saya berencana belajar kelompok hingga
                jam 23.00?&rdquo;
              </p>
            </button>

            {/* Hidrasi Kampus */}
            <div className="p-3.5 rounded-xl bg-[#fbf8fc] border border-slate-200/70 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Droplets className="w-4 h-4 text-[#00652c]" />
                  <span className="text-xs font-bold text-[#1b1b1e]">
                    Hidrasi {campusLabel.replace('UNAIR ', '')}
                  </span>
                </div>
                <span className="text-xs font-bold text-[#00652c]">
                  {(waterMl / 1000).toFixed(1)}L / {(waterTargetMl / 1000).toFixed(1)}L
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#00652c] transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.round((waterMl / waterTargetMl) * 100))}%` }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Suhu Surabaya terik 33°C. Minum 2 gelas air lagi sebelum masuk ruang baca
                  perpustakaan ber-AC!
                </p>
                <button
                  type="button"
                  onClick={handleAddWater}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#00652c] hover:bg-[#15803d] text-white text-[11px] font-bold transition-colors"
                >
                  +250 ml
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Smart Recommendations */}
      <section className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-wider uppercase text-[#00652c]">
              SMART RECOMMENDATIONS
            </p>
            <h2 className="font-display text-xl font-bold text-[#1b1b1e]">
              Rekomendasi Menu PO Besok
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Disesuaikan otomatis dengan sisa defisit kalori dan target protein minggu ini.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateToBatchPo}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#00652c] hover:bg-[#15803d] text-white text-xs font-semibold shadow-sm transition-all shrink-0"
          >
            <Calendar className="w-4 h-4" />
            Pesan Drop-off Lobi Besok
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {RECOMMENDED_PO_MENUS.map((menu) => (
            <div
              key={menu.title}
              className="p-5 rounded-xl bg-[#fbf8fc] border border-slate-200/80 flex flex-col justify-between gap-4 hover:border-[#00652c]/40 transition-all"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${menu.badgeClass}`}
                  >
                    {menu.badge}
                  </span>
                  <span className="text-xs font-bold text-[#1b1b1e]">{menu.calories}</span>
                </div>
                <h3 className="font-display font-bold text-base text-[#1b1b1e]">{menu.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{menu.desc}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-200/70">
                <span className="text-xs font-bold text-[#00652c]">{menu.macros}</span>
                <button
                  type="button"
                  onClick={onNavigateToBatchPo}
                  title="Tambah ke Batch PO Mingguan"
                  className="w-7 h-7 rounded-full border border-slate-300 hover:border-[#00652c] hover:bg-[#00652c] hover:text-white flex items-center justify-center text-slate-600 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Modal: Catat Menu Tambahan */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#1b1b1e]">
                Catat Menu Tambahan
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddMealSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Makanan / Minuman
                </label>
                <input
                  type="text"
                  required
                  value={newMealTitle}
                  onChange={(e) => setNewMealTitle(e.target.value)}
                  placeholder="Contoh: Dada Ayam Rebus + Telur 2 Butir"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#00652c]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Waktu
                  </label>
                  <input
                    type="text"
                    value={newMealTime}
                    onChange={(e) => setNewMealTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori Slot
                  </label>
                  <select
                    value={newMealSlot}
                    onChange={(e) =>
                      setNewMealSlot(
                        e.target.value as 'Sarapan' | 'Makan Siang' | 'Snack' | 'Makan Malam'
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="Sarapan">SARAPAN</option>
                    <option value="Makan Siang">MAKAN SIANG</option>
                    <option value="Snack">SNACK SORE</option>
                    <option value="Makan Malam">MAKAN MALAM KOS</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kalori (kkal)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newMealCalories}
                    onChange={(e) => setNewMealCalories(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newMealProtein}
                    onChange={(e) => setNewMealProtein(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Karbohidrat (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newMealCarbs}
                    onChange={(e) => setNewMealCarbs(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lemak (g)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={newMealFat}
                    onChange={(e) => setNewMealFat(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingMeal}
                  className="px-4 py-2 rounded-xl bg-[#00652c] hover:bg-[#15803d] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {isSavingMeal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan ke Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Atur Target TDEE */}
      {showTargetModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-[#1b1b1e]">
                Atur Target TDEE &amp; Makro
              </h3>
              <button
                type="button"
                onClick={() => setShowTargetModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTargets} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fokus Target Diet
                </label>
                <input
                  type="text"
                  value={targetGoalInput}
                  onChange={(e) => setTargetGoalInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Kalori (kkal)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    value={targetCaloriesInput}
                    onChange={(e) => setTargetCaloriesInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Protein (g)
                  </label>
                  <input
                    type="number"
                    min={30}
                    value={targetProteinInput}
                    onChange={(e) => setTargetProteinInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Karbo (g)
                  </label>
                  <input
                    type="number"
                    min={50}
                    value={targetCarbsInput}
                    onChange={(e) => setTargetCarbsInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Target Lemak (g)
                  </label>
                  <input
                    type="number"
                    min={20}
                    value={targetFatInput}
                    onChange={(e) => setTargetFatInput(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Hidrasi Harian (ml)
                </label>
                <input
                  type="number"
                  min={1000}
                  step={250}
                  value={targetWaterInput}
                  onChange={(e) => setTargetWaterInput(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTargetModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingTargets}
                  className="px-4 py-2 rounded-xl bg-[#00652c] hover:bg-[#15803d] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {isSavingTargets && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan Target
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
