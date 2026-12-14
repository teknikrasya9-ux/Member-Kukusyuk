import React from 'react';
import { Clock, Loader2, MapPin, WifiOff } from 'lucide-react';
import { useAutoLocationAndTime } from '../../hooks/useAutoLocationAndTime';

export interface AutoLocationTimeBadgeProps {
  /** Teks lokasi cadangan jika pengguna offline dan semua deteksi gagal */
  fallbackLocation?: string;
  /** Pilihan tampilan waktu: 'full' ("Senin, 14 Des • 17:00 WIB") atau 'short' ("Hari Ini 17:00") */
  timeFormat?: 'full' | 'short';
  /** Tambahan className opsional */
  className?: string;
}

export const AutoLocationTimeBadge: React.FC<AutoLocationTimeBadgeProps> = ({
  fallbackLocation = 'Surabaya',
  timeFormat = 'full',
  className = '',
}) => {
  const {
    locationLabel,
    isLoadingLocation,
    locationSource,
    isOffline,
    shortTimeText,
    fullDateTimeText,
    exactTimeWithSeconds,
    refreshLocation,
  } = useAutoLocationAndTime({ fallbackLocation });

  const displayedTime = timeFormat === 'short' ? shortTimeText : fullDateTimeText;

  const sourceHint =
    locationSource === 'gps'
      ? 'Terdeteksi akurat via GPS / Wi-Fi (Klik untuk perbarui)'
      : locationSource === 'ip'
      ? 'Terdeteksi otomatis via jaringan IP (Klik untuk coba ulang GPS)'
      : isOffline
      ? 'Perangkat sedang offline'
      : 'Klik untuk mendeteksi ulang lokasi';

  return (
    <div
      className={`bg-stone-900/95 dark:bg-zinc-900/95 backdrop-blur-md border border-stone-700/80 dark:border-zinc-700/80 text-stone-100 px-3.5 py-1.5 rounded-full inline-flex items-center gap-2.5 text-xs font-medium shadow-md transition-all ${className}`}
      data-purpose="auto-location-time-header-pill"
    >
      {/* Bagian Kiri: Ikon Pin Lokasi + Nama Daerah */}
      <button
        type="button"
        onClick={refreshLocation}
        disabled={isLoadingLocation}
        title={sourceHint}
        className="inline-flex items-center gap-1.5 text-left hover:text-amber-300 disabled:cursor-wait transition-colors cursor-pointer focus:outline-none group min-w-0"
      >
        {isLoadingLocation ? (
          <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin shrink-0" />
        ) : isOffline ? (
          <WifiOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
        ) : (
          <MapPin className="w-3.5 h-3.5 text-rose-400 group-hover:scale-110 transition-transform shrink-0" />
        )}

        <span
          className={`truncate max-w-[155px] sm:max-w-[215px] ${
            isLoadingLocation
              ? 'text-stone-300 italic animate-pulse'
              : isOffline
              ? 'text-stone-400'
              : 'text-stone-100 font-semibold'
          }`}
        >
          {locationLabel}
        </span>
      </button>

      {/* Pemisah | */}
      <span className="text-stone-600 select-none font-light" aria-hidden="true">
        |
      </span>

      {/* Bagian Kanan: Ikon Jam + Waktu Real-Time */}
      <div
        className="inline-flex items-center gap-1.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold text-[11px] px-2 py-0.5 rounded-md shrink-0 tabular-nums"
        title={`Waktu Real-Time: ${exactTimeWithSeconds}`}
      >
        <Clock className="w-3 h-3 text-emerald-400 shrink-0" />
        <span>{displayedTime}</span>
      </div>
    </div>
  );
};
