import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface MediaItem {
  kind: 'image' | 'video';
  src: string;
  poster?: string;
}

export function buildMediaItems(
  images: string[],
  videos?: string[],
  fallbackPoster?: string,
): MediaItem[] {
  const safeImages = images.length > 0 ? images : fallbackPoster ? [fallbackPoster] : [];
  const poster = safeImages[0] ?? fallbackPoster;

  const imageItems: MediaItem[] = safeImages.map((src) => ({
    kind: 'image',
    src,
  }));

  const videoItems: MediaItem[] = (videos ?? [])
    .filter((src) => Boolean(src && src.trim()))
    .map((src) => ({
      kind: 'video',
      src,
      poster,
    }));

  return [...imageItems, ...videoItems];
}

interface MediaGalleryLightboxProps {
  open: boolean;
  title: string;
  items: MediaItem[];
  initialIndex: number;
  onClose: () => void;
}

type MediaFilter = 'all' | 'image' | 'video';

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.5;

export function MediaGalleryLightbox({
  open,
  title,
  items,
  initialIndex,
  onClose,
}: MediaGalleryLightboxProps) {
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoom, setZoom] = useState(1);

  const touchStartXRef = useRef<number | null>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const stageRef = useRef<HTMLDivElement>(null);

  const imageCount = useMemo(() => items.filter((i) => i.kind === 'image').length, [items]);
  const videoCount = useMemo(() => items.filter((i) => i.kind === 'video').length, [items]);

  const visibleItems = useMemo(() => {
    if (mediaFilter === 'all') return items;
    return items.filter((item) => item.kind === mediaFilter);
  }, [items, mediaFilter]);

  useEffect(() => {
    if (!open) return;
    setMediaFilter('all');
    const clamped = Math.max(0, Math.min(initialIndex, Math.max(0, items.length - 1)));
    setCurrentIndex(clamped);
    setZoom(1);
  }, [open, initialIndex, items.length]);

  useEffect(() => {
    setZoom(1);
  }, [currentIndex, mediaFilter]);

  useEffect(() => {
    if (currentIndex >= visibleItems.length && visibleItems.length > 0) {
      setCurrentIndex(0);
    }
  }, [currentIndex, visibleItems.length]);

  const goPrev = () => {
    if (visibleItems.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + visibleItems.length) % visibleItems.length);
  };

  const goNext = () => {
    if (visibleItems.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % visibleItems.length);
  };

  const zoomIn = () => setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
  const zoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
  const resetZoom = () => setZoom(MIN_ZOOM);

  const active = visibleItems[currentIndex] ?? visibleItems[0];
  const isImageActive = active?.kind === 'image';

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && visibleItems.length > 1) {
        setCurrentIndex((prev) => (prev + 1) % visibleItems.length);
      } else if (e.key === 'ArrowLeft' && visibleItems.length > 1) {
        setCurrentIndex((prev) => (prev - 1 + visibleItems.length) % visibleItems.length);
      } else if (isImageActive && (e.key === '+' || e.key === '=')) {
        e.preventDefault();
        setZoom((z) => Math.min(MAX_ZOOM, Number((z + ZOOM_STEP).toFixed(2))));
      } else if (isImageActive && (e.key === '-' || e.key === '_')) {
        e.preventDefault();
        setZoom((z) => Math.max(MIN_ZOOM, Number((z - ZOOM_STEP).toFixed(2))));
      } else if (isImageActive && e.key === '0') {
        e.preventDefault();
        setZoom(MIN_ZOOM);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose, visibleItems.length, isImageActive]);

  useEffect(() => {
    if (!open) return;
    const activeThumb = thumbRefs.current[currentIndex];
    activeThumb?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }, [open, currentIndex]);

  if (!open || items.length === 0 || !active) return null;

  const handleFilterChange = (nextFilter: MediaFilter) => {
    setMediaFilter(nextFilter);
    setCurrentIndex(0);
    setZoom(MIN_ZOOM);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (zoom > 1) return;
    touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (zoom > 1) {
      touchStartXRef.current = null;
      return;
    }
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX;
    touchStartXRef.current = null;
    if (startX === null || endX === undefined || visibleItems.length <= 1) return;
    const deltaX = endX - startX;
    if (deltaX <= -45) {
      goNext();
    } else if (deltaX >= 45) {
      goPrev();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Galerie médias : ${title}`}
      className="fixed inset-0 z-[70] flex flex-col bg-dark-background/75 backdrop-blur-md text-dark-on-surface"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2.5 px-3 sm:px-6 py-3 bg-dark-background/30 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full bg-dark-background/40 border border-white/15 px-3.5 py-1.5 font-label text-label-sm text-dark-on-surface hover:bg-dark-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
            <span>Fermer</span>
          </button>
          <span className="font-title text-title-md text-dark-on-surface truncate hidden md:inline">
            {title}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
            {currentIndex + 1} / {visibleItems.length}
          </span>
          {active.kind === 'video' && (
            <span className="rounded-full bg-dark-secondary/15 border border-dark-secondary/35 px-2.5 py-0.5 font-label text-label-sm text-dark-secondary">
              Vidéo
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isImageActive && (
            <div
              role="group"
              aria-label="Contrôles de zoom"
              className="inline-flex items-center gap-0.5 rounded-full bg-dark-background/40 border border-white/15 p-0.5"
            >
              <button
                type="button"
                onClick={zoomOut}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Dézoomer l’image"
                className="w-8 h-8 rounded-full flex items-center justify-center text-dark-on-surface hover:bg-white/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  zoom_out
                </span>
              </button>
              <button
                type="button"
                onClick={resetZoom}
                aria-label="Réinitialiser le zoom"
                className="px-2 py-1 font-mono text-mono-sm text-dark-on-surface tabular-nums hover:text-dark-secondary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={zoomIn}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoomer sur l’image"
                className="w-8 h-8 rounded-full flex items-center justify-center text-dark-on-surface hover:bg-white/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  zoom_in
                </span>
              </button>
            </div>
          )}

          {imageCount > 0 && videoCount > 0 && (
            <div className="flex items-center gap-1 rounded-full bg-dark-background/40 border border-white/15 p-0.5">
              <button
                type="button"
                onClick={() => handleFilterChange('all')}
                className={`rounded-full px-2.5 py-1 font-label text-label-sm transition-colors ${
                  mediaFilter === 'all'
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                Tout ({items.length})
              </button>
              <button
                type="button"
                onClick={() => handleFilterChange('image')}
                className={`rounded-full px-2.5 py-1 font-label text-label-sm transition-colors ${
                  mediaFilter === 'image'
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                Photos ({imageCount})
              </button>
              <button
                type="button"
                onClick={() => handleFilterChange('video')}
                className={`rounded-full px-2.5 py-1 font-label text-label-sm transition-colors ${
                  mediaFilter === 'video'
                    ? 'bg-dark-primary text-dark-on-primary'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                Vidéos ({videoCount})
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Center Stage */}
      <div
        ref={stageRef}
        onClick={(e) => {
          if (e.target === stageRef.current) onClose();
        }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 min-h-0 flex items-center justify-center px-2 sm:px-14 py-2 overflow-hidden"
      >
        {visibleItems.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Média précédent"
            className="absolute left-1 sm:left-4 z-20 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center bg-transparent border-0 text-dark-on-surface/90 hover:text-dark-on-surface hover:scale-110 transition-transform drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary rounded-full"
          >
            <span className="material-symbols-outlined text-display-lg-mobile sm:text-headline-lg" aria-hidden="true">
              chevron_left
            </span>
          </button>
        )}

        <div
          className={`relative flex items-center justify-center max-w-full max-h-full ${
            zoom > 1 ? 'overflow-auto no-scrollbar w-full h-full' : ''
          }`}
        >
          {active.kind === 'video' ? (
            <video
              key={active.src}
              src={active.src}
              poster={active.poster}
              controls
              autoPlay
              playsInline
              className="max-h-[80dvh] max-w-[96vw] sm:max-w-[90vw] rounded-xl bg-dark-background shadow-2xl border border-white/15"
            />
          ) : (
            <img
              key={active.src}
              src={active.src}
              alt={`${title} — média ${currentIndex + 1}`}
              onDoubleClick={() => setZoom((z) => (z > 1 ? MIN_ZOOM : 2))}
              style={{ transform: `scale(${zoom})` }}
              className={`max-h-[80dvh] max-w-[96vw] sm:max-w-[90vw] rounded-xl object-contain select-none shadow-2xl transition-transform duration-200 origin-center ${
                zoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'
              }`}
            />
          )}
        </div>

        {visibleItems.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Média suivant"
            className="absolute right-1 sm:right-4 z-20 w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center bg-transparent border-0 text-dark-on-surface/90 hover:text-dark-on-surface hover:scale-110 transition-transform drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary rounded-full"
          >
            <span className="material-symbols-outlined text-display-lg-mobile sm:text-headline-lg" aria-hidden="true">
              chevron_right
            </span>
          </button>
        )}
      </div>

      {/* Bottom Filmstrip */}
      {visibleItems.length > 1 && (
        <footer className="bg-dark-background/30 border-t border-white/10 px-4 py-2.5">
          <div className="flex items-center justify-start sm:justify-center gap-2.5 overflow-x-auto no-scrollbar max-w-5xl mx-auto py-0.5">
            {visibleItems.map((item, idx) => {
              const isSelected = idx === currentIndex;
              return (
                <button
                  key={`${item.kind}-${item.src}-${idx}`}
                  ref={(el) => {
                    thumbRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Afficher ${item.kind === 'video' ? 'la vidéo' : 'la photo'} ${idx + 1}`}
                  aria-current={isSelected ? 'true' : undefined}
                  className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dark-secondary ${
                    isSelected
                      ? 'ring-2 ring-dark-secondary opacity-100'
                      : 'opacity-55 hover:opacity-90'
                  }`}
                >
                  {item.kind === 'video' ? (
                    <>
                      {item.poster ? (
                        <img
                          src={item.poster}
                          alt={`Aperçu vidéo ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <video
                          src={item.src}
                          muted
                          preload="metadata"
                          className="w-full h-full object-cover bg-dark-background"
                        />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-dark-background/45">
                        <span
                          className="material-symbols-outlined text-title-lg text-dark-on-surface"
                          aria-hidden="true"
                        >
                          play_circle
                        </span>
                      </span>
                    </>
                  ) : (
                    <img
                      src={item.src}
                      alt={`Miniature ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </footer>
      )}
    </div>
  );
}
