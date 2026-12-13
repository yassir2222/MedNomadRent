import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AnalyticsSummaryResponse,
  CATEGORY_META,
  CATEGORY_TO_ROUTE,
  Category,
  InquiryRecord,
  ListingRecord,
  PromoCodeRecord,
} from '@nomad/shared';
import {
  deleteListing,
  fetchAnalyticsSummary,
  fetchInquiries,
  fetchListings,
  fetchPromos,
  toggleListingAvailability,
} from '../../lib/api';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { usePageMeta } from '../../components/seo/ListingJsonLd';
import { AdminOverviewTab } from './AdminOverviewTab';
import { AdminListingEditor } from './AdminListingEditor';
import { AdminPromosTab } from './AdminPromosTab';
import { AdminInquiriesTab } from './AdminInquiriesTab';
import './admin.css';

type AdminTab = 'overview' | 'listings' | 'promos' | 'inquiries';
type DuskMode = 'dark' | 'light';

const DUSK_MODE_STORAGE_KEY = 'nomad_admin_dusk_mode';

const NAV_ITEMS: ReadonlyArray<{
  id: AdminTab;
  label: string;
  shortLabel: string;
  icon: string;
  subtitle: string;
}> = [
  {
    id: 'overview',
    label: 'Vue d’ensemble',
    shortLabel: 'Aperçu',
    icon: 'monitoring',
    subtitle: 'Audience quotidienne, annonces actives et demandes en attente à Marrakech.',
  },
  {
    id: 'listings',
    label: 'Articles & Flotte',
    shortLabel: 'Articles',
    icon: 'directions_car',
    subtitle: 'Catalogue des voitures, motos, appartements et villas avec médias, tags et tarifs.',
  },
  {
    id: 'promos',
    label: 'Codes Promo',
    shortLabel: 'Promos',
    icon: 'confirmation_number',
    subtitle: 'Remises en pourcentage ou montant fixe MAD, plafonds et validité.',
  },
  {
    id: 'inquiries',
    label: 'Demandes',
    shortLabel: 'Demandes',
    icon: 'inbox',
    subtitle: 'Suivi des réservations reçues depuis le site et la conciergerie.',
  },
];

const VALID_TABS: ReadonlySet<string> = new Set(['overview', 'listings', 'promos', 'inquiries']);

