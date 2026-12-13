import { z } from 'zod';

export const CategoryEnum = z.enum(['CAR', 'MOTO', 'APARTMENT', 'VILLA']);
export type Category = z.infer<typeof CategoryEnum>;

export const MARRAKECH_NEIGHBORHOODS = [
  'Guéliz',
  'Hivernage',
  'Palmeraie',
  'Médina',
  'Amelkis',
  "Route de l'Ourika",
  'Agdal',
] as const;

export const MARRAKECH_NEIGHBORHOOD_COORDS: Record<string, { lat: number; lng: number }> = {
  Guéliz: { lat: 31.6347, lng: -8.0103 },
  Hivernage: { lat: 31.6203, lng: -8.0067 },
  Palmeraie: { lat: 31.6708, lng: -7.9675 },
  Médina: { lat: 31.6295, lng: -7.9811 },
  Amelkis: { lat: 31.6054, lng: -7.9328 },
  "Route de l'Ourika": { lat: 31.5632, lng: -7.9622 },
  Agdal: { lat: 31.6022, lng: -7.9869 },
};

export const CATEGORY_SUGGESTED_TAGS: Record<Category, readonly string[]> = {
  CAR: ['Chauffeur VIP', 'Livraison RAK', 'Kilométrage illimité', 'Pack Atlas', 'Modèle 2025'],
  MOTO: ['Road-trip Atlas', 'Agafay', 'Dual Helmets', 'Permis A', 'Sport & Touring'],
  APARTMENT: ['Fibre 500 Mbps', 'Vue Atlas', 'Rooftop', 'Télétravail', 'Centre Guéliz'],
  VILLA: ['Piscine chauffée', 'Chef inclus', 'Golf Amelkis', 'Événement privé', 'Grand jardin'],
};

export const CAR_FEATURES = [
  'Livraison Aéroport (RAK)',
  'Apple CarPlay',
  'Caméra 360°',
  'Assurance Tous Risques',
  'Assistance 24h/24 & 7j/7',
  'Toit Panoramique',
  'Option Kilométrage Illimité',
] as const;

export const MOTO_FEATURES = [
  '2 Casques Inclus',
  'Gants & Antivol',
  'Top Case / Valises',
  'Support Téléphone',
  'Livraison Hôtel / Riad',
  'ABS & Contrôle de Traction',
] as const;

export const APARTMENT_FEATURES = [
  'Wi-Fi Fibre Optique',
  'Climatisation',
  'Parking Privé',
  'Ascenseur',
  'Terrasse / Balcon',
  'Sécurité 24h/24',
  'Espace Bureau Dédié',
] as const;

export const VILLA_FEATURES = [
  'Ménage Quotidien',
  'Chef Privé Disponible',
  'Hammam / Spa',
  'Jardin & Salon Extérieur',
  'Transfert VIP Aéroport',
  'Gardiennage 24h/24',
  'Option Piscine Chauffée',
] as const;

const FR_ATTR_LABELS: Record<string, string> = {
  Automatic: 'Automatique',
  Manual: 'Manuelle',
  Diesel: 'Diesel',
  Petrol: 'Essence',
  Hybrid: 'Hybride',
  Scooter: 'Scooter',
  Adventure: 'Trail / Aventure',
  Roadster: 'Roadster',
  'Heated Private Pool': 'Piscine Privée Chauffée',
  'Infinity Pool': 'Piscine à Débordement',
  'Private Plunge Pool': 'Bassin Privé Chauffé',
};

export function translateAttrValue(value: string | undefined | null): string {
  if (!value) return '';
  return FR_ATTR_LABELS[value] ?? value;
}

export const CarAttributesSchema = z.object({
  brand: z.string().trim().min(1, 'La marque est requise'),
  modelYear: z.coerce.number().int().min(2015).max(2027),
  transmission: z.enum(['Automatic', 'Manual']),
  fuelType: z.enum(['Diesel', 'Petrol', 'Hybrid']),
  seats: z.coerce.number().int().min(2).max(9),
  luggageBags: z.coerce.number().int().min(1).max(10),
  horsepower: z.coerce.number().int().min(60).max(1200).optional(),
  depositMad: z.coerce.number().nonnegative(),
});

