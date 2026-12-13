import { useEffect, useState } from 'react';
import { CATEGORY_TO_ROUTE, ListingRecord, PromoCodeRecord } from '@nomad/shared';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { validatePromoCode } from '../../lib/api';
import { WHATSAPP_BUSINESS_PHONE, buildWhatsAppBookingUrl } from '../../lib/whatsapp';
import {
  DateRangeCalendar,
  diffDays,
  getDefaultDateRange,
} from './DateRangeCalendar';

interface BookingPriceCalculatorProps {
  listing: ListingRecord;
  unitLabel: 'jour' | 'nuit';
  minDays?: number;
  cleaningFeeMad?: number;
  depositMad?: number;
  primaryCtaLabel: string;
  whatsappLabel: string;
  whatsappPhone?: string;
}

export function BookingPriceCalculator({
  listing,
  unitLabel,
  minDays = 1,
  cleaningFeeMad = 0,
  depositMad,
  primaryCtaLabel,
  whatsappLabel,
  whatsappPhone = WHATSAPP_BUSINESS_PHONE,
}: BookingPriceCalculatorProps) {
  const { currency, formatPrice, openReservationModal } = useAppPreferences();

  const initialDuration = Math.max(minDays, 3);
  const [dateRange, setDateRange] = useState(() => getDefaultDateRange(initialDuration));

  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCodeRecord | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);

  useEffect(() => {
    setDateRange(getDefaultDateRange(Math.max(minDays, 3)));
    setAppliedPromo(null);
    setPromoError(null);
    setPromoInput('');
  }, [listing.id, minDays]);

  const days = Math.max(1, diffDays(dateRange.startDate, dateRange.endDate));
  const meetsMinStay = days >= minDays;
  const subtotalMad = listing.pricePerDay * days;
  const grossTotalMad = subtotalMad + cleaningFeeMad;

  useEffect(() => {
    if (
      appliedPromo &&
      appliedPromo.minOrderMad !== null &&
      grossTotalMad < appliedPromo.minOrderMad
    ) {
      setPromoError(
        `Le code ${appliedPromo.code} exige un minimum de ${formatPrice(appliedPromo.minOrderMad)}.`,
      );
      setAppliedPromo(null);
    }
  }, [appliedPromo, grossTotalMad, formatPrice]);

  const rawDiscountMad = appliedPromo
    ? appliedPromo.discountType === 'PERCENT'
      ? Math.round((grossTotalMad * appliedPromo.discountValue) / 100)
      : appliedPromo.discountValue
    : 0;
  const discountMad = Math.min(grossTotalMad, rawDiscountMad);
  const finalTotalMad = Math.max(0, grossTotalMad - discountMad);

  const secondaryCurrency = currency === 'MAD' ? 'EUR' : 'MAD';
  const isVehicle = listing.category === 'CAR' || listing.category === 'MOTO';

  const handleApplyPromo = async () => {
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    setValidatingPromo(true);
    setPromoError(null);
    try {
      const promo = await validatePromoCode(clean, grossTotalMad, listing.category);
      setAppliedPromo(promo);
      setPromoInput('');
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : 'Code promo invalide ou expiré');
    } finally {
      setValidatingPromo(false);
    }
  };

  const detailPath = `/${CATEGORY_TO_ROUTE[listing.category]}/${listing.slug}`;
  const bookingWhatsAppUrl = buildWhatsAppBookingUrl({
    title: listing.title,
    detailPath,
    imageUrl: listing.images[0],
    neighborhood: listing.neighborhood,
    startDate: dateRange.startDate,
    endDate: dateRange.endDate,
    days,
    unitLabel,
    pricePerDayMad: listing.pricePerDay,
    totalMad: finalTotalMad,
    totalEurFormatted: formatPrice(finalTotalMad, 'EUR'),
    promoCode: appliedPromo?.code,
    phone: whatsappPhone,
  });

  return (
    <div className="space-y-gutter-lg">
      {/* Header Rate */}
      <div className="flex items-baseline justify-between border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
        <div>
          <span className="font-display text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatPrice(listing.pricePerDay)}
          </span>
          <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {' '}
            / {unitLabel}
          </span>
        </div>
        <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
          {formatPrice(listing.pricePerDay, secondaryCurrency)} / {unitLabel}
        </span>
      </div>

      {/* Modern Calendar Date Range Selector */}
      <DateRangeCalendar
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        onChange={setDateRange}
        unitLabel={unitLabel}
        minDays={minDays}
      />

      {!meetsMinStay && (
        <p className="font-body text-body-md text-terracotta dark:text-dark-secondary">
          Séjour minimum recommandé : {minDays} {unitLabel}s.
        </p>
      )}

      {/* Promo Code Input */}
      <div className="space-y-2">
        {appliedPromo ? (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-sand-tint/70 dark:bg-dark-secondary/15 border border-terracotta/25 dark:border-dark-secondary/35 px-3.5 py-2">
            <div className="min-w-0">
              <span className="font-mono text-mono-sm text-on-sand-tint dark:text-dark-secondary font-semibold">
                {appliedPromo.code}
              </span>
              <span className="ml-2 font-body text-body-md text-on-sand-tint dark:text-dark-on-surface">
                {appliedPromo.discountType === 'PERCENT'
                  ? `-${appliedPromo.discountValue} %`
                  : `-${formatPrice(appliedPromo.discountValue)}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setAppliedPromo(null);
                setPromoError(null);
              }}
              aria-label={`Retirer le code promo ${appliedPromo.code}`}
              className="w-7 h-7 rounded-full flex items-center justify-center text-on-sand-tint dark:text-dark-on-surface hover:bg-light-primary/10 dark:hover:bg-white/10"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyPromo();
                }
              }}
              placeholder="Code promo (ex. ATLAS15)"
              aria-label="Code promotionnel"
              className="flex-1 min-w-0 rounded-lg border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface placeholder:font-body placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary"
            />
            <button
              type="button"
              disabled={validatingPromo || !promoInput.trim()}
              onClick={handleApplyPromo}
              className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low px-4 py-2 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:border-terracotta dark:hover:border-dark-secondary disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              {validatingPromo ? 'Vérif…' : 'Appliquer'}
            </button>
          </div>
        )}
        {promoError && (
          <p role="alert" className="font-body text-body-md text-terracotta dark:text-dark-secondary">
            {promoError}
          </p>
        )}
      </div>

      {/* Ruled Live Breakdown */}
      <div className="space-y-2.5 border-t border-light-outline-variant dark:border-dark-outline-variant pt-4 font-body text-body-md">
        <div className="flex items-center justify-between gap-2">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
            {formatPrice(listing.pricePerDay)} × {days} {unitLabel}
            {days > 1 ? 's' : ''}
          </span>
          <span className="font-title text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatPrice(subtotalMad)}
          </span>
        </div>

        {cleaningFeeMad > 0 && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Frais de ménage
            </span>
            <span className="font-title text-light-on-surface dark:text-dark-on-surface tabular-nums">
              {formatPrice(cleaningFeeMad)}
            </span>
          </div>
        )}

        {isVehicle && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Livraison Aéroport RAK / Guéliz
            </span>
            <span
              className={`font-title ${
                days >= 3
                  ? 'text-success dark:text-emerald-400'
                  : 'text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {days >= 3 ? 'Offerte' : 'Sur demande'}
            </span>
          </div>
        )}

        {discountMad > 0 && appliedPromo && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-terracotta dark:text-dark-secondary">
              Remise ({appliedPromo.code})
            </span>
            <span className="font-title text-terracotta dark:text-dark-secondary tabular-nums">
              -{formatPrice(discountMad)}
            </span>
          </div>
        )}

        <div className="flex items-baseline justify-between gap-2 border-t border-light-outline-variant dark:border-dark-outline-variant pt-3 mt-1">
          <div>
            <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface block">
              Total estimé
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              Soit {formatPrice(finalTotalMad, secondaryCurrency)}
            </span>
          </div>
          <span className="font-display text-headline-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
            {formatPrice(finalTotalMad)}
          </span>
        </div>

        {depositMad !== undefined && depositMad > 0 && (
          <div className="flex items-center justify-between gap-2 pt-1 text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span>Caution remboursable</span>
            <span className="font-mono text-mono-sm tabular-nums">{formatPrice(depositMad)}</span>
          </div>
        )}
      </div>

      {/* Booking Actions */}
      <div className="space-y-3 pt-1">
        <a
          href={bookingWhatsAppUrl}
          target="_blank"
          rel="noreferrer"
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-3.5 font-label text-label-lg transition-transform duration-pill-hover hover:-translate-y-0.5"
        >
          <span className="material-symbols-outlined text-title-md text-emerald-400 dark:text-emerald-600" aria-hidden="true">
            chat
          </span>
          <span>{primaryCtaLabel}</span>
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            north_east
          </span>
        </a>

        <button
          type="button"
          onClick={() =>
            openReservationModal({
              listingId: listing.id,
              listingTitle: listing.title,
              category: listing.category,
              pricePerDay: listing.pricePerDay,
              unitLabel,
              neighborhood: listing.neighborhood,
              startDate: dateRange.startDate,
              endDate: dateRange.endDate,
              minDays,
              cleaningFeeMad,
              promoCode: appliedPromo?.code,
            })
          }
          aria-label={whatsappLabel}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low px-6 py-3 font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
        >
          <span className="material-symbols-outlined text-title-md text-terracotta dark:text-dark-secondary" aria-hidden="true">
            edit_note
          </span>
          <span>Envoyer une demande par formulaire</span>
        </button>
      </div>
    </div>
  );
}
