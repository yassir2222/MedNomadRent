import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ApartmentAttributes,
  CATEGORY_META,
  CATEGORY_TO_ROUTE,
  CarAttributes,
  Category,
  ListingRecord,
  MotoAttributes,
  VillaAttributes,
  translateAttrValue,
} from '@nomad/shared';
import { fetchListings } from '../lib/api';
import { useAppPreferences } from '../context/AppPreferencesContext';
import { usePageMeta } from '../components/seo/ListingJsonLd';
import { CatalogLightboxModal } from '../components/catalog/CatalogLightboxModal';

gsap.registerPlugin(Flip, ScrollTrigger, useGSAP);

type CatalogFilterTab = 'all' | Category | 'rak' | 'palmeraie';

interface CategoryCatalogPageProps {
  category?: Category;
}

const CATALOG_TABS: ReadonlyArray<{
  id: CatalogFilterTab;
  label: string;
  icon: string;
}> = [
  { id: 'all', label: 'Tout', icon: 'grid_view' },
  { id: 'CAR', label: 'Voitures', icon: 'directions_car' },
  { id: 'MOTO', label: 'Motos', icon: 'two_wheeler' },
  { id: 'VILLA', label: 'Villas', icon: 'villa' },
  { id: 'APARTMENT', label: 'Appartements', icon: 'apartment' },
  { id: 'rak', label: 'Livraison RAK', icon: 'flight_land' },
  { id: 'palmeraie', label: 'Palmeraie', icon: 'park' },
];

function getCardSummary(item: ListingRecord): string {
  if (item.category === 'CAR') {
    const a = item.attributes as CarAttributes;
    const hasRak = item.features.some((f) => f.includes('RAK'));
    return `${item.neighborhood} · ${a.horsepower ? `${a.horsepower} ch` : a.brand} · ${hasRak ? 'Livraison RAK' : translateAttrValue(a.transmission)}`;
  }
  if (item.category === 'MOTO') {
    const a = item.attributes as MotoAttributes;
    return `${item.neighborhood} · ${a.engineCc} cm³ · 2 Casques`;
  }
  if (item.category === 'VILLA') {
    const a = item.attributes as VillaAttributes;
    return `${item.neighborhood} · ${a.bedrooms} Suites · ${translateAttrValue(a.poolType)}`;
  }
  const a = item.attributes as ApartmentAttributes;
  return `${item.neighborhood} · ${a.bedrooms} Chambres · ${a.areaSqm} m²`;
}

function getCardRating(item: ListingRecord): string {
  return item.isFeatured ? '4.99' : '4.95';
}