export const MotoAttributesSchema = z.object({
  brand: z.string().trim().min(1, 'La marque est requise'),
  modelYear: z.coerce.number().int().min(2015).max(2027),
  engineCc: z.coerce.number().int().min(50).max(2500),
  motoType: z.enum(['Scooter', 'Adventure', 'Roadster']),
  licenseRequired: z.enum(['A1', 'A']),
  depositMad: z.coerce.number().nonnegative(),
});

export const ApartmentAttributesSchema = z.object({
  bedrooms: z.coerce.number().int().min(1).max(10),
  bathrooms: z.coerce.number().int().min(1).max(10),
  maxGuests: z.coerce.number().int().min(1).max(20),
  areaSqm: z.coerce.number().int().min(20).max(1500),
  floor: z.coerce.number().int().min(0).max(20),
  wifiSpeedMbps: z.coerce.number().int().min(10).max(2000).optional(),
  minStayNights: z.coerce.number().int().min(1).max(30).default(2),
  cleaningFeeMad: z.coerce.number().nonnegative().default(0),
});

export const VillaAttributesSchema = z.object({
  bedrooms: z.coerce.number().int().min(1).max(20),
  bathrooms: z.coerce.number().int().min(1).max(25),
  maxGuests: z.coerce.number().int().min(1).max(40),
  landAreaSqm: z.coerce.number().int().min(150).max(50000),
  poolType: z.enum(['Heated Private Pool', 'Infinity Pool', 'Private Plunge Pool']),
  minStayNights: z.coerce.number().int().min(1).max(30).default(2),
});

const BaseListingFields = {
  title: z.string().trim().min(3, 'Le titre doit contenir au moins 3 caractères').max(120),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(140)
    .regex(/^[a-z0-9-]+$/, 'Le slug ne doit contenir que des minuscules, chiffres et tirets'),
  neighborhood: z.string().trim().min(2, 'Le quartier est requis'),
  pricePerDay: z.coerce.number().int().positive('Le tarif doit être supérieur à 0'),
  description: z.string().trim().min(20, 'La description doit contenir au moins 20 caractères'),
  images: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (val) => val.startsWith('/') || /^https?:\/\/.+/.test(val),
          'Chaque image doit être une URL valide ou un chemin /images/...',
        ),
    )
    .min(1, 'Au moins une image de couverture est requise'),
  videos: z
    .array(
      z
        .string()
        .trim()
        .refine(
          (val) => val.startsWith('/') || /^https?:\/\/.+/.test(val),
          'Chaque vidéo doit être une URL valide ou un chemin /uploads/...',
        ),
    )
    .default([]),
  features: z.array(z.string().trim()).default([]),
  tags: z.array(z.string().trim().min(1).max(32)).max(12).default([]),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  locationLabel: z.string().trim().max(160).optional().nullable(),
  isFeatured: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
};

export const CarListingSchema = z.object({
  ...BaseListingFields,
  category: z.literal('CAR'),
  attributes: CarAttributesSchema,
});

export const MotoListingSchema = z.object({
  ...BaseListingFields,
  category: z.literal('MOTO'),
  attributes: MotoAttributesSchema,
});

export const ApartmentListingSchema = z.object({
  ...BaseListingFields,
  category: z.literal('APARTMENT'),
  attributes: ApartmentAttributesSchema,
});

export const VillaListingSchema = z.object({
  ...BaseListingFields,
  category: z.literal('VILLA'),
  attributes: VillaAttributesSchema,
});

export const ListingPayloadSchema = z.discriminatedUnion('category', [
  CarListingSchema,
  MotoListingSchema,
  ApartmentListingSchema,
  VillaListingSchema,
]);

export type CarAttributes = z.infer<typeof CarAttributesSchema>;
export type MotoAttributes = z.infer<typeof MotoAttributesSchema>;
export type ApartmentAttributes = z.infer<typeof ApartmentAttributesSchema>;
export type VillaAttributes = z.infer<typeof VillaAttributesSchema>;
export type ListingPayload = z.infer<typeof ListingPayloadSchema>;

