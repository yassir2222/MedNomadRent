import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CATEGORY_META,
  Category,
  ListingRecord,
  ROUTE_TO_CATEGORY,
} from '@nomad/shared';
import { fetchListingBySlug } from '../lib/api';
import { ListingJsonLd } from '../components/seo/ListingJsonLd';
import { CarMotoDetailView } from '../components/detail/CarMotoDetailView';
import { ApartmentVillaDetailView } from '../components/detail/ApartmentVillaDetailView';
import { VehicleCard } from '../components/catalog/cards/VehicleCard';
import { PropertyCard } from '../components/catalog/cards/PropertyCard';

interface ListingDetailPageProps {
  expectedCategory?: Category;
}

export function ListingDetailPage({ expectedCategory }: ListingDetailPageProps) {
  const { category: routeCategory, slug } = useParams<{ category?: string; slug: string }>();
  const resolvedCategory =
    expectedCategory ?? (routeCategory ? ROUTE_TO_CATEGORY[routeCategory.toLowerCase()] : undefined);

  const [listing, setListing] = useState<ListingRecord | null>(null);
  const [related, setRelated] = useState<ListingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchListingBySlug(slug, resolvedCategory)
      .then((res) => {
        if (!cancelled) {
          setListing(res.listing);
          setRelated(res.related);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Annonce introuvable');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug, resolvedCategory]);

  if (loading) {
    return (
      <div className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-16">
        <div className="h-[460px] rounded-xl bg-light-surface-container-low dark:bg-dark-surface animate-pulse" />
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-20 text-center">
        <h1 className="font-display text-display-md text-light-on-surface dark:text-dark-on-surface mb-3">
          Annonce introuvable
        </h1>
        <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant mb-6">
          {error || 'Cette annonce à Marrakech a peut-être été archivée ou déplacée.'}
        </p>
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-full bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary px-6 py-3 font-label text-label-lg"
        >
          Retour à l’accueil Marrakech
        </Link>
      </div>
    );
  }

  const meta = CATEGORY_META[listing.category];
  const isVehicle = listing.category === 'CAR' || listing.category === 'MOTO';

  const seoTitle = `${listing.title} à ${listing.neighborhood}, Marrakech — NOMAD Motion`;
  const seoDescription = `${listing.title} disponible à ${listing.neighborhood}, Marrakech dès ${listing.pricePerDay.toLocaleString('fr-FR')} MAD/${meta.unitLabel}. ${listing.description.slice(0, 110)}`;

  return (
    <div className="max-w-[1360px] mx-auto px-gutter-lg lg:px-12 py-gutter-lg lg:py-gutter-xl">
      <ListingJsonLd listing={listing} seoTitle={seoTitle} seoDescription={seoDescription} />

      <nav aria-label="Fil d'Ariane" className="flex items-center gap-2 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-gutter-lg">
        <Link to="/" className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
          Marrakech
        </Link>
        <span>/</span>
        <Link to={`/${meta.routeSlug}`} className="hover:text-light-on-surface dark:hover:text-dark-on-surface">
          {meta.labelPlural}
        </Link>
        <span>/</span>
        <span className="text-light-on-surface dark:text-dark-on-surface truncate">{listing.title}</span>
      </nav>

      {isVehicle ? (
        <CarMotoDetailView listing={listing} />
      ) : (
        <ApartmentVillaDetailView listing={listing} />
      )}

      {related.length > 0 && (
        <section className="mt-section-lg pt-section-sm border-t border-light-outline-variant dark:border-dark-outline-variant">
          <div className="flex items-baseline justify-between mb-gutter-lg">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface">
              Autres {meta.labelPlural.toLowerCase()} à Marrakech
            </h2>
            <Link
              to={`/${meta.routeSlug}`}
              className="font-label text-label-lg text-terracotta dark:text-dark-secondary hover:underline"
            >
              Voir tout ({meta.labelPlural.toLowerCase()})
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
            {related.map((item) =>
              item.category === 'CAR' || item.category === 'MOTO' ? (
                <VehicleCard key={item.id} listing={item} />
              ) : (
                <PropertyCard key={item.id} listing={item} />
              ),
            )}
          </div>
        </section>
      )}
    </div>
  );
}
