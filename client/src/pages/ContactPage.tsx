import React, { useState } from 'react';
import { CategoryEnum, MARRAKECH_NEIGHBORHOODS } from '@nomad/shared';
import { submitInquiry } from '../lib/api';
import { WHATSAPP_BUSINESS_DISPLAY, WHATSAPP_BUSINESS_PHONE } from '../lib/whatsapp';
import { usePageMeta } from '../components/seo/ListingJsonLd';

export function ContactPage() {
  usePageMeta(
    'Conciergerie Marrakech & Bureau de Guéliz — NOMAD Motion',
    'Contactez notre conciergerie à Guéliz, Marrakech, pour vos transferts VIP aéroport Menara (RAK), voitures de luxe et villas à la Palmeraie.',
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<'CAR' | 'MOTO' | 'APARTMENT' | 'VILLA'>('CAR');
  const [pickupLocation, setPickupLocation] = useState('Guéliz');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentId, setSentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const created = await submitInquiry({
        fullName,
        email,
        phone,
        category: CategoryEnum.parse(category),
        pickupLocation,
        message,
        listingTitle: 'Demande Conciergerie Directe',
      });
      setSentId(created.id);
      setFullName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'envoyer la demande");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldClass =
    'w-full rounded-md border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface-container-low text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-terracotta dark:focus:border-dark-secondary focus:ring-terracotta dark:focus:ring-dark-secondary';

  return (
    <div className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-gutter-xl lg:py-section-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <div className="lg:col-span-5 space-y-gutter-lg">
          <p className="font-mono text-mono-sm uppercase tracking-widest text-terracotta dark:text-dark-secondary">
            Salon Guéliz · Terminal RAK
          </p>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface">
            Conciergerie <em className="font-editorial italic font-normal text-terracotta dark:text-dark-secondary">Marrakech</em>
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Rendez visite à notre showroom privé sur l’Avenue Mohammed V à Guéliz, ou écrivez à notre équipe disponible 24h/24 pour vos transferts tarmac et séjours sur mesure.
          </p>

          <div className="space-y-4 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-title-lg text-terracotta dark:text-dark-secondary" aria-hidden="true">
                location_on
              </span>
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Bureau de Guéliz</h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  48 Avenue Mohammed V, Guéliz, 40000 Marrakech, Maroc
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-title-lg text-terracotta dark:text-dark-secondary" aria-hidden="true">
                schedule
              </span>
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Horaires de service</h2>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Showroom : 08h30 – 21h00 tous les jours · Livraison Aéroport RAK : 24h/24
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-title-lg text-terracotta dark:text-dark-secondary" aria-hidden="true">
                call
              </span>
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Ligne Directe &amp; WhatsApp</h2>
                <a
                  href={`https://wa.me/${WHATSAPP_BUSINESS_PHONE}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface hover:text-terracotta dark:hover:text-dark-secondary underline underline-offset-4"
                >
                  {WHATSAPP_BUSINESS_DISPLAY}
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl">
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface mb-gutter-md">
            Envoyer une demande sur mesure
          </h2>

          {sentId ? (
            <div className="rounded-lg bg-sand-tint dark:bg-dark-surface-container-low dark:border dark:border-dark-outline-variant p-gutter-lg text-on-sand-tint dark:text-dark-on-surface space-y-2">
              <p className="font-title text-title-md text-success dark:text-emerald-400">
                Demande enregistrée — Référence #{sentId.slice(0, 8)}
              </p>
              <p className="font-body text-body-md dark:text-dark-on-surface-variant">
                Notre équipe de conciergerie à Marrakech a bien reçu votre demande et vous répondra très rapidement.
              </p>
              <button
                type="button"
                onClick={() => setSentId(null)}
                className="mt-2 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-5 py-2 font-label text-label-sm"
              >
                Envoyer un autre message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-md bg-terracotta/10 dark:bg-dark-secondary/15 border border-terracotta/30 dark:border-dark-secondary/40 px-4 py-2.5 text-body-md text-terracotta dark:text-dark-secondary">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Nom complet
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Sofia El Mansouri"
                    className={fieldClass}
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
                    className={fieldClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    E-mail
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voyageur@domaine.com"
                    className={fieldClass}
                  />
                </div>

                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Catégorie
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as typeof category)}
                    className={fieldClass}
                  >
                    <option value="CAR">Voiture de Luxe</option>
                    <option value="MOTO">Moto / Scooter</option>
                    <option value="APARTMENT">Appartement</option>
                    <option value="VILLA">Villa Privée / Riad</option>
                  </select>
                </div>

                <div>
                  <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                    Quartier / Livraison
                  </label>
                  <select
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className={fieldClass}
                  >
                    <option value="Aéroport Menara (RAK)">Aéroport Menara (RAK)</option>
                    {MARRAKECH_NEIGHBORHOODS.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                  Itinéraire &amp; besoins
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Indiquez votre date d’arrivée, la taille du groupe ou la combinaison véhicule + villa souhaitée..."
                  className={fieldClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-7 py-3 font-label text-label-lg transition-transform duration-pill-hover hover:-translate-y-0.5 disabled:opacity-60"
              >
                {submitting ? 'Envoi en cours...' : 'Envoyer la demande'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