export interface ListingRecord {
  id: string;
  category: Category;
  title: string;
  slug: string;
  neighborhood: string;
  pricePerDay: number;
  description: string;
  images: string[];
  videos?: string[];
  attributes: CarAttributes | MotoAttributes | ApartmentAttributes | VillaAttributes;
  features: string[];
  tags?: string[];
  latitude?: number | null;
  longitude?: number | null;
  locationLabel?: string | null;
  isFeatured: boolean;
  isAvailable: boolean;
  createdAt: string;
}

export const DiscountTypeEnum = z.enum(['PERCENT', 'FIXED_MAD']);
export type DiscountType = z.infer<typeof DiscountTypeEnum>;

export const PromoCodePayloadSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Le code promo doit contenir au moins 3 caractères')
    .max(32, 'Le code promo ne peut pas dépasser 32 caractères')
    .transform((val) => val.toUpperCase().replace(/\s+/g, '')),
  discountType: DiscountTypeEnum,
  discountValue: z.coerce.number().int().positive('La remise doit être supérieure à 0'),
  minOrderMad: z.coerce.number().int().nonnegative().optional().nullable(),
  maxUses: z.coerce.number().int().positive().optional().nullable(),
  category: CategoryEnum.optional().nullable(),
  expiresAt: z.string().trim().optional().nullable(),
  isActive: z.boolean().default(true),
});

export type PromoCodePayload = z.infer<typeof PromoCodePayloadSchema>;

