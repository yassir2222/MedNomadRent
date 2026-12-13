import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { TextPlugin } from 'gsap/TextPlugin';
import { useGSAP } from '@gsap/react';
import { CATEGORY_META, Category, ListingRecord, MARRAKECH_NEIGHBORHOODS } from '@nomad/shared';
import { fetchListings } from '../lib/api';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { usePageMeta } from '../components/seo/ListingJsonLd';
import { VehicleCard } from '../components/catalog/cards/VehicleCard';
import { PropertyCard } from '../components/catalog/cards/PropertyCard';

gsap.registerPlugin(ScrollTrigger, TextPlugin, useGSAP);

const HERO_TYPED_DESTINATIONS = [
  'Range Rover.',
  'Yamaha TMAX & R1.',
  'Villa Palmeraie.',
  'Marrakech.',
] as const;

const STATS_CONFIG = [
  { key: 'vehicles', target: 120, decimals: 0, suffix: '+' },
  { key: 'villas', target: 85, decimals: 0, suffix: '+' },
  { key: 'delivery', target: 24, decimals: 0, suffix: '/7' },
  { key: 'rating', target: 4.9, decimals: 1, suffix: '' },
] as const;

const CATEGORY_CARDS: Array<{
  category: Category;
  subtitle: string;
  stagger?: boolean;
}> = [
    { category: 'CAR', subtitle: 'Range Rover, Porsche & G63' },
    { category: 'MOTO', subtitle: 'Yamaha TMAX, R1 & Ducati', stagger: true },
    { category: 'APARTMENT', subtitle: 'Penthouses Guéliz & Hivernage' },
    { category: 'VILLA', subtitle: 'Villas de Luxe à la Palmeraie', stagger: true },
  ];

