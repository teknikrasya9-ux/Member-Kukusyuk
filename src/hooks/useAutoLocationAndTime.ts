import { useState, useEffect, useCallback, useRef } from 'react';

export type LocationSource = 'gps' | 'ip' | 'offline' | 'fallback';

export interface AutoLocationAndTimeResult {
  /** Nama lokasi hasil deteksi, misal: "Gubeng, Surabaya" atau "Surabaya" */
  locationLabel: string;
  /** True selama proses GPS / Reverse Geocode / IP fallback berlangsung */
  isLoadingLocation: boolean;
  /** Sumber lokasi saat ini */
  locationSource: LocationSource;
  /** Status koneksi offline browser */
  isOffline: boolean;
  /** Koordinat GPS/Wi-Fi jika tersedia */
  coordinates: { latitude: number; longitude: number } | null;
  /** Format singkat: "Hari Ini 17:00" */
  shortTimeText: string;
  /** Format lengkap: "Senin, 14 Des • 17:00 WIB" */
  fullDateTimeText: string;
  /** Format jam dengan detik: "17:00:05 WIB" (berguna untuk tooltip) */
  exactTimeWithSeconds: string;
  /** Fungsi untuk memicu deteksi ulang lokasi secara manual */
  refreshLocation: () => void;
}

interface UseAutoLocationOptions {
  /** Teks cadangan apabila offline atau semua metode gagal (opsional) */
  fallbackLocation?: string;
}

function getIndonesianTimezoneLabel(date: Date): string {
  const offsetHours = -date.getTimezoneOffset() / 60;
  if (offsetHours === 7) return 'WIB';
  if (offsetHours === 8) return 'WITA';
  if (offsetHours === 9) return 'WIT';
  return 'WIB';
}

function formatClockParts(date: Date) {
  const tz = getIndonesianTimezoneLabel(date);

  // Format HH:MM dan HH:MM:SS menggunakan locale id-ID (normalisasi pemisah titik menjadi titik dua)
  const hmRaw = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
  const hm = hmRaw.replace(/\./g, ':');

  const hmsRaw = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
  const hms = hmsRaw.replace(/\./g, ':');

  // Format hari & tanggal lokal Indonesia: "Senin, 14 Des"
  const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
  const dayMonth = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
  }).format(date);

  return {
    shortTimeText: `Hari Ini ${hm}`,
    fullDateTimeText: `${weekday}, ${dayMonth} • ${hm} ${tz}`,
    exactTimeWithSeconds: `${hms} ${tz}`,
  };
}

function formatLocalityAndCity(locality?: string, city?: string, region?: string): string | null {
  const cleanLocality = (locality || '').trim();
  const cleanCity = (city || '').trim();
  const cleanRegion = (region || '').trim();

  if (cleanLocality && cleanCity) {
    if (cleanLocality.toLowerCase() === cleanCity.toLowerCase()) {
      return cleanCity;
    }
    return `${cleanLocality}, ${cleanCity}`;
  }

  if (cleanLocality && cleanRegion) {
    return `${cleanLocality}, ${cleanRegion}`;
  }

  return cleanCity || cleanLocality || cleanRegion || null;
}