export interface PromoCodeRecord {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderMad: number | null;
  maxUses: number | null;
  usedCount: number;
  category: Category | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface DailyVisitPoint {
  date: string;
  views: number;
  uniqueVisitors: number;
}

export interface ListingAnalyticsRow {
  listingId: string;
  title: string;
  slug: string;
  category: Category;
  neighborhood: string;
  coverImage: string;
  pricePerDay: number;
  isAvailable: boolean;
  totalViews: number;
  todayViews: number;
  inquiriesCount: number;
}

export interface AnalyticsSummaryResponse {
  days: number;
  todayViews: number;
  todayUniqueVisitors: number;
  totalViews: number;
  totalUniqueVisitors: number;
  dailySeries: DailyVisitPoint[];
  byListing: ListingAnalyticsRow[];
}

export const InquiryCreateSchema = z.object({
  listingId: z.string().uuid().optional().nullable(),
  listingTitle: z.string().trim().optional().nullable(),
  category: CategoryEnum.optional().nullable(),
  fullName: z.string().trim().min(2, 'Le nom complet est requis').max(100),
  email: z.string().trim().email('Une adresse e-mail valide est requise'),
  phone: z.string().trim().min(6, 'Le numéro WhatsApp / téléphone est requis').max(30),
  startDate: z.string().trim().optional().nullable(),
  endDate: z.string().trim().optional().nullable(),
  pickupLocation: z.string().trim().optional().nullable(),
  message: z.string().trim().max(1500).optional().nullable(),
});

export type InquiryCreatePayload = z.infer<typeof InquiryCreateSchema>;

export interface InquiryRecord extends InquiryCreatePayload {
  id: string;
  status: string;
  createdAt: string;
}

export interface CategoryMeta {
  category: Category;
  routeSlug: 'cars' | 'motos' | 'apartments' | 'villas';
  labelPlural: string;
  labelSingular: string;
  unitLabel: 'jour' | 'nuit';
  heroEyebrow: string;
  heroTitle: string;
  heroAccent: string;
  heroSubtitle: string;
  seoTitle: string;
  seoDescription: string;
  heroImage: string;
  startingPriceMad: number;
  featureChecklist: readonly string[];
}

export const CATEGORY_META: Record<Category, CategoryMeta> = {
  CAR: {
    category: 'CAR',
    routeSlug: 'cars',
    labelPlural: 'Voitures',
    labelSingular: 'Voiture',
    unitLabel: 'jour',
    heroEyebrow: 'Livraison Aéroport RAK · Avec Chauffeur ou Sans',
    heroTitle: 'SUV de Luxe &',
    heroAccent: 'Grand Tourisme',
    heroSubtitle:
      'Porsche, Range Rover et Mercedes-Benz récentes livrées directement à l’aéroport Marrakech-Menara (RAK) ou à votre riad.',
    seoTitle: 'Location Voiture de Luxe Marrakech | SUV & GT — NOMAD Motion',
    seoDescription:
      'Louez des SUV de prestige et Grand Tourisme à Marrakech avec livraison aéroport Menara (RAK), assurance tous risques et conciergerie 24h/24.',
    heroImage: '/images/car-porsche-macan.jpg',
    startingPriceMad: 1600,
    featureChecklist: CAR_FEATURES,
  },
  MOTO: {
    category: 'MOTO',
    routeSlug: 'motos',
    labelPlural: 'Motos',
    labelSingular: 'Moto',
    unitLabel: 'jour',
    heroEyebrow: 'Guéliz · Haut Atlas · Pistes d’Agafay',
    heroTitle: 'Scramblers &',
    heroAccent: 'Road-Trips Atlas',
    heroSubtitle:
      'Flotte sélectionnée Ducati, BMW GS et Vespa GTS équipée de deux casques, gants, support téléphone et livraison au riad.',
    seoTitle: 'Location Moto & Scooter Marrakech | Ducati & BMW GS — NOMAD Motion',
    seoDescription:
      'Louez motos, scramblers et trails d’aventure à Marrakech avec casques, équipements touring et livraison au riad inclus.',
    heroImage: '/images/moto-ducati-scrambler.jpg',
    startingPriceMad: 850,
    featureChecklist: MOTO_FEATURES,
  },
  APARTMENT: {
    category: 'APARTMENT',
    routeSlug: 'apartments',
    labelPlural: 'Appartements',
    labelSingular: 'Appartement',
    unitLabel: 'nuit',
    heroEyebrow: 'Guéliz · Hivernage · Résidences Design',
    heroTitle: 'Appartements',
    heroAccent: 'd’Architecte & Penthouses',
    heroSubtitle:
      'Penthouses lumineux et résidences contemporaines avec Wi-Fi fibre optique, ascenseur, parking privé et terrasses face à l’Atlas.',
    seoTitle: 'Appartements de Luxe & Penthouses à Marrakech — NOMAD Motion',
    seoDescription:
      'Réservez des appartements design et penthouses à Guéliz et Hivernage, Marrakech, avec fibre optique et sécurité 24h/24.',
    heroImage: '/images/apt-hivernage-penthouse.jpg',
    startingPriceMad: 2200,
    featureChecklist: APARTMENT_FEATURES,
  },
  VILLA: {
    category: 'VILLA',
    routeSlug: 'villas',
    labelPlural: 'Villas',
    labelSingular: 'Villa',
    unitLabel: 'nuit',
    heroEyebrow: "Palmeraie · Amelkis · Route de l'Ourika",
    heroTitle: 'Villas Privées &',
    heroAccent: 'Riads d’Exception',
    heroSubtitle:
      'Domaines confidentiels avec piscines chauffées à débordement, chef privé, gouvernante quotidienne et hammam privatif.',
    seoTitle: 'Location Villas de Luxe & Riads Privés à Marrakech — NOMAD Motion',
    seoDescription:
      'Louez une villa privée avec piscine chauffée, chef à domicile et conciergerie VIP à la Palmeraie, Amelkis et en Médina de Marrakech.',
    heroImage: '/images/villa-palmeraie.jpg',
    startingPriceMad: 5800,
    featureChecklist: VILLA_FEATURES,
  },
};

export const ROUTE_TO_CATEGORY: Record<string, Category> = {
  cars: 'CAR',
  motos: 'MOTO',
  apartments: 'APARTMENT',
  villas: 'VILLA',
};

export const CATEGORY_TO_ROUTE: Record<Category, 'cars' | 'motos' | 'apartments' | 'villas'> = {
  CAR: 'cars',
  MOTO: 'motos',
  APARTMENT: 'apartments',
  VILLA: 'villas',
};