export function CategoryCatalogPage({ category }: CategoryCatalogPageProps) {
  const meta = category ? CATEGORY_META[category] : null;
  usePageMeta(
    meta
      ? meta.seoTitle
      : 'Catalogue Marrakech — Voitures de Luxe, Motos TMAX & R1, Villas Palmeraie | NOMAD Motion',
    meta
      ? meta.seoDescription
      : 'Explorez notre collection privée à Marrakech : voitures de prestige, motos, penthouses à Guéliz et villas à la Palmeraie livrés depuis Menara (RAK).',
  );

  const { formatPrice } = useAppPreferences();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialNeighborhood = searchParams.get('neighborhood') || 'all';

  const [activeTab, setActiveTab] = useState<CatalogFilterTab>(category ?? 'all');
  const [neighborhoodFilter, setNeighborhoodFilter] = useState<string>(initialNeighborhood);
  const [allListings, setAllListings] = useState<ListingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [lightboxListing, setLightboxListing] = useState<ListingRecord | null>(null);

  const pageRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const tabButtonRefs = useRef<Partial<Record<CatalogFilterTab, HTMLButtonElement | null>>>({});
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const hasAnimatedInitialGrid = useRef(false);

  // Sync active tab when route category prop changes
  useEffect(() => {
    setActiveTab(category ?? 'all');
  }, [category]);

  useEffect(() => {
    setNeighborhoodFilter(searchParams.get('neighborhood') || 'all');
  }, [searchParams]);

  // Fetch full Marrakech collection once for instantaneous Flip-animated filtering
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError(null);

    fetchListings()
      .then((rows) => {
        if (!cancelled) {
          setAllListings(rows);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchError(
            err instanceof Error
              ? err.message
              : 'Impossible de charger la collection Marrakech.',
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  const filteredListings = useMemo(() => {
    return allListings.filter((item) => {
      if (neighborhoodFilter !== 'all' && item.neighborhood !== neighborhoodFilter) {
        return false;
      }
      if (activeTab === 'all') return true;
      if (activeTab === 'rak') {
        return (
          item.features.some((f) => f.toUpperCase().includes('RAK')) ||
          item.category === 'CAR'
        );
      }
      if (activeTab === 'palmeraie') {
        return item.neighborhood.toLowerCase().includes('palmeraie');
      }
      return item.category === activeTab;
    });
  }, [allListings, activeTab, neighborhoodFilter]);

  // Entrance choreography for editorial header + sticky tab bar
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (headerRef.current) {
          gsap.from(headerRef.current.children, {
            y: 22,
            autoAlpha: 0,
            filter: 'blur(5px)',
            duration: 0.7,
            stagger: 0.1,
            ease: 'power3.out',
            clearProps: 'transform,filter',
          });
        }
        gsap.from('.cat-tab', {
          y: 12,
          autoAlpha: 0,
          duration: 0.48,
          stagger: 0.04,
          ease: 'power2.out',
          clearProps: 'transform',
        });
      });
      return () => mm.revert();
    },
    { scope: pageRef },
  );

  // Sliding GSAP underline indicator under the active category tab
  const syncIndicator = useCallback((instant = false) => {
    const activeBtn = tabButtonRefs.current[activeTab];
    const indicator = indicatorRef.current;
    const bar = barRef.current;
    if (!activeBtn || !indicator || !bar) return;

    const btnLeft = activeBtn.offsetLeft;
    const btnWidth = activeBtn.offsetWidth;
    const inset = Math.round(btnWidth * 0.12);
    const targetX = btnLeft + inset;
    const targetW = Math.max(16, btnWidth - inset * 2);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || prefersReduced) {
      gsap.set(indicator, { x: targetX, width: targetW, autoAlpha: 1 });
    } else {
      gsap.to(indicator, {
        x: targetX,
        width: targetW,
        autoAlpha: 1,
        duration: 0.42,
        ease: 'power3.out',
      });
    }
  }, [activeTab]);

  useGSAP(
    () => {
      syncIndicator(false);
      const onResize = () => syncIndicator(true);
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    },
    { scope: pageRef, dependencies: [activeTab] },
  );

  // Initial scroll-batch stagger reveal when listings first arrive
  useGSAP(
    () => {
      if (loading || filteredListings.length === 0 || hasAnimatedInitialGrid.current) return;
      hasAnimatedInitialGrid.current = true;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        ScrollTrigger.batch('.catalog-card', {
          start: 'top 92%',
          once: true,
          onEnter: (batch) => {
            gsap.fromTo(
              batch,
              { y: 26, autoAlpha: 0, scale: 0.98 },
              {
                y: 0,
                autoAlpha: 1,
                scale: 1,
                duration: 0.58,
                stagger: 0.06,
                ease: 'power3.out',
                clearProps: 'transform',
              },
            );
          },
        });
      });
      return () => mm.revert();
    },
    { scope: pageRef, dependencies: [loading, filteredListings.length] },
  );

  // GSAP Flip layout transition whenever filter state updates
  useLayoutEffect(() => {
    const state = flipStateRef.current;
    if (!state) return;
    flipStateRef.current = null;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    Flip.from(state, {
      targets: '.catalog-card',
      duration: 0.52,
      ease: 'power3.out',
      stagger: 0.035,
      absolute: true,
      scale: true,
      onEnter: (elements) =>
        gsap.fromTo(
          elements,
          { autoAlpha: 0, y: 20, scale: 0.96 },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.45,
            stagger: 0.035,
            ease: 'power3.out',
            clearProps: 'transform',
          },
        ),
      onLeave: (elements) =>
        gsap.to(elements, {
          autoAlpha: 0,
          scale: 0.95,
          duration: 0.24,
          ease: 'power2.in',
        }),
    });
  }, [activeTab, neighborhoodFilter]);

  const handleSelectTab = (tabId: CatalogFilterTab) => {
    if (tabId === activeTab) return;
    flipStateRef.current = Flip.getState('.catalog-card');
    setActiveTab(tabId);
    tabButtonRefs.current[tabId]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  const clearNeighborhood = () => {
    flipStateRef.current = Flip.getState('.catalog-card');
    setNeighborhoodFilter('all');
    const next = new URLSearchParams(searchParams);
    next.delete('neighborhood');
    setSearchParams(next);
  };

  const resetAllFilters = () => {
    flipStateRef.current = Flip.getState('.catalog-card');
    setActiveTab('all');
    setNeighborhoodFilter('all');
    const next = new URLSearchParams(searchParams);
    next.delete('neighborhood');
    setSearchParams(next);
  };

  const activeCategoryMeta =
    activeTab === 'CAR' || activeTab === 'MOTO' || activeTab === 'APARTMENT' || activeTab === 'VILLA'
      ? CATEGORY_META[activeTab]
      : null;

  return (
    <div
      ref={pageRef}
      className="max-w-[1360px] w-full mx-auto px-gutter-md lg:px-12 pt-4 lg:pt-8 pb-section-sm lg:pb-section-lg"
    >
      {/* Breadcrumb */}
      <nav
        aria-label="Fil d'Ariane"
        className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-md"
      >
        <Link to="/" className="hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors">
          Marrakech
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-light-on-surface dark:text-dark-on-surface">
          {activeCategoryMeta ? activeCategoryMeta.labelPlural : 'Catalogue'}
        </span>
      </nav>

      {/* Calm Editorial Header */}
      <section
        ref={headerRef}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg mb-gutter-xl"
      >
        <div className="flex flex-col gap-2">
          <p className="font-mono text-mono-sm uppercase tracking-widest text-terracotta dark:text-dark-secondary">
            {activeCategoryMeta ? activeCategoryMeta.heroEyebrow : 'Marrakech · Collection Privée'}
          </p>
          <h1 className="font-display text-display-md-mobile lg:text-display-md text-light-on-surface dark:text-dark-on-surface text-balance">
            {activeCategoryMeta ? (
              <>
                {activeCategoryMeta.heroTitle}{' '}
                <em className="font-editorial italic font-normal text-terracotta dark:text-dark-secondary">
                  {activeCategoryMeta.heroAccent}
                </em>
              </>
            ) : (
              <>
                Explorez le{' '}
                <em className="font-editorial italic font-normal text-terracotta dark:text-dark-secondary">
                  Catalogue
                </em>
              </>
            )}
          </h1>
        </div>
        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant max-w-sm">
          {activeCategoryMeta
            ? activeCategoryMeta.heroSubtitle
            : 'Touchez une photographie pour inspecter les angles et équipements — livraison partout à Marrakech.'}
        </p>
      </section>

      {/* Airbnb + Apple Illustrative Icon Category Filter Bar */}
      <section
        aria-label="Filtres de catégorie"
        className="sticky top-20 z-30 bg-light-surface/95 dark:bg-dark-background/95 backdrop-blur-md border-b border-light-outline-variant dark:border-dark-outline-variant mb-10"
      >
        <div className="flex items-center justify-between gap-gutter-md">
          <div
            ref={barRef}
            className="relative flex items-center gap-gutter-lg lg:gap-10 overflow-x-auto no-scrollbar py-2"
          >
            {CATALOG_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabButtonRefs.current[tab.id] = el;
                  }}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`cat-tab relative flex flex-col items-center gap-1.5 pb-3 px-2 shrink-0 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary rounded-sm ${
                    isActive
                      ? 'text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-md flex items-center justify-center transition-colors duration-200 ${
                      isActive
                        ? 'bg-sand-tint text-terracotta dark:bg-dark-secondary/20 dark:text-dark-secondary'
                        : 'bg-light-surface-container-low dark:bg-dark-surface-container-low'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      {tab.icon}
                    </span>
                  </span>
                  <span className="font-label text-label-sm whitespace-nowrap">{tab.label}</span>
                </button>
              );
            })}

            {/* GSAP Sliding Underline */}
            <span
              ref={indicatorRef}
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 h-[2px] bg-terracotta dark:bg-dark-secondary rounded-full opacity-0"
            />
          </div>

          <div className="hidden md:flex items-center gap-3 shrink-0 pb-2">
            {neighborhoodFilter !== 'all' && (
              <button
                type="button"
                onClick={clearNeighborhood}
                className="inline-flex items-center gap-1.5 rounded-full bg-sand-tint dark:bg-dark-secondary/15 px-3 py-1 font-label text-label-sm text-on-sand-tint dark:text-dark-secondary hover:opacity-85 transition-opacity"
              >
                <span>{neighborhoodFilter}</span>
                <span aria-hidden="true">×</span>
              </button>
            )}
            <span className="font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
              {loading
                ? 'CHARGEMENT...'
                : `${filteredListings.length} ${filteredListings.length === 1 ? 'ANNONCE' : 'ANNONCES'}`}
            </span>
          </div>
        </div>
      </section>

      {/* Catalog Grid */}
      <section aria-label="Grille du catalogue">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-gutter-xl gap-y-12">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="flex flex-col gap-3.5">
                <div className="w-full aspect-[4/3] rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low animate-pulse" />
                <div className="h-5 w-2/3 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low animate-pulse" />
                <div className="h-4 w-1/2 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low animate-pulse" />
              </div>
            ))}
          </div>
        ) : fetchError ? (
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center max-w-xl mx-auto">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Catalogue momentanément indisponible
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              {fetchError}
            </p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="creative-btn mt-5 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-2.5 font-label text-label-sm"
            >
              Réessayer
            </button>
          </div>
        ) : filteredListings.length === 0 ? (
          <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface border border-light-outline-variant dark:border-dark-outline-variant p-12 text-center">
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Aucun véhicule ou séjour ne correspond à ce filtre
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
              Affichez toute la collection Marrakech ou choisissez un autre univers ci-dessus.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="creative-btn mt-4 rounded-md bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-2.5 font-label text-label-sm"
            >
              Tout afficher
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-gutter-xl gap-y-12">
            {filteredListings.map((item) => {
              const itemMeta = CATEGORY_META[item.category];
              const routeSlug = CATEGORY_TO_ROUTE[item.category];
              const detailPath = `/${routeSlug}/${item.slug}`;

              return (
                <article
                  key={item.id}
                  data-flip-id={item.id}
                  className="catalog-card group flex flex-col gap-3.5"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxListing(item)}
                    aria-label={`Aperçu rapide de ${item.title}`}
                    className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta dark:focus-visible:ring-dark-secondary"
                  >
                    <img
                      src={item.images[0] ?? itemMeta.heroImage}
                      alt={`${item.title} à ${item.neighborhood}, Marrakech`}
                      className="catalog-card-img w-full h-full object-cover"
                    />
                    <span
                      className="absolute bottom-3 right-3 liquid-glass w-9 h-9 rounded-md flex items-center justify-center text-light-on-surface dark:text-dark-on-surface opacity-90 group-hover:opacity-100 transition-opacity"
                      aria-hidden="true"
                    >
                      <span className="material-symbols-outlined text-[18px]">open_in_full</span>
                    </span>
                  </button>

                  <div className="flex flex-col gap-1 px-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <Link
                        to={detailPath}
                        className="hover:text-terracotta dark:hover:text-dark-secondary transition-colors min-w-0"
                      >
                        <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface truncate">
                          {item.title}
                        </h2>
                      </Link>
                      <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface shrink-0 tabular-nums">
                        <span
                          className="material-symbols-outlined text-[14px] text-terracotta dark:text-dark-secondary"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          star
                        </span>
                        {getCardRating(item)}
                      </span>
                    </div>

                    <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {getCardSummary(item)}
                    </p>

                    <div className="flex items-center justify-between pt-1.5 gap-2">
                      <p className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                        {formatPrice(item.pricePerDay)}{' '}
                        <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-body">
                          / {itemMeta.unitLabel}
                        </span>
                      </p>

                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => setLightboxListing(item)}
                          className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors"
                        >
                          Aperçu
                        </button>
                        <Link
                          to={detailPath}
                          className="font-label text-label-sm text-terracotta dark:text-dark-secondary hover:underline inline-flex items-center gap-1"
                        >
                          <span>Détails</span>
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            arrow_forward
                          </span>
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <CatalogLightboxModal
        listing={lightboxListing}
        onClose={() => setLightboxListing(null)}
      />
    </div>
  );
}
