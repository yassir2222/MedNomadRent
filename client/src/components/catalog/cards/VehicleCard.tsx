import { Link } from 'react-router-dom';
import {
  CATEGORY_TO_ROUTE,
  CarAttributes,
  ListingRecord,
  MotoAttributes,
  translateAttrValue,
} from '@nomad/shared';
import { useAppPreferences } from '../../../context/AppPreferencesContext';
import { buildWhatsAppBookingUrl } from '../../../lib/whatsapp';
import { getDefaultDateRange } from '../../booking/DateRangeCalendar';

interface VehicleCardProps {
  listing: ListingRecord;
}

export function VehicleCard({ listing }: VehicleCardProps) {
  const { formatPrice } = useAppPreferences();
  const routeSlug = CATEGORY_TO_ROUTE[listing.category];
  const detailPath = `/${routeSlug}/${listing.slug}`;

  const defaultRange = getDefaultDateRange(3);
  const whatsappUrl = buildWhatsAppBookingUrl({
    title: listing.title,
    detailPath,
    imageUrl: listing.images[0],
    neighborhood: listing.neighborhood,
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate,
    days: 3,
    unitLabel: 'jour',
    pricePerDayMad: listing.pricePerDay,
    totalMad: listing.pricePerDay * 3,
    totalEurFormatted: formatPrice(listing.pricePerDay * 3, 'EUR'),
  });

  const isCar = listing.category === 'CAR';
  const carAttrs = isCar ? (listing.attributes as CarAttributes) : null;
  const motoAttrs = !isCar ? (listing.attributes as MotoAttributes) : null;

  const hasAirportDelivery = listing.features.some((f) => f.includes('RAK'));
  const hasHelmets = listing.features.some((f) => f.toLowerCase().includes('casque'));

  return (
    <article className="fleet-card group flex flex-col justify-between h-full rounded-lg bg-light-surface-container-low dark:bg-dark-surface dark:border dark:border-dark-outline-variant p-gutter-md transition-transform duration-card-reveal ease-card-reveal hover:-translate-y-1">
      <div>
        <Link
          to={detailPath}
          className="block relative overflow-hidden rounded-md bg-light-surface-container dark:bg-dark-surface-container aspect-[16/10] mb-gutter-md"
        >
          <img
            src={listing.images[0]}
            alt={`${listing.title} à ${listing.neighborhood}, Marrakech`}
            className="w-full h-full object-cover transition-transform duration-card-reveal ease-card-reveal group-hover:scale-105"
          />
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-light-surface dark:bg-dark-surface/90 dark:border dark:border-dark-outline-variant/80 px-3 py-1 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface shadow-sm">
              <span className="material-symbols-outlined text-label-lg text-terracotta dark:text-dark-secondary" aria-hidden="true">
                bolt
              </span>
              {hasAirportDelivery
                ? 'Livraison RAK'
                : hasHelmets
                  ? '2 Casques Inclus'
                  : 'Réservation Directe'}
            </span>
          </div>
        </Link>

        <header className="flex items-baseline justify-between gap-2 mb-1.5">
          <Link to={detailPath} className="hover:text-terracotta dark:hover:text-dark-secondary transition-colors">
            <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">{listing.title}</h3>
          </Link>
          <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface tabular-nums shrink-0">
            {formatPrice(listing.pricePerDay)}
          </span>
        </header>

        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mb-3">
          {listing.neighborhood} · {isCar ? carAttrs?.modelYear : motoAttrs?.modelYear} ·{' '}
          {isCar ? carAttrs?.brand : motoAttrs?.brand}
        </p>

        <div className="flex flex-wrap gap-1.5 mb-gutter-md">
          {isCar && carAttrs ? (
            <>
              <span className="rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {translateAttrValue(carAttrs.transmission)}
              </span>
              <span className="rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {translateAttrValue(carAttrs.fuelType)}
              </span>
              <span className="rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {carAttrs.seats} Places
              </span>
              {carAttrs.horsepower ? (
                <span className="rounded-full bg-sand-tint dark:bg-dark-secondary/15 px-2.5 py-0.5 font-mono text-mono-sm text-on-sand-tint dark:text-dark-secondary">
                  {carAttrs.horsepower} ch
                </span>
              ) : null}
            </>
          ) : motoAttrs ? (
            <>
              <span className="rounded-full bg-sand-tint dark:bg-dark-secondary/15 px-2.5 py-0.5 font-mono text-mono-sm text-on-sand-tint dark:text-dark-secondary">
                {motoAttrs.engineCc} cm³
              </span>
              <span className="rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                {translateAttrValue(motoAttrs.motoType)}
              </span>
              <span className="rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                Permis {motoAttrs.licenseRequired}
              </span>
            </>
          ) : null}
          {(listing.tags ?? []).slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-2.5 py-0.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
            >
              #{tag}
            </span>
          ))}
        </div>
      </div>

      <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant/70 dark:border-dark-outline-variant">
        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          {formatPrice(listing.pricePerDay, 'EUR')} / jour
        </span>
        <div className="flex items-center gap-2">
          <Link
            to={detailPath}
            className="inline-flex items-center justify-center rounded-full px-3 py-1.5 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            Fiche
          </Link>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-4 py-1.5 font-label text-label-sm transition-transform duration-pill-hover hover:scale-105"
          >
            Réserver
          </a>
        </div>
      </footer>
    </article>
  );
}