export function LandingPage() {
  usePageMeta(
    'NOMAD Motion — Location Voitures de Luxe, Motos TMAX & R1 et Villas Palmeraie à Marrakech',
    'Location de voitures de luxe (Range Rover, Porsche, G63), motos Yamaha TMAX, R1 et Ducati, penthouses et villas privées à la Palmeraie de Marrakech — livraison aéroport Menara (RAK).',
  );

  const navigate = useNavigate();
  const { openReservationModal } = useAppPreferences();

  const pageRef = useRef<HTMLDivElement>(null);
  const heroSectionRef = useRef<HTMLElement>(null);
  const heroImageRef = useRef<HTMLImageElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const heroHeadlineRef = useRef<HTMLHeadingElement>(null);
  const heroTypedRef = useRef<HTMLElement>(null);
  const heroCursorRef = useRef<HTMLSpanElement>(null);
  const heroSubtitleRef = useRef<HTMLParagraphElement>(null);
  const heroCtaRef = useRef<HTMLDivElement>(null);
  const heroSearchRef = useRef<HTMLFormElement>(null);
  const statsRowRef = useRef<HTMLDivElement>(null);
  const statValueRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const categoriesGridRef = useRef<HTMLDivElement>(null);

  const [searchCategory, setSearchCategory] = useState('all');
  const [searchLocation, setSearchLocation] = useState('all');
  const [searchDates, setSearchDates] = useState('14 Déc – 19 Déc');

  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [listings, setListings] = useState<ListingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // 0. Enhanced Full-Bleed Editorial Hero entrance choreography
        const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

        if (heroImageRef.current) {
          gsap.fromTo(
            heroImageRef.current,
            { scale: 1.14 },
            { scale: 1.05, duration: 1.45, ease: 'power2.out' },
          );
        }

        heroTl
          .from(heroHeadlineRef.current, {
            y: 30,
            autoAlpha: 0,
            filter: 'blur(6px)',
            duration: 0.78,
            clearProps: 'transform,filter',
          })
          .from(
            heroSubtitleRef.current,
            {
              y: 22,
              autoAlpha: 0,
              duration: 0.65,
              clearProps: 'transform',
            },
            '<0.14',
          )
          .from(
            heroCtaRef.current,
            {
              y: 18,
              scale: 0.96,
              autoAlpha: 0,
              duration: 0.58,
              clearProps: 'transform',
            },
            '<0.14',
          )
          .from(
            heroSearchRef.current,
            {
              y: 34,
              autoAlpha: 0,
              duration: 0.78,
              clearProps: 'transform,visibility',
            },
            '<0.12',
          );

        if (heroCursorRef.current) {
          gsap.to(heroCursorRef.current, {
            autoAlpha: 0,
            duration: 0.52,
            repeat: -1,
            yoyo: true,
            ease: 'power1.inOut',
          });
        }

        if (heroTypedRef.current) {
          const typedEl = heroTypedRef.current;
          gsap.set(typedEl, { text: '' });

          const typingLoop = gsap.timeline({ repeat: -1, delay: 0.25 });
          HERO_TYPED_DESTINATIONS.forEach((phrase) => {
            const eraseProxy = { len: phrase.length };
            typingLoop
              .to(typedEl, {
                text: { value: phrase, delimiter: '' },
                duration: Math.max(0.55, phrase.length * 0.065),
                ease: 'none',
              })
              .to({}, { duration: 2.1 })
              .fromTo(
                eraseProxy,
                { len: phrase.length },
                {
                  len: 0,
                  duration: Math.max(0.32, phrase.length * 0.032),
                  ease: 'power1.in',
                  onUpdate: () => {
                    typedEl.textContent = phrase.slice(0, Math.round(eraseProxy.len));
                  },
                },
              )
              .to({}, { duration: 0.2 });
          });
        }

        // 1. Hero vertical parallax + subtle editorial sky-copy lift on scroll
        if (heroImageRef.current && heroSectionRef.current) {
          gsap.fromTo(
            heroImageRef.current,
            { yPercent: -4, scale: 1.05 },
            {
              yPercent: 9,
              scale: 1.13,
              ease: 'none',
              scrollTrigger: {
                trigger: heroSectionRef.current,
                start: 'top top',
                end: 'bottom top',
                scrub: 0.85,
              },
            },
          );
        }

        if (heroContentRef.current && heroSectionRef.current) {
          gsap.to(heroContentRef.current, {
            y: -36,
            opacity: 0.25,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSectionRef.current,
              start: 'top top',
              end: '75% top',
              scrub: 0.7,
            },
          });
        }

        // 2. Animated number counters for the stats row
        if (statsRowRef.current) {
          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: statsRowRef.current,
              start: 'top 86%',
              once: true,
            },
          });

          STATS_CONFIG.forEach((stat, index) => {
            const el = statValueRefs.current[index];
            if (!el) return;
            const proxy = { value: 0 };
            tl.to(
              proxy,
              {
                value: stat.target,
                duration: 1.4,
                ease: 'power2.out',
                onUpdate: () => {
                  const formatted =
                    stat.decimals > 0
                      ? proxy.value.toFixed(stat.decimals)
                      : String(Math.round(proxy.value));
                  el.textContent = `${formatted}${stat.suffix}`;
                },
              },
              index * 0.08,
            );
          });
        }

        // 3. Staggered fade-up reveal on the 4 category bento cards
        if (categoriesGridRef.current) {
          gsap.from('.category-bento-item', {
            y: 44,
            autoAlpha: 0,
            duration: 0.75,
            stagger: 0.12,
            ease: 'power3.out',
            clearProps: 'transform,visibility',
            scrollTrigger: {
              trigger: categoriesGridRef.current,
              start: 'top 84%',
              once: true,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: pageRef },
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchListings({
      category: activeFilter === 'all' ? 'all' : (activeFilter as Category),
      neighborhood: searchLocation,
    })
      .then((rows) => {
        if (!cancelled) {
          setListings(rows);
        }
      })
      .catch((err) => {
        console.error('Failed loading fleet:', err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeFilter, searchLocation]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchCategory !== 'all') {
      const sp = searchLocation !== 'all' ? `?neighborhood=${encodeURIComponent(searchLocation)}` : '';
      navigate(`/${searchCategory}${sp}`);
      return;
    }
    document.getElementById('fleet')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div ref={pageRef}>
      {/* Full-Bleed Edge-to-Edge Editorial Hero (Sky-Centered + Soft Bottom Fade) */}
      <section
        id="hero-stage"
        ref={heroSectionRef}
        className="relative w-full min-h-[560px] sm:min-h-[680px] lg:min-h-[840px] flex flex-col justify-start overflow-hidden bg-light-surface dark:bg-dark-background"
      >
        <img
          ref={heroImageRef}
          src="/images/hero-marrakech.jpg"
          alt="Villa privée à la Palmeraie de Marrakech avec SUV de luxe et moto sportive dans la cour"
          className="absolute inset-0 w-full h-full object-cover object-[70%_bottom] sm:object-bottom will-change-transform"
        />
        {/* Subtle Upper Sky Scrim for Crisp White Text Contrast */}
        <div className="absolute inset-x-0 top-0 h-[72%] sm:h-[62%] bg-gradient-to-b from-dark-background/85 via-dark-background/65 to-transparent pointer-events-none" />
        {/* Soft White Bottom Fade into Page Canvas */}
        <div className="absolute inset-x-0 bottom-0 h-20 sm:h-32 lg:h-44 bg-gradient-to-t from-light-surface via-light-surface/55 to-transparent dark:from-dark-background dark:via-dark-background/55 pointer-events-none" />

        {/* Centered Sky Headline, Subtitle & Primary CTA */}
        <div
          ref={heroContentRef}
          className="relative z-10 max-w-[1360px] w-full mx-auto px-5 sm:px-gutter-lg lg:px-12 pt-24 sm:pt-28 lg:pt-32 pb-44 sm:pb-52 lg:pb-0 flex flex-col items-center text-center"
        >
          <div className="max-w-2xl flex flex-col items-center gap-gutter-md">
            <h1
              ref={heroHeadlineRef}
              aria-label="Louez l’exception à Marrakech : voitures de luxe, motos TMAX & R1 et villas à la Palmeraie."
              className="font-display text-[28px] leading-[1.12] tracking-[-0.02em] sm:text-display-lg-mobile lg:text-display-lg text-dark-on-background"
            >
              <span className="block">Louez l’exception à Marrakech</span>
              <span
                className="mt-1 flex items-baseline justify-center min-h-[1.18em] whitespace-nowrap"
                aria-hidden="true"
              >
                <em
                  ref={heroTypedRef}
                  className="font-editorial italic font-normal text-dark-secondary whitespace-nowrap"
                >
                  Range Rover.
                </em>
                <span
                  ref={heroCursorRef}
                  className="inline-block w-[3px] h-[0.82em] ml-1.5 rounded-full bg-dark-secondary translate-y-[0.06em] shrink-0 motion-reduce:hidden"
                />
              </span>
            </h1>
            <p
              ref={heroSubtitleRef}
              className="font-body text-body-md lg:text-body-lg text-dark-on-background max-w-lg text-pretty"
            >
              Voitures de luxe (Range Rover, Porsche, Mercedes G63), motos d’exception (Yamaha TMAX, R1, Ducati) et villas privées à la Palmeraie — livrés directement à l’aéroport Menara ou à votre riad.
            </p>
            <div ref={heroCtaRef} className="pt-gutter-xs">
              <a
                href="#fleet"
                className="creative-btn inline-flex items-center justify-center gap-2 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-7 py-3.5 font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary"
              >
                <span>Réserver maintenant</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  north_east
                </span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Floating Liquid Glass Search Bar Anchored Cleanly Below Hero */}
      <section
        aria-label="Recherche rapide"
        className="relative z-20 max-w-[1360px] w-full mx-auto px-4 sm:px-gutter-md lg:px-12 -mt-8 sm:-mt-10 lg:-mt-12"
      >
        <form
          ref={heroSearchRef}
          onSubmit={handleHeroSearch}
          role="search"
          className="liquid-glass rounded-lg p-gutter-sm lg:p-2.5 lg:pl-6 border border-light-outline-variant/80 dark:border-dark-outline-variant/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] items-center gap-2 lg:gap-0"
        >
          <div className="flex items-center gap-3 px-3 py-2 lg:border-r lg:border-light-outline-variant/70 dark:lg:border-dark-outline-variant/70">
            <span className="material-symbols-outlined text-title-lg text-terracotta dark:text-dark-secondary shrink-0" aria-hidden="true">
              directions_car
            </span>
            <div className="flex flex-col min-w-0 flex-1">
              <label
                htmlFor="search-category"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Catégorie
              </label>
              <select
                id="search-category"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="border-none bg-transparent p-0 font-title text-title-md text-light-on-surface dark:text-dark-on-surface focus:ring-0 cursor-pointer"
              >
                <option value="all">Toutes les catégories</option>
                <option value="cars">Voitures</option>
                <option value="motos">Motos</option>
                <option value="apartments">Appartements</option>
                <option value="villas">Villas</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 px-3 py-2 lg:px-5 lg:border-r lg:border-light-outline-variant/70 dark:lg:border-dark-outline-variant/70">
            <span className="material-symbols-outlined text-title-lg text-terracotta dark:text-dark-secondary shrink-0" aria-hidden="true">
              location_on
            </span>
            <div className="flex flex-col min-w-0 flex-1">
              <label
                htmlFor="search-location"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Quartier
              </label>
              <select
                id="search-location"
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                className="border-none bg-transparent p-0 font-title text-title-md text-light-on-surface dark:text-dark-on-surface focus:ring-0 cursor-pointer"
              >
                <option value="all">Tout Marrakech</option>
                {MARRAKECH_NEIGHBORHOODS.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 px-3 py-2 lg:px-5">
            <span className="material-symbols-outlined text-title-lg text-terracotta dark:text-dark-secondary shrink-0" aria-hidden="true">
              calendar_today
            </span>
            <div className="flex flex-col min-w-0 flex-1">
              <label
                htmlFor="search-dates"
                className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
              >
                Dates
              </label>
              <input
                id="search-dates"
                type="text"
                value={searchDates}
                onChange={(e) => setSearchDates(e.target.value)}
                aria-label="Dates de location"
                className="border-none bg-transparent p-0 font-title text-title-md text-light-on-surface dark:text-dark-on-surface focus:ring-0 w-full"
              />
            </div>
          </div>

          <div className="flex justify-end sm:col-span-2 lg:col-span-1">
            <button
              type="submit"
              aria-label="Rechercher dans la flotte et les séjours"
              className="creative-btn w-full lg:w-auto rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary inline-flex items-center justify-center gap-2 px-6 py-3.5 font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                search
              </span>
              <span>Rechercher</span>
            </button>
          </div>
        </form>
      </section>

      {/* Brand Statement & Editorial Split */}
      <section id="manifesto" className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-section-sm lg:py-section-lg">
        <div className="max-w-4xl mx-auto text-center mb-12 lg:mb-16">
          <h2 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface text-balance leading-tight">
            Des voitures de luxe &amp; motos aux{' '}
            <span className="inline-flex items-center align-middle mx-1.5 w-20 h-10 lg:w-28 lg:h-12 rounded-full overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
              <img
                src="/images/riad-pool.jpg"
                alt="Bassin en pierre d'une villa à la Palmeraie de Marrakech"
                className="w-full h-full object-cover"
              />
            </span>{' '}
            <em className="font-editorial italic font-normal text-terracotta dark:text-dark-secondary">villas de la Palmeraie.</em>
          </h2>
          <p className="font-body text-body-md lg:text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-2xl mx-auto mt-gutter-md text-pretty">
            Louez votre Range Rover, Porsche Macan, Yamaha TMAX ou R1 avec votre villa privée à la Palmeraie, Amelkis ou Guéliz — le tout livré sans attente à votre arrivée.
          </p>
        </div>

        <div
          ref={statsRowRef}
          className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg lg:gap-gutter-xl border-t border-b border-light-outline-variant dark:border-dark-outline-variant py-gutter-xl"
        >
          <div className="flex flex-col items-start lg:items-center lg:text-center gap-1">
            <span
              ref={(el) => {
                statValueRefs.current[0] = el;
              }}
              className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            >
              120+
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Voitures &amp; Motos de luxe
            </span>
          </div>
          <div className="flex flex-col items-start lg:items-center lg:text-center gap-1">
            <span
              ref={(el) => {
                statValueRefs.current[1] = el;
              }}
              className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            >
              85+
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Villas Palmeraie &amp; Penthouses
            </span>
          </div>
          <div className="flex flex-col items-start lg:items-center lg:text-center gap-1">
            <span
              ref={(el) => {
                statValueRefs.current[2] = el;
              }}
              className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface tabular-nums"
            >
              24/7
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Livraison Aéroport RAK &amp; Villa
            </span>
          </div>
          <div className="flex flex-col items-start lg:items-center lg:text-center gap-1">
            <span className="inline-flex items-center gap-1.5 font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
              <span
                ref={(el) => {
                  statValueRefs.current[3] = el;
                }}
              >
                4.9
              </span>
              <span
                className="material-symbols-outlined text-headline-lg text-terracotta dark:text-dark-secondary"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                star
              </span>
            </span>
            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Note des clients
            </span>
          </div>
        </div>
      </section>

      {/* Category Bento Showcase */}
      <section id="categories" className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-section-sm lg:py-section-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Louez votre flotte &amp; villa <em className="font-editorial italic font-normal text-terracotta dark:text-dark-secondary">à Marrakech</em>
            </h2>
          </div>
          <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
            Berlines et SUV de prestige, motos TMAX et R1, ou villas avec piscine chauffée à la Palmeraie.
          </p>
        </div>

        <div
          ref={categoriesGridRef}
          className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-gutter-md pb-gutter-sm lg:grid lg:grid-cols-4 lg:gap-gutter-lg lg:overflow-visible lg:pb-0"
        >
          {CATEGORY_CARDS.map(({ category, subtitle, stagger }) => {
            const meta = CATEGORY_META[category];
            return (
              <div
                key={category}
                className={`category-bento-item snap-start shrink-0 w-72 lg:w-auto ${stagger ? 'lg:mt-8' : ''
                  }`}
              >
                <Link
                  to={`/${meta.routeSlug}`}
                  className="group relative h-full rounded-lg overflow-hidden bg-light-surface-container-low dark:bg-dark-surface dark:border dark:border-dark-outline-variant min-h-[380px] lg:min-h-[420px] flex flex-col justify-between p-gutter-lg transition-transform duration-card-reveal ease-card-reveal hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary"
                >
                  <img
                    src={meta.heroImage}
                    alt={meta.labelPlural}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-card-reveal ease-card-reveal group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-dark-background/85 via-dark-background/25 to-dark-background/65 pointer-events-none" />
                  <header className="relative z-10 flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-title text-title-lg text-dark-on-background">
                        {meta.labelPlural}
                      </h3>
                      <p className="font-body text-body-md text-dark-on-background">{subtitle}</p>
                    </div>
                    <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface dark:bg-dark-surface/90 text-light-on-surface dark:text-dark-on-surface dark:border dark:border-dark-outline-variant shadow-sm transition-transform duration-pill-hover group-hover:scale-110">
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        north_east
                      </span>
                    </span>
                  </header>
                  <div className="relative z-10">
                    <span className="inline-flex items-center rounded-full bg-light-surface dark:bg-dark-surface/90 dark:border dark:border-dark-outline-variant px-3 py-1 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      Dès {meta.startingPriceMad.toLocaleString('fr-FR')} MAD / {meta.unitLabel}
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Fleet & Stays Grid */}
      <section id="fleet" className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-section-sm lg:py-section-lg">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg mb-gutter-xl">
          <div>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Flotte de luxe &amp; <em className="font-editorial italic font-normal text-terracotta dark:text-dark-secondary">Villas Palmeraie</em>
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Tarifs transparents en MAD et EUR — location immédiate de voitures, motos TMAX / R1 et villas privées.
            </p>
          </div>

          <div className="flex items-center gap-2 max-w-full">
            <div className="flex items-center gap-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low p-1 border border-light-outline-variant dark:border-dark-outline-variant overflow-x-auto no-scrollbar max-w-full">
              {(
                [
                  ['all', 'Tout'],
                  ['CAR', 'Voitures'],
                  ['MOTO', 'Motos'],
                  ['APARTMENT', 'Appartements'],
                  ['VILLA', 'Villas'],
                ] as const
              ).map(([value, label]) => {
                const active = activeFilter === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setActiveFilter(value)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 font-label text-label-sm transition-colors ${active
                      ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="h-96 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low animate-pulse"
              />
            ))}
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low dark:border dark:border-dark-outline-variant p-12 text-center">
            <p className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Aucune annonce ne correspond à ce filtre pour le moment
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all');
                setSearchLocation('all');
              }}
              className="mt-4 rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-5 py-2 font-label text-label-sm"
            >
              Afficher toute la sélection
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {listings.slice(0, 6).map((item) =>
              item.category === 'CAR' || item.category === 'MOTO' ? (
                <VehicleCard key={item.id} listing={item} />
              ) : (
                <PropertyCard key={item.id} listing={item} />
              ),
            )}
          </div>
        )}
      </section>

      {/* Full-Bleed Concierge Banner */}
      <section id="concierge" className="max-w-[1360px] mx-auto px-gutter-md lg:px-12 py-section-sm lg:py-section-lg">
        <article className="relative rounded-xl overflow-hidden bg-dark-background dark:bg-dark-surface dark:border dark:border-dark-outline-variant text-dark-on-background min-h-[420px] lg:min-h-[480px] grid grid-cols-1 lg:grid-cols-2 items-center">
          <img
            src="/images/concierge-rak.jpg"
            alt="Accueil conciergerie privée à l'aéroport Marrakech-Menara RAK"
            className="absolute inset-0 w-full h-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-dark-background via-dark-background/85 to-dark-background/25 pointer-events-none" />

          <div className="relative z-10 p-gutter-xl lg:p-16 flex flex-col items-start gap-gutter-lg max-w-xl">
            <span className="font-mono text-mono-sm uppercase tracking-widest text-dark-secondary">
              Terminal RAK · Livraison Voiture, Moto &amp; Villa 24h/24
            </span>
            <h2 className="font-display text-display-md-mobile lg:text-display-md text-dark-on-background text-balance">
              Conciergerie VIP &amp; <em className="font-editorial italic font-normal">Livraison sur mesure</em>
            </h2>
            <p className="font-body text-body-md lg:text-body-lg text-dark-on-surface-variant text-pretty">
              Récupérez votre Range Rover, Mercedes G63 ou Yamaha TMAX / R1 dès la sortie de Marrakech-Menara (RAK), ou rejoignez directement votre villa privée à la Palmeraie avec chef à domicile et suivi WhatsApp 24/7.
            </p>
            <footer className="pt-gutter-xs flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  openReservationModal({
                    listingTitle: 'Transfert VIP Conciergerie RAK',
                    neighborhood: 'Marrakech-Menara (RAK)',
                  })
                }
                className="inline-flex items-center justify-center gap-2 rounded-full bg-dark-primary text-dark-on-primary px-7 py-3.5 font-label text-label-lg transition-transform duration-pill-hover ease-pill-hover hover:-translate-y-0.5 active:scale-95"
              >
                <span>Découvrir la conciergerie</span>
              </button>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center rounded-full border border-dark-outline px-6 py-3.5 font-label text-label-lg text-dark-on-background hover:bg-dark-surface-container transition-colors"
              >
                Bureau de Guéliz
              </Link>
            </footer>
          </div>
        </article>
      </section>
    </div>
  );
}
