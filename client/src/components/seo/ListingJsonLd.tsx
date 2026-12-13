import { useEffect } from 'react';
import { CATEGORY_TO_ROUTE, ListingRecord } from '@nomad/shared';

interface ListingJsonLdProps {
  listing: ListingRecord;
  seoTitle: string;
  seoDescription: string;
}

export function ListingJsonLd({ listing, seoTitle, seoDescription }: ListingJsonLdProps) {
  useEffect(() => {
    document.title = seoTitle;

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', seoDescription);

    const routeSlug = CATEGORY_TO_ROUTE[listing.category];
    const url = `${window.location.origin}/${routeSlug}/${listing.slug}`;

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', url);

    const attrs = listing.attributes as Record<string, unknown>;
    const isVehicle = listing.category === 'CAR' || listing.category === 'MOTO';

    const schemaObject = isVehicle
      ? {
          '@context': 'https://schema.org',
          '@type': ['Product', 'Vehicle'],
          name: listing.title,
          description: listing.description,
          image: listing.images,
          brand: {
            '@type': 'Brand',
            name: String(attrs.brand || 'NOMAD Motion'),
          },
          modelDate: attrs.modelYear ? String(attrs.modelYear) : undefined,
          vehicleTransmission: attrs.transmission ? String(attrs.transmission) : undefined,
          fuelType: attrs.fuelType ? String(attrs.fuelType) : undefined,
          seatingCapacity: attrs.seats ? Number(attrs.seats) : undefined,
          vehicleEngine: attrs.engineCc
            ? {
                '@type': 'EngineSpecification',
                engineDisplacement: {
                  '@type': 'QuantitativeValue',
                  value: Number(attrs.engineCc),
                  unitCode: 'CMQ',
                },
              }
            : undefined,
          offers: {
            '@type': 'Offer',
            price: listing.pricePerDay,
            priceCurrency: 'MAD',
            availability: listing.isAvailable
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
            url,
            areaServed: {
              '@type': 'City',
              name: 'Marrakech',
            },
          },
        }
      : {
          '@context': 'https://schema.org',
          '@type': ['LodgingBusiness', 'Accommodation'],
          name: listing.title,
          description: listing.description,
          image: listing.images,
          url,
          address: {
            '@type': 'PostalAddress',
            addressLocality: listing.neighborhood,
            addressRegion: 'Marrakech-Safi',
            addressCountry: 'MA',
          },
          numberOfRooms: attrs.bedrooms ? Number(attrs.bedrooms) : undefined,
          occupancy: attrs.maxGuests
            ? {
                '@type': 'QuantitativeValue',
                maxValue: Number(attrs.maxGuests),
              }
            : undefined,
          amenityFeature: listing.features.map((feat) => ({
            '@type': 'LocationFeatureSpecification',
            name: feat,
            value: true,
          })),
          priceRange: `${listing.pricePerDay} MAD / nuit`,
        };

    const scriptId = 'nomad-listing-jsonld';
    let scriptEl = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = scriptId;
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(schemaObject);

    return () => {
      scriptEl?.remove();
    };
  }, [listing, seoTitle, seoDescription]);

  return null;
}

export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    document.title = title;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);
  }, [title, description]);
}