export function useAutoLocationAndTime(
  options?: UseAutoLocationOptions
): AutoLocationAndTimeResult {
  const fallbackText = options?.fallbackLocation || 'Lokasi Tidak Tersedia';

  // 1. State Waktu Real-Time
  const [now, setNow] = useState<Date>(() => new Date());

  // 2. State Deteksi Lokasi Hybrid
  const [locationLabel, setLocationLabel] = useState<string>('Mendeteksi lokasi...');
  const [isLoadingLocation, setIsLoadingLocation] = useState<boolean>(true);
  const [locationSource, setLocationSource] = useState<LocationSource>('fallback');
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [coordinates, setCoordinates] = useState<{ latitude: number; longitude: number } | null>(
    null
  );

  const abortControllerRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef<boolean>(true);

  // Interval 1 detik untuk jam real-time dengan cleanup anti memory-leak
  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  // Fungsi utama deteksi lokasi (Hybrid: Geolocation + BigDataCloud -> Fallback IP ipapi.co)
  const detectLocation = useCallback(async () => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;

    // Batalkan request sebelumnya jika masih berjalan
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // Cek status offline terlebih dahulu
    if (!navigator.onLine) {
      if (isMountedRef.current) {
        setIsOffline(true);
        setIsLoadingLocation(false);
        setLocationSource('offline');
        setLocationLabel('Offline • Lokasi Tidak Aktif');
      }
      return;
    }

    if (isMountedRef.current) {
      setIsOffline(false);
      setIsLoadingLocation(true);
      setLocationLabel('Mendeteksi lokasi...');
    }

    // Helper Prioritas 2: Fallback berbasis IP menggunakan ipapi.co
    const fetchIpFallback = async (): Promise<boolean> => {
      try {
        const response = await fetch('https://ipapi.co/json/', {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data = await response.json();
        const ipCity = (data?.city || data?.region || '').trim();

        if (ipCity && isMountedRef.current && !controller.signal.aborted) {
          const regionShort = (data?.region || '').trim();
          const label =
            data?.city && regionShort && data.city.toLowerCase() !== regionShort.toLowerCase()
              ? `${data.city}, ${regionShort}`
              : ipCity;

          setLocationLabel(label);
          setLocationSource('ip');
          setIsLoadingLocation(false);
          return true;
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') return true;
      }
      return false;
    };

    // Prioritas 1: Browser Geolocation (GPS / Wi-Fi) + Reverse Geocoding BigDataCloud
    if ('geolocation' in navigator) {
      try {
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 8000,
            maximumAge: 5 * 60 * 1000, // Cache 5 menit agar responsif
          });
        });

        if (controller.signal.aborted || !isMountedRef.current) return;

        const { latitude, longitude } = position.coords;
        setCoordinates({ latitude, longitude });

        const reverseUrl = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
          latitude
        )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=id`;

        const geoRes = await fetch(reverseUrl, {
          signal: controller.signal,
          headers: { Accept: 'application/json' },
        });

        if (geoRes.ok) {
          const geoData = await geoRes.json();
          const areaName = formatLocalityAndCity(
            geoData?.locality,
            geoData?.city,
            geoData?.principalSubdivision
          );

          if (areaName && isMountedRef.current && !controller.signal.aborted) {
            setLocationLabel(areaName);
            setLocationSource('gps');
            setIsLoadingLocation(false);
            return;
          }
        }
      } catch {
        // Jika PERMISSION_DENIED, TIMEOUT, atau reverse geocode gagal -> lanjut ke Prioritas 2 (IP Fallback)
      }
    }

    if (controller.signal.aborted || !isMountedRef.current) return;

    // Jalankan Prioritas 2 (IP Geolocation Fallback)
    const ipSuccess = await fetchIpFallback();

    if (!ipSuccess && isMountedRef.current && !controller.signal.aborted) {
      const currentlyOffline = !navigator.onLine;
      setIsOffline(currentlyOffline);
      setLocationSource(currentlyOffline ? 'offline' : 'fallback');
      setLocationLabel(currentlyOffline ? 'Offline • Lokasi Tidak Aktif' : fallbackText);
      setIsLoadingLocation(false);
    }
  }, [fallbackText]);

  // Jalankan deteksi lokasi saat mount & pantau perubahan status online/offline
  useEffect(() => {
    isMountedRef.current = true;
    detectLocation();

    const handleOnline = () => {
      if (isMountedRef.current) {
        setIsOffline(false);
        detectLocation();
      }
    };

    const handleOffline = () => {
      if (isMountedRef.current) {
        setIsOffline(true);
        setIsLoadingLocation(false);
        setLocationSource('offline');
        setLocationLabel('Offline • Lokasi Tidak Aktif');
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      isMountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [detectLocation]);

  const { shortTimeText, fullDateTimeText, exactTimeWithSeconds } = formatClockParts(now);

  return {
    locationLabel,
    isLoadingLocation,
    locationSource,
    isOffline,
    coordinates,
    shortTimeText,
    fullDateTimeText,
    exactTimeWithSeconds,
    refreshLocation: detectLocation,
  };
}