function readInitialMode(): DuskMode {
  try {
    const saved = window.localStorage.getItem(DUSK_MODE_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function AdminDashboard() {
  usePageMeta(
    'Portail Admin : NOMAD Motion Marrakech',
    'Gestion des articles, médias, codes promo et statistiques de visites à Marrakech.',
  );

  const { formatPrice } = useAppPreferences();
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab');
  const tab: AdminTab = rawTab && VALID_TABS.has(rawTab) ? (rawTab as AdminTab) : 'overview';

  const setTab = useCallback(
    (nextTab: AdminTab) => {
      setSearchParams(
        (prev) => {
          const updated = new URLSearchParams(prev);
          if (nextTab === 'overview') {
            updated.delete('tab');
          } else {
            updated.set('tab', nextTab);
          }
          return updated;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const [duskMode, setDuskMode] = useState<DuskMode>(readInitialMode);
  const [analyticsDays, setAnalyticsDays] = useState<number>(14);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);

  const [listings, setListings] = useState<ListingRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [promos, setPromos] = useState<PromoCodeRecord[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummaryResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyListingId, setBusyListingId] = useState<string | null>(null);

  const [filterCat, setFilterCat] = useState<'all' | Category>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<ListingRecord | null>(null);

  const handleModeChange = (mode: DuskMode) => {
    setDuskMode(mode);
    try {
      window.localStorage.setItem(DUSK_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage restrictions
    }
  };

  const loadAll = useCallback(
    async (days = analyticsDays) => {
      setLoading(true);
      setLoadError(null);
      try {
        const [l, inq, pr, an] = await Promise.all([
          fetchListings({ includeUnavailable: true }),
          fetchInquiries(),
          fetchPromos(),
          fetchAnalyticsSummary(days),
        ]);
        setListings(l);
        setInquiries(inq);
        setPromos(pr);
        setAnalytics(an);
      } catch (err) {
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Impossible de joindre le serveur API. Vérifiez que PostgreSQL et le serveur Express sont démarrés.',
        );
      } finally {
        setLoading(false);
      }
    },
    [analyticsDays],
  );

  useEffect(() => {
    loadAll(analyticsDays);
  }, [analyticsDays, loadAll]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSidebarOpen(false);
        window.requestAnimationFrame(() => menuToggleRef.current?.focus());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  const handleCloseDrawer = () => {
    setSidebarOpen(false);
    window.requestAnimationFrame(() => menuToggleRef.current?.focus());
  };

  const handleOpenCreate = () => {
    setEditingListing(null);
    setEditorOpen(true);
    setTab('listings');
    setSidebarOpen(false);
  };

  const handleOpenEdit = (item: ListingRecord) => {
    setEditingListing(item);
    setEditorOpen(true);
    setTab('listings');
    setSidebarOpen(false);
  };

  const handleToggleAvailability = async (item: ListingRecord) => {
    setActionError(null);
    setBusyListingId(item.id);
    try {
      await toggleListingAvailability(item.id, !item.isAvailable);
      await loadAll(analyticsDays);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : `Impossible de modifier le statut de « ${item.title} ».`,
      );
    } finally {
      setBusyListingId(null);
    }
  };

  const handleDeleteListing = async (item: ListingRecord) => {
    if (!window.confirm(`Supprimer définitivement « ${item.title} » ?`)) return;
    setActionError(null);
    setBusyListingId(item.id);
    try {
      await deleteListing(item.id);
      await loadAll(analyticsDays);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : `Impossible de supprimer « ${item.title} ».`,
      );
    } finally {
      setBusyListingId(null);
    }
  };

  const viewsMap = useMemo(() => {
    const map = new Map<string, { total: number; today: number }>();
    for (const row of analytics?.byListing ?? []) {
      map.set(row.listingId, { total: row.totalViews, today: row.todayViews });
    }
    return map;
  }, [analytics]);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((item) => {
      if (filterCat !== 'all' && item.category !== filterCat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.neighborhood.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.tags ?? []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [listings, filterCat, searchQuery]);

  const unreadInquiriesCount = inquiries.filter((i) => i.status === 'NEW').length;
  const currentNav = NAV_ITEMS.find((n) => n.id === tab) ?? NAV_ITEMS[0];

  return (
    <div className="dusk-admin" data-dusk-mode={duskMode}>
      <a className="dusk-skip" href="#admin-main">
        Aller au contenu
      </a>

      {/* Redesigned Pro & Mobile-Friendly Sticky Navbar */}
      <header className="dusk-topbar">
        <div className="dusk-topbar__inner">
          <div className="dusk-brand-group">
            <button
              ref={menuToggleRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Ouvrir le menu administration"
              aria-expanded={sidebarOpen}
              className="dusk-icon-btn dusk-menu-toggle"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                menu
              </span>
            </button>

            <Link to="/" aria-label="NOMAD Motion, retour au site" className="dusk-brand">
              <span className="dusk-brand__mark" aria-hidden="true" />
              <span>NOMAD Motion</span>
            </Link>
            <span className="dusk-brand__sub dusk-desktop-only">Admin</span>
          </div>

          <nav aria-label="Navigation Administration" className="dusk-nav-rail dusk-nav--desktop">
            {NAV_ITEMS.map((item) => {
              const active = tab === item.id;
              const badgeValue =
                item.id === 'listings'
                  ? listings.length
                  : item.id === 'promos'
                    ? promos.filter((p) => p.isActive).length
                    : item.id === 'inquiries'
                      ? unreadInquiriesCount
                      : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setTab(item.id);
                    setEditorOpen(false);
                    setSidebarOpen(false);
                  }}
                  className="dusk-nav-pill"
                >
                  <span
                    className="material-symbols-outlined text-title-md dusk-nav-pill__icon"
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <span>{item.shortLabel}</span>
                  {badgeValue > 0 && (
                    <span
                      className={`dusk-nav-pill__badge ${
                        item.id === 'inquiries' ? 'dusk-nav-pill__badge--open' : ''
                      }`}
                    >
                      {badgeValue}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="dusk-topbar__actions">
            <button
              type="button"
              onClick={() => handleModeChange(duskMode === 'dark' ? 'light' : 'dark')}
              aria-label={
                duskMode === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'
              }
              className="dusk-icon-btn"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                {duskMode === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => loadAll(analyticsDays)}
              aria-label="Actualiser les données"
              className="dusk-icon-btn dusk-desktop-only"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                refresh
              </span>
            </button>

            <Link
              to="/"
              aria-label="Ouvrir le site public"
              className="dusk-btn-quiet dusk-desktop-only"
            >
              <span>Site</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                open_in_new
              </span>
            </Link>

            <button type="button" onClick={handleOpenCreate} className="dusk-btn-primary">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              <span className="dusk-desktop-only">Nouvel article</span>
              <span className="dusk-mobile-only">Ajouter</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {sidebarOpen && (
        <div
          className="dusk-drawer-backdrop"
          onClick={handleCloseDrawer}
          role="dialog"
          aria-modal="true"
          aria-label="Menu administration"
        >
          <aside className="dusk-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="dusk-stack">
              <div className="dusk-toolbar">
                <Link to="/" className="dusk-brand" onClick={() => setSidebarOpen(false)}>
                  <span className="dusk-brand__mark" aria-hidden="true" />
                  <span>NOMAD Motion</span>
                </Link>
                <button
                  type="button"
                  onClick={handleCloseDrawer}
                  aria-label="Fermer le menu"
                  className="dusk-icon-btn"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              <nav aria-label="Menu mobile administration" className="dusk-drawer__nav">
                {NAV_ITEMS.map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-current={active ? 'page' : undefined}
                      onClick={() => {
                        setTab(item.id);
                        setEditorOpen(false);
                        setSidebarOpen(false);
                      }}
                      className="dusk-nav-btn"
                    >
                      {active && <span className="dusk-nav-dot" aria-hidden="true" />}
                      <span>{item.label}</span>
                      {item.id === 'inquiries' && unreadInquiriesCount > 0 && (
                        <span className="dusk-nav-count">{unreadInquiriesCount}</span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="dusk-stack--sm">
              <button
                type="button"
                onClick={() => {
                  loadAll(analyticsDays);
                  handleCloseDrawer();
                }}
                className="dusk-btn-quiet"
              >
                Actualiser les données
              </button>

              <div
                role="group"
                aria-label="Mode d’apparence mobile"
                className="dusk-mode-switch"
              >
                <button
                  type="button"
                  onClick={() => handleModeChange('dark')}
                  aria-pressed={duskMode === 'dark'}
                  className="dusk-mode-btn"
                >
                  Sombre
                </button>
                <button
                  type="button"
                  onClick={() => handleModeChange('light')}
                  aria-pressed={duskMode === 'light'}
                  className="dusk-mode-btn"
                >
                  Clair
                </button>
              </div>

              <Link to="/" className="dusk-btn-quiet" onClick={() => setSidebarOpen(false)}>
                Retour au site
              </Link>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main id="admin-main" className="dusk-main">
        <div className="dusk-page-head">
          <div>
            <h1>{currentNav.label}</h1>
            <p className="dusk-page-head__sub">{currentNav.subtitle}</p>
          </div>
        </div>

        {(loadError || actionError) && (
          <div className="dusk-banner-error" role="alert">
            <p>{loadError ?? actionError}</p>
            <button
              type="button"
              onClick={() => {
                setActionError(null);
                if (loadError) loadAll(analyticsDays);
              }}
              className="dusk-btn-quiet"
            >
              {loadError ? 'Réessayer' : 'Fermer'}
            </button>
          </div>
        )}

        {tab === 'overview' && (
          <AdminOverviewTab
            analytics={analytics}
            listings={listings}
            promos={promos}
            days={analyticsDays}
            onDaysChange={setAnalyticsDays}
            onEditListing={handleOpenEdit}
            unreadInquiriesCount={unreadInquiriesCount}
            onOpenInquiries={() => setTab('inquiries')}
            loading={loading}
          />
        )}

        {tab === 'listings' && (
          <div className="dusk-stack">
            {editorOpen && (
              <AdminListingEditor
                initialListing={editingListing}
                duskMode={duskMode}
                onCancel={() => {
                  setEditorOpen(false);
                  setEditingListing(null);
                }}
                onSaved={async () => {
                  setEditorOpen(false);
                  setEditingListing(null);
                  await loadAll(analyticsDays);
                }}
              />
            )}

            {/* Ruled Category Tabs & Search */}
            <div className="dusk-toolbar">
              <div className="dusk-nav dusk-nav--wrap" role="tablist" aria-label="Filtrer par catégorie">
                {(
                  [
                    ['all', 'Tous'],
                    ['CAR', 'Voitures'],
                    ['MOTO', 'Motos'],
                    ['APARTMENT', 'Appartements'],
                    ['VILLA', 'Villas'],
                  ] as const
                ).map(([val, label]) => {
                  const selected = filterCat === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setFilterCat(val)}
                      className="dusk-nav-btn"
                    >
                      {selected && <span className="dusk-nav-dot" aria-hidden="true" />}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="dusk-search-wrap">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un article ou quartier"
                  aria-label="Rechercher dans les articles"
                  className="dusk-field"
                />
              </div>
            </div>

            {loading ? (
              <div className="dusk-stack--sm" aria-busy="true">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="dusk-skeleton" />
                ))}
              </div>
            ) : (
              <section className="dusk-glass" aria-label="Liste des articles">
                {filteredListings.length === 0 ? (
                  listings.length > 0 ? (
                    <div className="dusk-empty">
                      <h2 className="dusk-title-md">Aucun article ne correspond aux filtres</h2>
                      <p>Modifiez la recherche ou réinitialisez la catégorie sélectionnée.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setFilterCat('all');
                          setSearchQuery('');
                        }}
                        className="dusk-btn-quiet"
                      >
                        Réinitialiser les filtres
                      </button>
                    </div>
                  ) : (
                    <div className="dusk-empty">
                      <h2 className="dusk-title-md">Aucun article trouvé</h2>
                      <p>
                        Créez un premier véhicule, moto ou villa pour alimenter le catalogue.
                      </p>
                      <button type="button" onClick={handleOpenCreate} className="dusk-btn-quiet">
                        Ajouter un article
                      </button>
                    </div>
                  )
                ) : (
                  <div className="dusk-list">
                    {filteredListings.map((item) => {
                      const stats = viewsMap.get(item.id) ?? { total: 0, today: 0 };
                      const videosCount = item.videos?.length ?? 0;
                      const routeSlug = CATEGORY_TO_ROUTE[item.category];
                      const isBusy = busyListingId === item.id;
                      return (
                        <article key={item.id} className="dusk-row">
                          <div className="dusk-row__lead">
                            <img
                              src={item.images[0] ?? CATEGORY_META[item.category].heroImage}
                              alt={item.title}
                              width={96}
                              height={64}
                              className="dusk-thumb dusk-thumb--lg"
                            />
                            <div className="min-w-0">
                              <div className="dusk-cluster">
                                <h2 className="dusk-title-md">{item.title}</h2>
                                <span className="dusk-badge dusk-badge--neutral">
                                  {CATEGORY_META[item.category].labelSingular}
                                </span>
                                {item.isFeatured && (
                                  <span className="dusk-badge dusk-badge--matched">Vedette</span>
                                )}
                                {item.latitude != null && item.longitude != null && (
                                  <span className="dusk-badge dusk-badge--neutral">Carte</span>
                                )}
                                {(item.tags ?? []).slice(0, 3).map((tag) => (
                                  <span key={tag} className="dusk-badge dusk-badge--neutral">
                                    {tag}
                                  </span>
                                ))}
                              </div>
                              <div className="dusk-row__meta">
                                <span>{item.neighborhood}</span>
                                <span className="num">
                                  {formatPrice(item.pricePerDay)} /{' '}
                                  {CATEGORY_META[item.category].unitLabel}
                                </span>
                                <span className="num">
                                  {item.images.length} photo{item.images.length > 1 ? 's' : ''}
                                </span>
                                {videosCount > 0 && (
                                  <span className="num">
                                    {videosCount} vidéo{videosCount > 1 ? 's' : ''}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="dusk-row__actions">
                            <span className="dusk-badge dusk-badge--neutral num">
                              {stats.total} vues ({stats.today} aujourd’hui)
                            </span>

                            <button
                              type="button"
                              disabled={isBusy}
                              aria-pressed={item.isAvailable}
                              aria-label={`Disponibilité pour ${item.title} : ${
                                item.isAvailable ? 'Disponible, cliquer pour masquer' : 'Masqué, cliquer pour publier'
                              }`}
                              onClick={() => handleToggleAvailability(item)}
                              className={`dusk-status-btn ${
                                item.isAvailable
                                  ? 'dusk-status-btn--matched'
                                  : 'dusk-status-btn--open'
                              }`}
                            >
                              {item.isAvailable ? 'Disponible' : 'Masqué'}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleOpenEdit(item)}
                              className="dusk-btn-quiet"
                            >
                              Éditer
                            </button>

                            <Link to={`/${routeSlug}/${item.slug}`} className="dusk-btn-quiet">
                              Voir
                            </Link>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeleteListing(item)}
                              className="dusk-btn-danger"
                            >
                              Supprimer
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {tab === 'promos' && (
          <AdminPromosTab
            promos={promos}
            onRefresh={() => loadAll(analyticsDays)}
            loading={loading}
          />
        )}

        {tab === 'inquiries' && (
          <AdminInquiriesTab
            inquiries={inquiries}
            onRefresh={() => loadAll(analyticsDays)}
            loading={loading}
          />
        )}
      </main>

      {/* Fixed Bottom Mobile Tab Bar */}
      <nav aria-label="Raccourcis mobiles administration" className="dusk-mobile-tabbar">
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setTab(item.id);
                setEditorOpen(false);
                setSidebarOpen(false);
              }}
              className="dusk-mobile-tab"
            >
              <span
                className="material-symbols-outlined text-title-md dusk-mobile-tab__icon"
                aria-hidden="true"
              >
                {item.icon}
              </span>
              <span>{item.shortLabel}</span>
              {item.id === 'inquiries' && unreadInquiriesCount > 0 && (
                <span className="dusk-mobile-tab__dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
