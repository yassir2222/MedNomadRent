import { useState } from 'react';
import {
  ApartmentAttributes,
  CATEGORY_META,
  ListingRecord,
  VillaAttributes,
  translateAttrValue,
} from '@nomad/shared';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { ListingLocationMap } from '../map/ListingLocationMap';
import { MediaGalleryLightbox, buildMediaItems } from './MediaGalleryLightbox';
import { BookingPriceCalculator } from '../booking/BookingPriceCalculator';

interface ApartmentVillaDetailViewProps {
  listing: ListingRecord;
}

export function ApartmentVillaDetailView({ listing }: ApartmentVillaDetailViewProps) {
  const { formatPrice } = useAppPreferences();
  const [activeImg, setActiveImg] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const isVilla = listing.category === 'VILLA';
  const aptAttrs = !isVilla ? (listing.attributes as ApartmentAttributes) : null;
  const villaAttrs = isVilla ? (listing.attributes as VillaAttributes) : null;
  const meta = CATEGORY_META[listing.category];
  const mediaItems = buildMediaItems(listing.images, listing.videos, meta.heroImage);
  const firstVideo = mediaItems.find((m) => m.kind === 'video');
  const sideMedia =
    firstVideo && mediaItems.length > 2
      ? [...mediaItems.slice(0, 2), firstVideo]
      : mediaItems.slice(0, 3);

  const minNights = isVilla ? villaAttrs?.minStayNights ?? 2 : aptAttrs?.minStayNights ?? 2;
  const bedrooms = isVilla ? villaAttrs?.bedrooms ?? 1 : aptAttrs?.bedrooms ?? 1;
  const bathrooms = isVilla ? villaAttrs?.bathrooms ?? 1 : aptAttrs?.bathrooms ?? 1;
  const maxGuests = isVilla ? villaAttrs?.maxGuests ?? 2 : aptAttrs?.maxGuests ?? 2;

  return (
    <div className="space-y-gutter-xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
        <div className="lg:col-span-8 relative aspect-[16/10] rounded-xl overflow-hidden bg-light-surface-container dark:bg-dark-surface-container group">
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

          <span className="pointer-events-none absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-light-surface dark:bg-dark-surface/90 dark:border dark:border-dark-outline-variant/80 px-3.5 py-1.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shadow-sm">
            <span className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary" aria-hidden="true">
              {isVilla ? 'pool' : 'apartment'}
            </span>
            {isVilla
              ? translateAttrValue(villaAttrs?.poolType)
              : `${listing.neighborhood} · Étage ${aptAttrs?.floor}`}
          </span>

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

        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-gutter-md">
          {sideMedia.map((item, idx) => {
            const globalIndex = mediaItems.indexOf(item);
            const isSelected = item.kind === 'image' && activeImg === globalIndex;
            return (
              <button
                key={`${item.kind}-${item.src}-${idx}`}
                type="button"
                onClick={() => {
                  if (item.kind === 'image') setActiveImg(globalIndex);
                  setLightboxIndex(globalIndex);
                }}
                aria-label={`Ouvrir ${item.kind === 'video' ? 'la vidéo' : `la photo ${idx + 1}`}`}
                className={`relative aspect-[16/9] lg:aspect-auto lg:h-full min-h-[120px] rounded-lg overflow-hidden border-2 transition-opacity cursor-zoom-in ${
                  isSelected
                    ? 'border-terracotta dark:border-dark-secondary'
                    : 'border-transparent opacity-85 hover:opacity-100'
                }`}
              >
                <img
                  src={item.kind === 'video' ? (item.poster || listing.images[0]) : item.src}
                  alt={`${listing.title} galerie ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
                {item.kind === 'video' && (
                  <span className="absolute inset-0 flex items-center justify-center bg-dark-background/45">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-dark-surface/90 border border-dark-outline-variant px-3 py-1 font-label text-label-sm text-dark-on-surface">
                      <span className="material-symbols-outlined text-title-md text-dark-secondary" aria-hidden="true">
                        play_circle
                      </span>
                      <span>Vidéo</span>
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-7 space-y-gutter-xl">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="rounded-full bg-sand-tint dark:bg-dark-secondary/15 px-3 py-0.5 font-mono text-mono-sm text-on-sand-tint dark:text-dark-secondary">
                {meta.labelSingular}
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {listing.neighborhood}, Marrakech
              </span>
            </div>
            <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface">
              {listing.title}
            </h1>
            {listing.tags && listing.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {listing.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3 py-0.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
            <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant/80 dark:border-dark-outline-variant p-gutter-md">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Chambres</span>
              <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mt-1">{bedrooms} Suites</p>
            </div>
            <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant/80 dark:border-dark-outline-variant p-gutter-md">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Salles de bain</span>
              <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mt-1">{bathrooms} SDB</p>
            </div>
            <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant/80 dark:border-dark-outline-variant p-gutter-md">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">Capacité</span>
              <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mt-1">{maxGuests} Voyageurs</p>
            </div>
            <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant/80 dark:border-dark-outline-variant p-gutter-md">
              <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isVilla ? 'Terrain' : 'Surface'}
              </span>
              <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface mt-1">
                {(isVilla ? villaAttrs?.landAreaSqm : aptAttrs?.areaSqm)?.toLocaleString('fr-FR')} m²
              </p>
            </div>
          </div>

          {!isVilla && aptAttrs && (
            <div className="rounded-lg bg-sand-tint/60 dark:bg-dark-surface-container-low dark:border dark:border-dark-outline-variant p-gutter-md flex flex-wrap gap-6 text-on-sand-tint dark:text-dark-on-surface">
              <div>
                <span className="font-label text-label-sm block opacity-75 dark:text-dark-on-surface-variant dark:opacity-100">Étage &amp; Accès</span>
                <span className="font-title text-title-md">
                  Étage {aptAttrs.floor}{' '}
                  {listing.features.some((f) => f.toLowerCase().includes('ascenseur'))
                    ? '· Ascenseur privatif'
                    : ''}
                </span>
              </div>
              <div>
                <span className="font-label text-label-sm block opacity-75 dark:text-dark-on-surface-variant dark:opacity-100">Débit Fibre Optique</span>
                <span className="font-title text-title-md">
                  {aptAttrs.wifiSpeedMbps ?? 300} Mbps symétrique
                </span>
              </div>
              <div>
                <span className="font-label text-label-sm block opacity-75 dark:text-dark-on-surface-variant dark:opacity-100">Frais de ménage</span>
                <span className="font-title text-title-md">{formatPrice(aptAttrs.cleaningFeeMad)}</span>
              </div>
            </div>
          )}

          <section>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-3">
              La résidence
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              {listing.description}
            </p>
          </section>

          <section>
            <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-4">
              {isVilla ? 'Personnel, piscine & services de villa' : 'Équipements & espace de travail'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {listing.features.map((feat) => (
                <div
                  key={feat}
                  className="flex items-center gap-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant/70 dark:border-dark-outline-variant px-4 py-3"
                >
                  <span className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary" aria-hidden="true">
                    verified
                  </span>
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">{feat}</span>
                </div>
              ))}
            </div>
          </section>

          {listing.latitude != null && listing.longitude != null && (
            <section>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-4">
                Localisation à Marrakech
              </h2>
              <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface">
                <ListingLocationMap
                  editable={false}
                  latitude={listing.latitude}
                  longitude={listing.longitude}
                  neighborhood={listing.neighborhood}
                  locationLabel={listing.locationLabel}
                  height={340}
                />
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-5 lg:sticky lg:top-28 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl space-y-gutter-lg">
          <BookingPriceCalculator
            listing={listing}
            unitLabel="nuit"
            minDays={minNights}
            cleaningFeeMad={aptAttrs?.cleaningFeeMad ?? 0}
            primaryCtaLabel="Réserver ces dates"
            whatsappLabel="Contacter la conciergerie privée"
          />
        </aside>
      </div>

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
