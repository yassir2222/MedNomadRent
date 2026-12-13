import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnalyticsSummaryResponse,
  CATEGORY_META,
  CATEGORY_TO_ROUTE,
  ListingRecord,
  PromoCodeRecord,
} from '@nomad/shared';

interface AdminOverviewTabProps {
  analytics: AnalyticsSummaryResponse | null;
  listings: ListingRecord[];
  promos: PromoCodeRecord[];
  days: number;
  onDaysChange: (days: number) => void;
  onEditListing: (listing: ListingRecord) => void;
  unreadInquiriesCount?: number;
  onOpenInquiries?: () => void;
  loading: boolean;
}

function formatShortDate(isoDay: string): string {
  const [, m, d] = isoDay.split('-');
  return `${d}/${m}`;
}

export function AdminOverviewTab({
  analytics,
  listings,
  promos,
  days,
  onDaysChange,
  onEditListing,
  unreadInquiriesCount = 0,
  onOpenInquiries,
  loading,
}: AdminOverviewTabProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const activeListingsCount = listings.filter((l) => l.isAvailable).length;
  const activePromosCount = promos.filter((p) => p.isActive).length;
  const totalPromoUses = promos.reduce((acc, p) => acc + p.usedCount, 0);
  const series = analytics?.dailySeries ?? [];
  const maxViews = Math.max(1, ...series.map((d) => d.views));

  const inspectedPoint = hoveredIdx !== null ? series[hoveredIdx] : null;

  return (
    <div className="dusk-stack">
      {/* Signature Dusk Panel: Daily Strip + Ruled Four-Figure Tally + Apricot Pending Strip */}
      <section className="dusk-glass" aria-label="Fréquentation et indicateurs clés">
        <div className="dusk-panel-head">
          <div>
            <h2>Fréquentation quotidienne</h2>
            <p className="dusk-panel-sub num">
              {inspectedPoint
                ? `${formatShortDate(inspectedPoint.date)} : ${inspectedPoint.uniqueVisitors} visiteurs uniques, ${inspectedPoint.views} vues`
                : 'Sélectionnez ou survolez un jour pour afficher le détail'}
            </p>
          </div>

          <div className="dusk-nav" role="group" aria-label="Période d’analyse">
            {[7, 14, 30].map((d) => {
              const active = days === d;
              return (
                <button
                  key={d}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onDaysChange(d)}
                  className="dusk-nav-btn"
                >
                  {active && <span className="dusk-nav-dot" aria-hidden="true" />}
                  <span>{d} jours</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="dusk-chart-wrap">
          {loading ? (
            <div className="dusk-skeleton" aria-busy="true" />
          ) : series.length === 0 ? (
            <div className="dusk-empty">
              <p>Les visites apparaîtront ici dès les premières consultations du site.</p>
            </div>
          ) : (
            <div className="dusk-chart-scroll">
              <div className="dusk-chart-inner">
                <div className="dusk-chart-grid">
                  {series.map((point, idx) => {
                    const totalScale =
                      point.views === 0 ? 0.04 : Math.max(0.08, point.views / maxViews);
                    const uniqueScale =
                      point.views > 0 ? Math.max(0.12, point.uniqueVisitors / point.views) : 0;
                    const isLast = idx === series.length - 1;
                    const isActive = hoveredIdx === idx || (hoveredIdx === null && isLast);
                    const dateLabel = formatShortDate(point.date);

                    return (
                      <button
                        key={point.date}
                        type="button"
                        onClick={() => setHoveredIdx((prev) => (prev === idx ? null : idx))}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onFocus={() => setHoveredIdx(idx)}
                        onBlur={() => setHoveredIdx(null)}
                        aria-label={`${dateLabel} : ${point.uniqueVisitors} visiteurs uniques, ${point.views} vues`}
                        className={`dusk-bar-col ${isActive ? 'is-active' : ''}`}
                      >
                        {isActive && <span className="dusk-bar-dot" aria-hidden="true" />}
                        <span className="dusk-bar-track">
                          <span
                            className="dusk-bar-total"
                            style={{ transform: `scaleY(${totalScale})` }}
                          >
                            {point.views > 0 && (
                              <span
                                className="dusk-bar-unique"
                                style={{ transform: `scaleY(${uniqueScale})` }}
                              />
                            )}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="dusk-chart-dates">
                  {series.map((point, idx) => {
                    const step = series.length <= 7 ? 1 : series.length <= 14 ? 2 : 4;
                    const showLabel = idx % step === 0 || idx === series.length - 1;
                    return (
                      <span key={point.date} className="dusk-chart-date">
                        {showLabel ? formatShortDate(point.date) : ''}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="dusk-chart-legend">
            <span className="dusk-legend-item">
              <span className="dusk-swatch dusk-swatch--accent" aria-hidden="true" />
              <span>Visiteurs uniques</span>
            </span>
            <span className="dusk-legend-item">
              <span className="dusk-swatch dusk-swatch--envelope" aria-hidden="true" />
              <span>Vues totales</span>
            </span>
            <span className="dusk-legend-item">
              <span className="dusk-swatch dusk-swatch--open" aria-hidden="true" />
              <span>Jour sélectionné ou en cours</span>
            </span>
          </div>
        </div>

        {/* Ruled Four-Figure Tally */}
        <div className="dusk-tally">
          <div className="dusk-tally__cell">
            <span className="dusk-tally__label">Visiteurs aujourd’hui</span>
            <span className="dusk-tally__value">
              {loading ? '—' : (analytics?.todayUniqueVisitors ?? 0).toLocaleString('fr-FR')}
            </span>
            <span className="dusk-tally__note">
              {(analytics?.todayViews ?? 0).toLocaleString('fr-FR')} vues aujourd’hui
            </span>
          </div>

          <div className="dusk-tally__cell">
            <span className="dusk-tally__label">Audience ({days} derniers jours)</span>
            <span className="dusk-tally__value">
              {loading ? '—' : (analytics?.totalViews ?? 0).toLocaleString('fr-FR')}
            </span>
            <span className="dusk-tally__note">
              {(analytics?.totalUniqueVisitors ?? 0).toLocaleString('fr-FR')} visiteurs uniques
            </span>
          </div>

          <div className="dusk-tally__cell">
            <span className="dusk-tally__label">Articles disponibles</span>
            <span className="dusk-tally__value">{activeListingsCount}</span>
            <span className="dusk-tally__note">
              sur {listings.length} annonces publiées
            </span>
          </div>

          <div className="dusk-tally__cell">
            <span className="dusk-tally__label">Codes promo actifs</span>
            <span className="dusk-tally__value">{activePromosCount}</span>
            <span className="dusk-tally__note">
              {totalPromoUses} utilisation{totalPromoUses > 1 ? 's' : ''} cumulée
              {totalPromoUses > 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {/* Apricot Pending Strip */}
        {unreadInquiriesCount > 0 && onOpenInquiries && (
          <div className="dusk-strip-open">
            <span className="dusk-strip-open__lead">
              <span className="dusk-bar-dot" aria-hidden="true" />
              <span className="num">
                {unreadInquiriesCount} nouvelle{unreadInquiriesCount > 1 ? 's' : ''} demande
                {unreadInquiriesCount > 1 ? 's' : ''} client à traiter
              </span>
            </span>
            <button type="button" onClick={onOpenInquiries} className="dusk-btn-quiet">
              Ouvrir les demandes
            </button>
          </div>
        )}
      </section>

      {/* Per-Article Traffic Table */}
      <section className="dusk-glass" aria-label="Visites par article">
        <div className="dusk-panel-head">
          <div>
            <h2>Visites par article</h2>
            <p className="dusk-panel-sub">
              Classement des véhicules, motos, appartements et villas sur {days} jours.
            </p>
          </div>
        </div>

        <div className="dusk-table-wrap">
          <table className="dusk-table">
            <thead>
              <tr>
                <th>Article</th>
                <th>Catégorie</th>
                <th className="is-num">Aujourd’hui</th>
                <th className="is-num">Vues ({days} jours)</th>
                <th className="is-num">Demandes</th>
                <th className="is-actions">Actions</th>
              </tr>
            </thead>
            <tbody>
              {(analytics?.byListing ?? []).map((row) => {
                const fullListing = listings.find((l) => l.id === row.listingId);
                const routeSlug = CATEGORY_TO_ROUTE[row.category];
                return (
                  <tr key={row.listingId}>
                    <td className="dusk-table__primary">
                      <div className="dusk-cell-media">
                        <img
                          src={row.coverImage}
                          alt={row.title}
                          width={56}
                          height={40}
                          className="dusk-thumb"
                        />
                        <div className="min-w-0">
                          <div className="dusk-title-md">{row.title}</div>
                          <div className="dusk-row__meta">
                            <span>{row.neighborhood}</span>
                            <span className="num">
                              {row.pricePerDay.toLocaleString('fr-FR')} MAD
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td data-label="Catégorie">
                      <span className="dusk-badge dusk-badge--neutral">
                        {CATEGORY_META[row.category].labelSingular}
                      </span>
                    </td>
                    <td data-label="Aujourd’hui" className="is-num">
                      {row.todayViews}
                    </td>
                    <td data-label={`Vues (${days} jours)`} className="is-num">
                      {row.totalViews}
                    </td>
                    <td data-label="Demandes" className="is-num">
                      {row.inquiriesCount}
                    </td>
                    <td data-label="Actions" className="is-actions">
                      <div className="dusk-row__actions">
                        {fullListing && (
                          <button
                            type="button"
                            onClick={() => onEditListing(fullListing)}
                            className="dusk-btn-quiet"
                          >
                            Éditer
                          </button>
                        )}
                        <Link to={`/${routeSlug}/${row.slug}`} className="dusk-btn-quiet">
                          Voir
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!loading && (analytics?.byListing ?? []).length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <div className="dusk-empty">
                      <p>Aucun article enregistré pour le moment.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
