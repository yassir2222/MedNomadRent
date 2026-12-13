import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MARRAKECH_NEIGHBORHOODS } from '@nomad/shared';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { submitInquiry, trackPageView } from '../../lib/api';
import { buildWhatsAppBookingUrl } from '../../lib/whatsapp';
import { DateRangeCalendar, diffDays, getDefaultDateRange } from '../booking/DateRangeCalendar';
import { Navbar } from './Navbar';

function ReservationModal() {
  const { reservationDraft, closeReservationModal, formatPrice, currency } = useAppPreferences();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const defaults = getDefaultDateRange(3);
  const [startDate, setStartDate] = useState(defaults.startDate);
  const [endDate, setEndDate] = useState(defaults.endDate);
  const [pickupLocation, setPickupLocation] = useState('Aéroport Marrakech-Menara (RAK)');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successId, setSuccessId] = useState<string | null>(null);

  useEffect(() => {
    if (!reservationDraft) return;
    const fallback = getDefaultDateRange(Math.max(reservationDraft.minDays ?? 1, 3));
    setStartDate(reservationDraft.startDate ?? fallback.startDate);
    setEndDate(reservationDraft.endDate ?? fallback.endDate);
  }, [reservationDraft]);

  if (!reservationDraft) return null;

  const days = Math.max(1, diffDays(startDate, endDate));
  const unitLabel = reservationDraft.unitLabel ?? 'jour';
  const secondaryCurrency = currency === 'MAD' ? 'EUR' : 'MAD';
  const estimatedTotalMad = reservationDraft.pricePerDay
    ? reservationDraft.pricePerDay * days + (reservationDraft.cleaningFeeMad ?? 0)
    : null;
  const whatsappDirectUrl = buildWhatsAppBookingUrl({
    title: reservationDraft.listingTitle,
    neighborhood: reservationDraft.neighborhood,
    startDate,
    endDate,
    days,
    unitLabel,
    pricePerDayMad: reservationDraft.pricePerDay,
    totalMad: estimatedTotalMad ?? undefined,
    totalEurFormatted: estimatedTotalMad !== null ? formatPrice(estimatedTotalMad, 'EUR') : undefined,
    promoCode: reservationDraft.promoCode,
    pickupLocation,
    customerNote: message,
  });

  const handleClose = () => {
    setError(null);
    setSuccessId(null);
    closeReservationModal();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const noteWithPromo = [
      reservationDraft.promoCode ? `Code promo : ${reservationDraft.promoCode}` : '',
      message.trim(),
    ]
      .filter(Boolean)
      .join(' — ');

    try {
      const created = await submitInquiry({
        listingId: reservationDraft.listingId ?? null,
        listingTitle: reservationDraft.listingTitle,
        category: reservationDraft.category ?? null,
        fullName,
        email,
        phone,
        startDate,
        endDate,
        pickupLocation,
        message: noteWithPromo || undefined,
      });
      setSuccessId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'envoyer la demande");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reserve-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-dark-background/60 backdrop-blur-sm p-gutter-md"
    >
      <div className="w-full max-w-lg rounded-xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-gutter-lg">
          <div>
            <p className="font-mono text-mono-sm uppercase tracking-widest text-terracotta dark:text-dark-secondary">
              Option Conciergerie Immédiate
            </p>
            <h2 id="reserve-modal-title" className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mt-1">
              {reservationDraft.listingTitle}
            </h2>
            {reservationDraft.pricePerDay ? (
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
                {formatPrice(reservationDraft.pricePerDay)} / {reservationDraft.unitLabel ?? 'jour'}
                {reservationDraft.neighborhood ? ` · ${reservationDraft.neighborhood}` : ''}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer la fenêtre de réservation"
            className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-md">close</span>
          </button>
        </div>

        {successId ? (
          <div className="rounded-lg bg-sand-tint dark:bg-dark-surface-container-low dark:border dark:border-dark-outline-variant p-gutter-lg text-on-sand-tint dark:text-dark-on-surface space-y-3">
            <div className="flex items-center gap-2 text-success dark:text-emerald-400 font-title text-title-md">
              <span className="material-symbols-outlined">check_circle</span>
              <span>Demande de réservation enregistrée</span>
            </div>
            <p className="font-body text-body-md">
              Notre conciergerie de Guéliz a enregistré la référence{' '}
              <span className="font-mono text-mono-sm">{successId.slice(0, 8)}</span> et vous contactera sur WhatsApp sous 15 minutes.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-2.5 font-label text-label-sm"
            >
              Terminer
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-md bg-terracotta/10 dark:bg-dark-secondary/15 border border-terracotta/30 dark:border-dark-secondary/40 px-4 py-2.5 text-body-md text-terracotta dark:text-dark-secondary">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Nom complet
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Amine Benali"
                  className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary"
                />
              </div>
              <div>
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  WhatsApp / Téléphone
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+212 6 00 00 00 00"
                  className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary"
                />
              </div>
            </div>

            <div>
              <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Adresse e-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voyageur@domaine.com"
                className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary"
              />
            </div>

            <DateRangeCalendar
              startDate={startDate}
              endDate={endDate}
              onChange={(next) => {
                setStartDate(next.startDate);
                setEndDate(next.endDate);
              }}
              unitLabel={unitLabel}
              minDays={reservationDraft.minDays ?? 1}
            />

            {estimatedTotalMad !== null && (
              <div className="flex items-center justify-between rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2.5">
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                  Estimation ({days} {unitLabel}
                  {days > 1 ? 's' : ''})
                </span>
                <div className="text-right tabular-nums">
                  <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                    {formatPrice(estimatedTotalMad)}
                  </span>
                  <span className="ml-2 font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    ({formatPrice(estimatedTotalMad, secondaryCurrency)})
                  </span>
                </div>
              </div>
            )}

            <div>
              <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Lieu de livraison / arrivée
              </label>
              <select
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary"
              >
                <option value="Aéroport Marrakech-Menara (RAK)">
                  Aéroport Marrakech-Menara (RAK)
                </option>
                {MARRAKECH_NEIGHBORHOODS.map((n) => (
                  <option key={n} value={`${n} · Riad / Hôtel`}>
                    {n} · Riad / Hôtel
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                Demandes particulières (Optionnel)
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Numéro de vol, siège enfant, chef à domicile..."
                className="w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-full px-4 py-2.5 font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low"
              >
                Annuler
              </button>
              <a
                href={whatsappDirectUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low px-5 py-2.5 font-label text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
              >
                <span className="material-symbols-outlined text-title-md text-emerald-500" aria-hidden="true">
                  chat
                </span>
                <span>WhatsApp</span>
              </a>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-2.5 font-label text-label-lg transition-transform duration-pill-hover hover:-translate-y-0.5 disabled:opacity-60"
              >
                {submitting ? 'Envoi...' : 'Confirmer la demande'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function SiteLayout({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const { currency, setCurrency, openReservationModal } = useAppPreferences();
  const [subscribed, setSubscribed] = useState(false);

  const isAdmin = pathname.startsWith('/admin');
  const isLanding = pathname === '/' || pathname === '';

  useEffect(() => {
    if (isAdmin) return;
    const isDetailRoute = /^\/(cars|motos|apartments|villas)\/[^/]+$/.test(pathname);
    if (!isDetailRoute) {
      trackPageView(pathname);
    }
  }, [pathname, isAdmin]);

  if (isAdmin) {
    return (
      <div className="min-h-screen bg-light-surface text-light-on-surface dark:bg-dark-background dark:text-dark-on-background transition-colors duration-200">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-24 lg:pb-0 bg-light-surface text-light-on-surface dark:bg-dark-background dark:text-dark-on-background transition-colors duration-300">
      <Navbar />

      <main className={`flex-1 ${isLanding ? '' : 'pt-24'}`}>{children}</main>

      <footer className="border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface pb-24 lg:pb-12">
        <div className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-12 lg:py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter-xl mb-12">
            <div className="lg:col-span-2 flex flex-col gap-gutter-md max-w-md">
              <Link to="/" className="flex items-baseline gap-1.5 w-fit">
                <span className="font-display text-title-lg tracking-tight text-light-on-surface dark:text-dark-on-surface">
                  NOMAD
                </span>
                <span className="font-editorial italic text-title-lg text-terracotta dark:text-dark-secondary">Motion</span>
              </Link>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Mobilité de luxe et séjours d’architecte à Marrakech, Guéliz, Palmeraie et dans le Haut Atlas.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSubscribed(true);
                }}
                className="flex items-center gap-2 rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-1.5 pl-4 mt-gutter-xs"
              >
                <input
                  type="email"
                  required
                  placeholder="Votre adresse e-mail"
                  aria-label="Adresse e-mail pour la newsletter"
                  className="w-full border-none bg-transparent p-0 font-body text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:ring-0"
                />
                <button
                  type="submit"
                  className="rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-5 py-2 font-label text-label-sm shrink-0 transition-transform duration-pill-hover hover:scale-105"
                >
                  {subscribed ? 'Inscrit' : 'S’inscrire'}
                </button>
              </form>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
                Mobilité Marrakech
              </h3>
              <Link to="/cars" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">
                Location Voiture Marrakech
              </Link>
              <Link to="/motos" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">
                Location Moto &amp; Scooter
              </Link>
              <Link to="/contact" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">
                Transferts Aéroport Menara (RAK)
              </Link>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mb-1">
                Séjours d’Architecte
              </h3>
              <Link to="/villas" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">
                Villas de Luxe &amp; Riads
              </Link>
              <Link to="/apartments" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">
                Appartements Guéliz &amp; Hivernage
              </Link>
              <Link to="/admin" className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface">
                Portail d’Administration
              </Link>
            </div>
          </div>

          <div className="pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              © 2026 NOMAD Motion Marrakech. Tous droits réservés.
            </p>
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-1.5 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                FR
              </span>
              <div className="inline-flex items-center rounded-full bg-light-surface dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-1">
                {(['MAD', 'EUR'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setCurrency(curr)}
                    className={`rounded-full px-3 py-1 font-label text-label-sm transition-colors ${
                      currency === curr
                        ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Barre d'action mobile */}
      <div className="lg:hidden fixed bottom-4 inset-x-4 z-40">
        <div className="rounded-full bg-light-primary text-light-on-primary dark:bg-dark-surface-container dark:border dark:border-dark-outline-variant dark:text-dark-on-surface px-4 py-2.5 shadow-2xl flex items-center justify-between gap-2">
          <Link
            to="/cars"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 font-label text-label-sm text-light-on-primary dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              directions_car
            </span>
            <span>Flotte</span>
          </Link>
          <Link
            to="/villas"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 font-label text-label-sm text-light-on-primary dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              villa
            </span>
            <span>Séjours</span>
          </Link>
          <button
            type="button"
            onClick={() =>
              openReservationModal({
                listingTitle: 'Réservation Conciergerie Marrakech',
                neighborhood: 'Marrakech',
              })
            }
            className="inline-flex items-center justify-center rounded-full bg-dark-primary text-dark-on-primary px-5 py-2 font-label text-label-sm"
          >
            Réserver
          </button>
        </div>
      </div>

      <ReservationModal />
    </div>
  );
}
