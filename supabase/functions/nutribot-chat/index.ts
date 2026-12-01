import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.46.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY') ?? '';

    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    // 1. Verifikasi JWT user
    const {
      data: { user },
      error: authError,
    } = await supabaseClient.auth.getUser();

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized user' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Cek status VIP aktif di profiles
    const { data: profile, error: profError } = await supabaseClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profError || !profile) {
      return new Response(JSON.stringify({ error: 'Profile not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const isActiveVip =
      profile.role === 'admin' ||
      profile.is_active_vip === true ||
      (profile.membership_status === 'active' &&
        (!profile.vip_expires_at || new Date(profile.vip_expires_at).getTime() > Date.now()));

    if (!isActiveVip) {
      return new Response(JSON.stringify({ error: 'Active VIP membership required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const userMessage: string = body?.message || '';
    const imageBase64: string | null = body?.imageBase64 || null;

    if (!userMessage && !imageBase64) {
      return new Response(JSON.stringify({ error: 'Message or image is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 3. Ambil Grounded Context dari Database
    const todayStr = new Date().toISOString().split('T')[0];

    const [{ data: todayLog }, { data: recMenus }, { data: activeBatch }, { data: recentChats }] =
      await Promise.all([
        supabaseClient
          .from('nutrition_logs')
          .select('*')
          .eq('user_id', user.id)
          .eq('log_date', todayStr)
          .maybeSingle(),
        supabaseClient
          .from('ai_recommended_menus')
          .select('title, calories_kcal, protein_g, third_metric_label, third_metric_value, batch_package')
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
        supabaseClient
          .from('batch_po_menus')
          .select('batch_label, period_label, title, total_quota, booked_quota')
          .eq('is_active', true)
          .limit(1)
          .maybeSingle(),
        supabaseClient
          .from('ai_chat_messages')
          .select('role, content')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(8),
      ]);

    const systemInstruction = `
Kamu adalah NutriBot CampusFit, asisten gizi AI resmi untuk VIP Member Kukusyuk CampusFit Surabaya.
Gunakan bahasa Indonesia yang ramah, kasual mahasiswa Surabaya ("Kak ${profile.full_name}"), singkat, dan akurat.
ATURAN KETAT:
1. HANYA rekomendasikan menu Kukusyuk yang benar-benar ada di daftar menu aktif di bawah ini. Jangan mengarang menu atau angka kalori di luar data.
2. Konteks Profil User:
   - Nama: ${profile.full_name}, Kampus: ${profile.campus_name || 'Surabaya'}
   - BB/TB: ${profile.weight_kg || 68} kg / ${profile.height_cm || 175} cm, Aktivitas: ${profile.activity_level || 'Aktif'}
   - Target Harian: ${profile.daily_calorie_target || 1850} kcal, Protein: ${profile.protein_target_g || 140}g, Karbo: ${profile.carbs_target_g || 210}g, Lemak: ${profile.fat_target_g || 50}g, Serat: ${profile.fiber_target_g || 25}g
   - Status Reminder: Lunch=${profile.reminder_lunch_enabled}, Hydration=${profile.reminder_hydration_enabled}
3. Asupan Masuk Hari Ini (${todayStr}):
   ${todayLog ? `Kalori: ${todayLog.calories} kcal, Protein: ${todayLog.protein_g}g, Karbo: ${todayLog.carbs_g}g, Serat: ${todayLog.fiber_g}g` : 'Belum ada log masuk hari ini (estimasi 0 kcal).'}
4. Batch PO Aktif Minggu Ini:
   ${activeBatch ? `${activeBatch.batch_label} (${activeBatch.period_label}): ${activeBatch.title}, Sisa slot: ${activeBatch.total_quota - activeBatch.booked_quota}` : 'Batch PO Mingguan Kukusyuk Aktif'}
5. Daftar Menu Kukusyuk Tersedia:
   ${JSON.stringify(recMenus || [])}
6. Jika user mengirim foto makanan, estimasikan kalori, protein, dan berikan highlight_tag serta tip singkat.
7. Jika user meminta set pengingat/reminder jam tertentu, isi field reminder_set (misal "11.45 WIB"), jika tidak isi null.
`.trim();

    const conversationHistory = (recentChats || [])
      .reverse()
      .map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const currentUserParts: any[] = [{ text: userMessage }];

    if (imageBase64) {
      const matches = imageBase64.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
      const mimeType = matches ? matches[1] : 'image/jpeg';
      const base64Data = matches ? matches[2] : imageBase64;
      currentUserParts.push({
        inlineData: {
          mimeType,
          data: base64Data,
        },
      });
    }

    // 4. Panggil Google Gemini API (gemini-2.5-flash)
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiApiKey}`;

    const geminiPayload = {
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        ...conversationHistory,
        {
          role: 'user',
          parts: currentUserParts,
        },
      ],
      generationConfig: {
        temperature: 0.3,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            reply_text: {
              type: 'STRING',
              description: 'Balasan ramah, singkat, bahasa Indonesia kasual mahasiswa',
            },
            structured_card: {
              type: 'OBJECT',
              properties: {
                menu_name: { type: 'STRING', nullable: true },
                calories_kcal: { type: 'NUMBER', nullable: true },
                protein_g: { type: 'NUMBER', nullable: true },
                highlight_tag: { type: 'STRING', nullable: true },
                tip: { type: 'STRING', nullable: true },
                reminder_set: { type: 'STRING', nullable: true },
              },
              required: ['menu_name', 'calories_kcal', 'protein_g', 'highlight_tag', 'tip', 'reminder_set'],
            },
          },
          required: ['reply_text', 'structured_card'],
        },
      },
    };

    const geminiResp = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(geminiPayload),
    });

    if (!geminiResp.ok) {
      const errBody = await geminiResp.text();
      throw new Error(`Gemini API error (${geminiResp.status}): ${errBody}`);
    }

    const geminiJson = await geminiResp.json();
    const rawText = geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) {
      throw new Error('Empty response from Gemini API');
    }

    const parsedResult = JSON.parse(rawText);

    // 5. Simpan balasan AI ke ai_chat_messages
    await supabaseClient.from('ai_chat_messages').insert({
      user_id: user.id,
      role: 'assistant',
      content: parsedResult.reply_text,
      structured_card: parsedResult.structured_card,
    });

    return new Response(JSON.stringify(parsedResult), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err: any) {
    console.error('nutribot-chat error:', err);
    return new Response(
      JSON.stringify({
        error: err?.message || 'Internal Server Error',
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
