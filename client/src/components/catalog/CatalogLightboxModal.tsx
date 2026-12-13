import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  ApartmentAttributes,
  CATEGORY_META,
  CATEGORY_TO_ROUTE,
  CarAttributes,
  ListingRecord,
  MotoAttributes,
  VillaAttributes,
  translateAttrValue,
} from '@nomad/shared';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { buildWhatsAppBookingUrl } from '../../lib/whatsapp';
import { getDefaultDateRange } from '../booking/DateRangeCalendar';
import { buildMediaItems } from '../detail/MediaGalleryLightbox';

gsap.registerPlugin(useGSAP);

interface CatalogLightboxModalProps {
  listing: ListingRecord | null;
  onClose: () => void;
}

function getListingHighlights(listing: ListingRecord): Array<{ icon: string; text: string }> {
  if (listing.category === 'CAR') {
    const attrs = listing.attributes as CarAttributes;
    return [
      {
        icon: 'speed',
        text: `${attrs.horsepower ? `${attrs.horsepower} ch · ` : ''}${translateAttrValue(attrs.transmission)} · ${translateAttrValue(attrs.fuelType)}`,
      },
      {
        icon: 'flight_land',
        text: listing.features[0] || 'Livraison Aéroport Menara (RAK) ou Riad',
      },
      {
        icon: 'verified_user',
        text: `${attrs.seats} places · ${attrs.luggageBags} bagages · Assurance incluse`,
      },
    ];
  }

  if (listing.category === 'MOTO') {
    const attrs = listing.attributes as MotoAttributes;
    return [
      {
        icon: 'two_wheeler',
        text: `${attrs.engineCc} cm³ · ${translateAttrValue(attrs.motoType)} · Permis ${attrs.licenseRequired}`,
      },
      {
        icon: 'sports_motorsports',
        text: listing.features[0] || '2 casques, gants & antivol inclus',
      },
      {
        icon: 'map',
        text: listing.features[1] || 'Livraison Hôtel / Riad à Marrakech',
      },
    ];
  }

  if (listing.category === 'VILLA') {
    const attrs = listing.attributes as VillaAttributes;
    return [
      {
        icon: 'king_bed',
        text: `${attrs.bedrooms} suites · Jusqu’à ${attrs.maxGuests} voyageurs`,
      },
      {
        icon: 'pool',
        text: `${translateAttrValue(attrs.poolType)} · Domaine ${attrs.landAreaSqm.toLocaleString('fr-FR')} m²`,
      },
      {
        icon: 'restaurant',
        text: listing.features[0] || 'Conciergerie privée & chef sur demande',
      },
    ];
  }

  const attrs = listing.attributes as ApartmentAttributes;
  return [
    {
      icon: 'apartment',
      text: `${attrs.bedrooms} chambres · ${attrs.areaSqm} m² · Étage ${attrs.floor}`,
    },
    {
      icon: 'wifi',
      text: `Fibre ${attrs.wifiSpeedMbps ?? 300} Mbps · Climatisation`,
    },
    {
      icon: 'local_parking',
      text: listing.features[0] || 'Parking privé & sécurité 24h/24',
    },
  ];
}

