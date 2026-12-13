import { useState } from 'react';
import {
  CATEGORY_META,
  CarAttributes,
  ListingRecord,
  MotoAttributes,
  translateAttrValue,
} from '@nomad/shared';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { MediaGalleryLightbox, buildMediaItems } from './MediaGalleryLightbox';
import { BookingPriceCalculator } from '../booking/BookingPriceCalculator';

interface CarMotoDetailViewProps {
  listing: ListingRecord;
}

export function CarMotoDetailView({ listing }: CarMotoDetailViewProps) {
  const { formatPrice } = useAppPreferences();
  const [activeImg, setActiveImg] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const isCar = listing.category === 'CAR';
  const carAttrs = isCar ? (listing.attributes as CarAttributes) : null;
  const motoAttrs = !isCar ? (listing.attributes as MotoAttributes) : null;
  const meta = CATEGORY_META[listing.category];
  const mediaItems = buildMediaItems(listing.images, listing.videos, meta.heroImage);

  const specGrid =
    isCar && carAttrs
      ? [
          { icon: 'branding_watermark', label: 'Marque', value: carAttrs.brand },
          { icon: 'calendar_today', label: 'Année', value: String(carAttrs.modelYear) },
          { icon: 'settings', label: 'Boîte', value: translateAttrValue(carAttrs.transmission) },
          { icon: 'local_gas_station', label: 'Carburant', value: translateAttrValue(carAttrs.fuelType) },
          { icon: 'airline_seat_recline_normal', label: 'Places', value: `${carAttrs.seats} Passagers` },
          { icon: 'luggage', label: 'Bagages', value: `${carAttrs.luggageBags} Valises` },
          ...(carAttrs.horsepower
            ? [{ icon: 'speed', label: 'Puissance', value: `${carAttrs.horsepower} ch` }]
            : []),
          { icon: 'account_balance_wallet', label: 'Caution', value: formatPrice(carAttrs.depositMad) },
        ]
      : motoAttrs
        ? [
            { icon: 'branding_watermark', label: 'Marque', value: motoAttrs.brand },
            { icon: 'calendar_today', label: 'Année', value: String(motoAttrs.modelYear) },
            { icon: 'two_wheeler', label: 'Cylindrée', value: `${motoAttrs.engineCc} cm³` },
            { icon: 'category', label: 'Catégorie', value: translateAttrValue(motoAttrs.motoType) },
            { icon: 'badge', label: 'Permis requis', value: `Permis ${motoAttrs.licenseRequired}` },
            { icon: 'account_balance_wallet', label: 'Caution', value: formatPrice(motoAttrs.depositMad) },
          ]
        : [];

  const depositMad = isCar ? carAttrs?.depositMad ?? 0 : motoAttrs?.depositMad ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
      <div className="lg:col-span-7 space-y-gutter-xl">
        <div className="space-y-3">
          <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-light-surface-container dark:bg-dark-surface-container group">
            <button
              type="button"
              onClick={() => setLightboxIndex(activeImg)}
              aria-label={`Ouvrir la galerie plein écran de ${listing.title}`}
              className="w-full h-full block cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary"
            >
              <img
                src={listing.images[activeImg] || listing.images[0]}
                alt={listing.title}
                className="w-full h-full object-cover transition-transform duration-card-reveal group-hover:scale-[1.02]"
              />
            </button>
            {isCar && listing.features.some((f) => f.includes('RAK')) ? (
              <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-light-surface dark:bg-dark-surface/90 dark:border dark:border-dark-outline-variant/80 px-3.5 py-1.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shadow-sm">
                <span className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary" aria-hidden="true">
                  flight_land
                </span>
                Livraison Aéroport RAK Disponible
              </span>
            ) : !isCar && motoAttrs ? (
              <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-light-surface dark:bg-dark-surface/90 dark:border dark:border-dark-outline-variant/80 px-3.5 py-1.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shadow-sm">
                <span className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary" aria-hidden="true">
                  two_wheeler
                </span>
                {motoAttrs.engineCc} cm³ · Permis {motoAttrs.licenseRequired}
              </span>
            ) : null}

            <button
              type="button"
              onClick={() => setLightboxIndex(activeImg)}
              className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 rounded-full bg-light-surface/95 dark:bg-dark-surface/95 border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shadow-sm hover:scale-[1.02] transition-transform"
            >
              <span className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary" aria-hidden="true">
                grid_view
              </span>
              <span>
                Afficher les {mediaItems.length} média{mediaItems.length > 1 ? 's' : ''}
              </span>
            </button>
          </div>

          {mediaItems.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {mediaItems.map((item, idx) => (
                <button
                  key={`${item.kind}-${item.src}-${idx}`}
                  type="button"
                  onClick={() => {
                    if (item.kind === 'image') setActiveImg(idx);
                    setLightboxIndex(idx);
                  }}
                  aria-label={`Ouvrir ${item.kind === 'video' ? 'la vidéo' : `la photo ${idx + 1}`}`}
                  className={`relative w-28 aspect-[16/10] rounded-md overflow-hidden shrink-0 border-2 transition-opacity cursor-zoom-in ${
                    item.kind === 'image' && activeImg === idx
                      ? 'border-terracotta dark:border-dark-secondary'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={item.kind === 'video' ? (item.poster || listing.images[0]) : item.src}
                    alt={`${listing.title} vue ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {item.kind === 'video' && (
                    <span className="absolute inset-0 flex items-center justify-center bg-dark-background/45">
                      <span className="material-symbols-outlined text-title-lg text-dark-on-surface" aria-hidden="true">
                        play_circle
                      </span>
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <section>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-3">
            Présentation du véhicule
          </h2>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            {listing.description}
          </p>
        </section>

        <section>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-4">
            Fiche technique
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-gutter-md">
            {specGrid.map((spec) => (
              <div
                key={spec.label}
                className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant/80 dark:border-dark-outline-variant p-gutter-md"
              >
                <div className="flex items-center gap-2 text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  <span className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary" aria-hidden="true">
                    {spec.icon}
                  </span>
                  <span className="font-label text-label-sm">{spec.label}</span>
                </div>
                <p className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">{spec.value}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-4">
            {isCar ? 'Livraison & Assurance incluses' : 'Casques, équipements & livraison inclus'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {listing.features.map((feat) => (
              <div
                key={feat}
                className="flex items-center gap-3 rounded-lg bg-sand-tint/60 dark:bg-dark-surface dark:border dark:border-dark-outline-variant px-4 py-3 text-on-sand-tint dark:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-title-md text-success dark:text-emerald-400" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-label text-label-lg">{feat}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl space-y-gutter-lg">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="rounded-full bg-sand-tint dark:bg-dark-secondary/15 px-3 py-0.5 font-mono text-mono-sm text-on-sand-tint dark:text-dark-secondary">
              {meta.labelSingular}
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {listing.neighborhood}, Marrakech
            </span>
          </div>
          <h1 className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface">{listing.title}</h1>
          {listing.tags && listing.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {listing.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-0.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <BookingPriceCalculator
          listing={listing}
          unitLabel="jour"
          minDays={1}
          depositMad={depositMad}
          primaryCtaLabel="Demander une réservation immédiate"
          whatsappLabel="Réserver via WhatsApp Marrakech"
        />
      </aside>

      <MediaGalleryLightbox
        open={lightboxIndex !== null}
        title={listing.title}
        items={mediaItems}
        initialIndex={lightboxIndex ?? 0}
        onClose={() => setLightboxIndex(null)}
      />
    </div>
  );
}
