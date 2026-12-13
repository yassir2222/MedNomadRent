import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MARRAKECH_NEIGHBORHOOD_COORDS } from '@nomad/shared';
import { useAppPreferences } from '../../context/AppPreferencesContext';

const DEFAULT_CENTER = { lat: 31.6295, lng: -7.9811 };

const LIGHT_TILE_URL = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const DARK_TILE_URL = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';

export function parseGoogleMapsCoords(input: string): { lat: number; lng: number } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const patterns = [
    /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/,
    /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /[?&](?:q|ll|center)=(?:loc:)?(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/,
    /^\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*$/,
  ];

  for (const regex of patterns) {
    const match = regex.exec(trimmed);
    if (!match) continue;
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (
      Number.isFinite(lat) &&
      Number.isFinite(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return {
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
      };
    }
  }

  return null;
}

function createPinIcon(variant: 'public' | 'dusk', isDark: boolean): L.DivIcon {
  const fill =
    variant === 'dusk'
      ? isDark
        ? '#9ea8ff'
        : '#4f5bd5'
      : isDark
        ? '#FFB596'
        : '#924622';
  const stroke = isDark ? '#161618' : '#FFFFFF';
  const core = isDark ? '#111111' : '#FFFFFF';
  const haloOpacity = isDark ? '0.28' : '0.18';

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="44" height="52" viewBox="0 0 44 52" aria-hidden="true">
      <circle cx="22" cy="40" r="10" fill="${fill}" fill-opacity="${haloOpacity}" />
      <circle cx="22" cy="40" r="4.5" fill="${fill}" fill-opacity="0.45" />
      <path d="M22 4C13.72 4 7 10.72 7 19c0 10.6 15 23.5 15 23.5S37 29.6 37 19C37 10.72 30.28 4 22 4z" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
      <circle cx="22" cy="18.5" r="5.5" fill="${core}"/>
    </svg>
  `.trim();

  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [44, 52],
    iconAnchor: [22, 42],
    popupAnchor: [0, -36],
  });
}

interface ListingLocationMapProps {
  latitude?: number | null;
  longitude?: number | null;
  neighborhood?: string;
  locationLabel?: string | null;
  editable?: boolean;
  darkMode?: boolean;
  variant?: 'public' | 'dusk';
  onChange?: (coords: { latitude: number; longitude: number } | null) => void;
  height?: number;
  className?: string;
}

export function ListingLocationMap({
  latitude,
  longitude,
  neighborhood = 'Guéliz',
  locationLabel,
  editable = false,
  darkMode,
  variant = 'public',
  onChange,
  height = 280,
  className = '',
}: ListingLocationMapProps) {
  const { theme } = useAppPreferences();
  const isDark = darkMode !== undefined ? darkMode : theme === 'dark';

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);

  onChangeRef.current = onChange;

  const hasCoords =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const fallback = MARRAKECH_NEIGHBORHOOD_COORDS[neighborhood] ?? DEFAULT_CENTER;
    const initialCenter: [number, number] = hasCoords
      ? [latitude as number, longitude as number]
      : [fallback.lat, fallback.lng];

    const map = L.map(el, {
      center: initialCenter,
      zoom: hasCoords ? 15 : 13,
      scrollWheelZoom: editable,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    if (editable) {
      map.on('click', (event: L.LeafletMouseEvent) => {
        const lat = Number(event.latlng.lat.toFixed(6));
        const lng = Number(event.latlng.lng.toFixed(6));
        onChangeRef.current?.({ latitude: lat, longitude: lng });
      });
    }

    mapRef.current = map;

    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      tileLayerRef.current?.remove();
      tileLayerRef.current = null;
      markerRef.current?.remove();
      markerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [editable]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const tileUrl = isDark ? DARK_TILE_URL : LIGHT_TILE_URL;
    tileLayerRef.current = L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(map);
  }, [isDark]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (hasCoords) {
      const lat = latitude as number;
      const lng = longitude as number;
      const pinIcon = createPinIcon(variant, isDark);

      if (!markerRef.current) {
        const marker = L.marker([lat, lng], {
          icon: pinIcon,
          draggable: editable,
        }).addTo(map);

        if (editable) {
          marker.on('dragend', () => {
            const pos = marker.getLatLng();
            onChangeRef.current?.({
              latitude: Number(pos.lat.toFixed(6)),
              longitude: Number(pos.lng.toFixed(6)),
            });
          });
        }
        markerRef.current = marker;
      } else {
        markerRef.current.setIcon(pinIcon);
        markerRef.current.setLatLng([lat, lng]);
      }

      if (!editable) {
        const popupLabel = locationLabel?.trim() || `${neighborhood}, Marrakech`;
        markerRef.current.bindPopup(popupLabel);
      }

      map.setView([lat, lng], Math.max(map.getZoom(), 14), { animate: true });
    } else {
      if (markerRef.current) {
        markerRef.current.remove();
        markerRef.current = null;
      }
      const nbCoords = MARRAKECH_NEIGHBORHOOD_COORDS[neighborhood] ?? DEFAULT_CENTER;
      map.setView([nbCoords.lat, nbCoords.lng], 13, { animate: true });
    }
  }, [hasCoords, latitude, longitude, editable, locationLabel, neighborhood, isDark, variant]);

  if (!editable && !hasCoords) {
    return null;
  }

  return (
    <div className={`relative ${className}`}>
      {!editable && hasCoords && (
        <div className="pointer-events-none absolute top-3.5 left-3.5 z-[400] max-w-[calc(100%-2rem)]">
          <div className="inline-flex items-center gap-2 rounded-full bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md border border-light-outline-variant/80 dark:border-dark-outline-variant px-3.5 py-1.5 shadow-sm">
            <span
              className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary shrink-0"
              aria-hidden="true"
            >
              location_on
            </span>
            <span className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
              {locationLabel?.trim() || `${neighborhood}, Marrakech`}
            </span>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        style={{ height: `${height}px`, width: '100%' }}
        className="relative z-0 overflow-hidden"
        aria-label={
          editable
            ? 'Carte interactive pour placer la localisation à Marrakech'
            : `Localisation de ${locationLabel || neighborhood} sur la carte`
        }
      />

      {!editable && hasCoords && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface text-body-md">
          <div className="flex flex-col min-w-0">
            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              {locationLabel?.trim() || `${neighborhood}, Marrakech`}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {neighborhood}, Marrakech · {latitude?.toFixed(4)}, {longitude?.toFixed(4)}
            </span>
          </div>

          <a
            href={`https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:border-terracotta dark:hover:border-dark-secondary transition-colors shrink-0"
          >
            <span>Ouvrir dans Google Maps</span>
            <span
              className="material-symbols-outlined text-label-lg text-terracotta dark:text-dark-secondary"
              aria-hidden="true"
            >
              open_in_new
            </span>
          </a>
        </div>
      )}
    </div>
  );
}
