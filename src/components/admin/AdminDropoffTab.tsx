import React, { useState } from 'react';
import { CheckCircle2, MapPin, Plus, Save, Truck, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { DeliveryZone, DropoffDelivery, DropoffTracker } from '../../types/vip';

interface AdminDropoffTabProps {
  trackers: DropoffTracker[];
  zones: DeliveryZone[];
  deliveries: DropoffDelivery[];
  onRefresh: () => Promise<void>;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const AdminDropoffTab: React.FC<AdminDropoffTabProps> = ({
  trackers,
  zones,
  deliveries,
  onRefresh,
  onShowToast,
}) => {
  const [selectedTrackerId, setSelectedTrackerId] = useState<string>(trackers[0]?.id || '');
  const activeTracker = trackers.find((t) => t.id === selectedTrackerId) || trackers[0];

  const [step, setStep] = useState<number>(activeTracker?.current_step || 2);
  const [progress, setProgress] = useState<number>(activeTracker?.progress_percent || 78);
  const [street, setStreet] = useState<string>(activeTracker?.current_street || 'Jl. Kertajaya Indah');
  const [tempC, setTempC] = useState<number>(activeTracker?.thermal_temp_c || 68);
  const [etaExact, setEtaExact] = useState<string>(activeTracker?.eta_exact || '11:50 WIB');
  const [courierName, setCourierName] = useState<string>(
    activeTracker?.courier_name || 'Mas Bagus Prasetyo'
  );
  const [courierWa, setCourierWa] = useState<string>(
    activeTracker?.courier_wa || '6281234567890'
  );

  // New Zone Form
  const [zoneName, setZoneName] = useState('');
  const [zoneArea, setZoneArea] = useState('');
  const [zoneKeywords, setZoneKeywords] = useState('');

  const handleSelectTracker = (t: DropoffTracker) => {
    setSelectedTrackerId(t.id);
    setStep(t.current_step);
    setProgress(t.progress_percent || 78);
    setStreet(t.current_street || '');
    setTempC(t.thermal_temp_c || 68);
    setEtaExact(t.eta_exact || '11:50 WIB');
    setCourierName(t.courier_name);
    setCourierWa(t.courier_wa || '6281234567890');
  };

  const handleSaveTracker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTracker) return;
    await supabase
      .from('dropoff_trackers')
      .update({
        current_step: Number(step),
        progress_percent: Number(progress),
        current_street: street,
        thermal_temp_c: Number(tempC),
        eta_exact: etaExact,
        courier_name: courierName,
        courier_wa: courierWa,
      })
      .eq('id', activeTracker.id);
    onShowToast(`Tracker ${activeTracker.campus_label} diperbarui!`, 'success');
    await onRefresh();
  };

  const handleUploadProof = async (deliveryId: string, file: File) => {
    try {
      const path = `proof-${deliveryId}-${Date.now()}.${file.name.split('.').pop() || 'jpg'}`;
      await supabase.storage.from('dropoff-proofs').upload(path, file);
      const { data: urlData } = await supabase.storage
        .from('dropoff-proofs')
        .createSignedUrl(path, 86400);
      await supabase
        .from('dropoff_deliveries')
        .update({
          status: 'Selesai',
          proof_photo_url: urlData?.signedUrl || path,
        })
        .eq('id', deliveryId);
      onShowToast('Foto bukti drop-off berhasil diunggah & status diubah ke Selesai!', 'success');
      await onRefresh();
    } catch {
      onShowToast('Gagal mengunggah bukti drop-off.', 'error');
    }
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) return;
    await supabase.from('delivery_zones').insert([
      {
        name: zoneName.trim(),
        area_desc: zoneArea.trim() || 'Area Kampus Surabaya',
        distance_km: '2.5 KM',
        eta_label: '15-20 Menit',
        is_priority_hub: true,
        keywords: zoneKeywords
          .split(',')
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean),
      },
    ]);
    setZoneName('');
    setZoneArea('');
    setZoneKeywords('');
    onShowToast('Zona kampus baru ditambahkan!', 'success');
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Live Tracker Control */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00652c]">
              MODUL 4 • MONITORING DROP-OFF KURIR &amp; ZONA
            </p>
            <h2 className="font-display text-xl font-bold text-[#1b1b1e]">
              Live Tracker Kurir Kampus (Step 1–4 &amp; Suhu Thermal)
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {trackers.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTracker(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#1b1b1e] cursor-pointer ${
                  activeTracker?.id === t.id
                    ? 'bg-[#00652c] text-white'
                    : 'bg-[#f6f2f7] text-[#1b1b1e]'
                }`}
              >
                {t.campus_label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSaveTracker} className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-bold mb-1">Tahap Pengantaran (Step 1–4)</label>
            <select
              value={step}
              onChange={(e) => setStep(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs bg-white font-bold"
            >
              <option value={1}>1. Sedang Dikukus &amp; Packing</option>
              <option value={2}>2. Menuju Lobi Kampus</option>
              <option value={3}>3. Tiba di Lobi Fakultas</option>
              <option value={4}>4. Selesai Diambil Member</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Progress Perjalanan (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Suhu Thermal Bag (°C)</label>
            <input
              type="number"
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Posisi Jalan Terkini</label>
            <input
              type="text"
              value={street}
              onChange={(e) => setStreet(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">ETA Tiba</label>
            <input
              type="text"
              value={etaExact}
              onChange={(e) => setEtaExact(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Nama Kurir &amp; WA</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                className="w-1/2 px-2 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
              <input
                type="text"
                value={courierWa}
                onChange={(e) => setCourierWa(e.target.value)}
                className="w-1/2 px-2 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
              />
            </div>
          </div>
          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#15803d] text-white text-xs font-bold border-2 border-[#1b1b1e] shadow-[2px_2px_0px_#1b1b1e] cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Simpan Status Kurir
            </button>
          </div>
        </form>
      </div>

      {/* Dropoff Deliveries + Upload Proof */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex items-center gap-2">
          <Truck className="w-5 h-5 text-[#00652c]" />
          <h3 className="font-display text-lg font-bold text-[#1b1b1e]">
            Upload Foto Bukti Drop-off &amp; Status Pengantaran
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {deliveries.map((d) => (
            <div
              key={d.id}
              className="p-4 rounded-xl bg-[#f6f2f7] border-2 border-[#1b1b1e] flex items-center justify-between gap-3"
            >
              <div>
                <span className="text-[11px] font-bold text-slate-500">{d.day_title}</span>
                <p className="font-bold text-sm text-[#1b1b1e]">{d.menu_name}</p>
                <p className="text-xs text-slate-600">{d.arrival_note}</p>
                <span
                  className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-[11px] font-bold border border-[#1b1b1e] ${
                    d.status === 'Selesai'
                      ? 'bg-[#6cf8bb] text-[#004d20]'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" /> {d.status}
                </span>
              </div>
              <label className="px-3 py-2 rounded-lg bg-white border-2 border-[#1b1b1e] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 shrink-0">
                <Upload className="w-3.5 h-3.5 text-[#00652c]" />
                Foto Bukti
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUploadProof(d.id, f);
                  }}
                />
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Delivery Zones */}
      <div className="bg-white p-6 rounded-xl border-2 border-[#1b1b1e] shadow-[3px_3px_0px_#1b1b1e] space-y-4">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-[#00652c]" />
          <h3 className="font-display text-lg font-bold text-[#1b1b1e]">
            Zona Kampus &amp; Kata Kunci Alamat ({zones.length})
          </h3>
        </div>
        <form onSubmit={handleAddZone} className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            type="text"
            required
            placeholder="Nama Kampus / Zona"
            value={zoneName}
            onChange={(e) => setZoneName(e.target.value)}
            className="px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
          />
          <input
            type="text"
            placeholder="Area (contoh: Gubeng & Mulyorejo)"
            value={zoneArea}
            onChange={(e) => setZoneArea(e.target.value)}
            className="px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
          />
          <input
            type="text"
            placeholder="Keywords (pisah koma: unair, fisip)"
            value={zoneKeywords}
            onChange={(e) => setZoneKeywords(e.target.value)}
            className="px-3 py-2 rounded-lg border-2 border-[#1b1b1e] text-xs"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#00652c] text-white text-xs font-bold border-2 border-[#1b1b1e] inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Zona
          </button>
        </form>
      </div>
    </div>
  );
};