export function CatalogLightboxModal({ listing, onClose }: CatalogLightboxModalProps) {
  const { formatPrice } = useAppPreferences();
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);

  const backdropRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const mainImgRef = useRef<HTMLImageElement>(null);

  const mediaItems = listing
    ? buildMediaItems(listing.images, listing.videos, CATEGORY_META[listing.category].heroImage)
    : [];

  useEffect(() => {
    setActiveMediaIndex(0);
  }, [listing?.id]);

  useEffect(() => {
    if (!listing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && mediaItems.length > 1) {
        setActiveMediaIndex((prev) => (prev + 1) % mediaItems.length);
      } else if (e.key === 'ArrowLeft' && mediaItems.length > 1) {
        setActiveMediaIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listing, onClose, mediaItems.length]);

  useGSAP(
    () => {
      if (!listing) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (backdropRef.current) {
          gsap.fromTo(
            backdropRef.current,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.28, ease: 'power2.out' },
          );
        }
        if (dialogRef.current) {
          gsap.fromTo(
            dialogRef.current,
            { scale: 0.94, y: 18, autoAlpha: 0 },
            {
              scale: 1,
              y: 0,
              autoAlpha: 1,
              duration: 0.42,
              ease: 'power3.out',
              clearProps: 'transform',
            },
          );
        }
        gsap.from('.popup-highlight-row', {
          x: 12,
          autoAlpha: 0,
          duration: 0.35,
          stagger: 0.06,
          delay: 0.12,
          ease: 'power2.out',
          clearProps: 'transform',
        });
      });
      return () => mm.revert();
    },
    { scope: backdropRef, dependencies: [listing?.id] },
  );

  useGSAP(
    () => {
      if (!listing || !mainImgRef.current) return;
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.fromTo(
          mainImgRef.current,
          { autoAlpha: 0.4, scale: 1.03 },
          { autoAlpha: 1, scale: 1, duration: 0.38, ease: 'power2.out', clearProps: 'transform' },
        );
      });
      return () => mm.revert();
    },
    { scope: backdropRef, dependencies: [activeMediaIndex, listing?.id] },
  );

  if (!listing) return null;

  const meta = CATEGORY_META[listing.category];
  const routeSlug = CATEGORY_TO_ROUTE[listing.category];
  const detailPath = `/${routeSlug}/${listing.slug}`;
  const activeItem = mediaItems[activeMediaIndex] ?? mediaItems[0];
  const highlights = getListingHighlights(listing);
  const activeImageUrl = activeItem?.kind === 'image' ? activeItem.src : listing.images[0];
  const defaultRange = getDefaultDateRange(3);
  const whatsappUrl = buildWhatsAppBookingUrl({
    title: listing.title,
    detailPath,
    imageUrl: activeImageUrl,
    neighborhood: listing.neighborhood,
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
    days: 3,
    unitLabel: meta.unitLabel,
    pricePerDayMad: listing.pricePerDay,
    totalMad: listing.pricePerDay * 3,
    totalEurFormatted: formatPrice(listing.pricePerDay * 3, 'EUR'),
  });

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-popup-title"
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md lg:p-10 bg-dark-background/65 backdrop-blur-md"
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-4xl bg-light-surface dark:bg-dark-surface rounded-xl overflow-hidden shadow-2xl border border-light-outline-variant/60 dark:border-dark-outline-variant grid grid-cols-1 lg:grid-cols-12 max-h-[92vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer l’aperçu photo"
          className="absolute top-4 right-4 z-20 liquid-glass w-10 h-10 rounded-md flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:scale-105 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            close
          </span>
        </button>

        {/* Left: High-Res Photo / Video + Airbnb Arrows */}
        <div className="lg:col-span-7 relative bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col">
          <div className="relative aspect-[4/3] lg:aspect-auto lg:h-[460px] w-full overflow-hidden">
            {activeItem?.kind === 'video' ? (
              <video
                key={activeItem.src}
                src={activeItem.src}
                poster={activeItem.poster}
                controls
                autoPlay
                playsInline
                className="w-full h-full object-cover bg-dark-background"
              />
            ) : (
              <img
                ref={mainImgRef}
                src={activeItem?.src}
                alt={`${listing.title} — média ${activeMediaIndex + 1}`}
                className="w-full h-full object-cover"
              />
            )}

            {mediaItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveMediaIndex((prev) => (prev - 1 + mediaItems.length) % mediaItems.length)
                  }
                  aria-label="Média précédent"
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-10 liquid-glass w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:scale-105 transition-transform"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_left
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMediaIndex((prev) => (prev + 1) % mediaItems.length)}
                  aria-label="Média suivant"
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-10 liquid-glass w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:scale-105 transition-transform"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
              </>
            )}

            <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-dark-background/75 backdrop-blur-sm px-2.5 py-1 font-mono text-mono-sm text-dark-on-surface tabular-nums">
              {activeMediaIndex + 1} / {mediaItems.length}
            </span>
          </div>
          {mediaItems.length > 1 && (
            <div className="flex items-center gap-2 p-3 bg-light-surface dark:bg-dark-surface border-t border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto no-scrollbar">
              {mediaItems.map((item, idx) => {
                const videoOrdinal =
                  item.kind === 'video'
                    ? mediaItems.slice(0, idx + 1).filter((m) => m.kind === 'video').length
                    : 0;
                return (
                  <button
                    key={`${item.kind}-${item.src}-${idx}`}
                    type="button"
                    onClick={() => setActiveMediaIndex(idx)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-sm font-label text-label-sm transition-colors shrink-0 ${
                      idx === activeMediaIndex
                        ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {item.kind === 'video' && (
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                        play_circle
                      </span>
                    )}
                    <span>
                      {item.kind === 'video' ? `Vidéo ${videoOrdinal}` : `Photo ${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Highlights & Action */}
        <div className="lg:col-span-5 p-gutter-lg lg:p-gutter-xl flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <span className="font-mono text-mono-sm uppercase tracking-widest text-terracotta dark:text-dark-secondary">
              {meta.labelPlural} · {listing.neighborhood}
            </span>
            <h2
              id="catalog-popup-title"
              className="font-display text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface pr-8"
            >
              {listing.title}
            </h2>

            <div className="flex flex-col gap-3 pt-2">
              {highlights.map((h) => (
                <div
                  key={h.text}
                  className="popup-highlight-row flex items-center gap-3 text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  <span
                    className="material-symbols-outlined text-[20px] text-terracotta dark:text-dark-secondary shrink-0"
                    aria-hidden="true"
                  >
                    {h.icon}
                  </span>
                  <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {h.text}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-light-outline-variant dark:border-dark-outline-variant pt-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                TARIF / {meta.unitLabel.toUpperCase()}
              </span>
              <div className="text-right">
                <span className="font-display text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {formatPrice(listing.pricePerDay)}
                </span>
                <span className="block font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  {formatPrice(listing.pricePerDay, 'EUR')} / {meta.unitLabel}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                onClick={onClose}
                className="creative-btn w-full inline-flex items-center justify-center gap-2 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-3.5 font-label text-label-lg"
              >
                <span>Réserver maintenant</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  north_east
                </span>
              </a>
              <Link
                to={detailPath}
                onClick={onClose}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant px-5 py-2.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors"
              >
                <span>Voir la fiche complète</span>
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
