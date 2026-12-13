import dotenv from 'dotenv';
dotenv.config();
dotenv.config({ path: '../.env' });
import { PrismaClient, Category, Prisma } from '@prisma/client';
import { ListingPayloadSchema } from '@nomad/shared';

const prisma = new PrismaClient();

const SEED_LISTINGS = [
  // VOITURES (3)
  {
    category: 'CAR' as Category,
    title: 'Porsche Macan S',
    slug: 'porsche-macan-s-gueliz',
    neighborhood: 'Guéliz',
    pricePerDay: 2400,
    description:
      'Habillé en Blanc Carrara métallisé avec toit panoramique en verre et suspension pneumatique adaptative, ce Porsche Macan S 2025 passe avec aisance des avenues de Guéliz aux cols du Haut Atlas. Livré directement à l’aéroport Marrakech-Menara (RAK) ou devant votre riad.',
    images: [
      '/images/car-porsche-macan.jpg',
      '/images/hero-marrakech.jpg',
      '/images/concierge-rak.jpg',
    ],
    attributes: {
      brand: 'Porsche',
      modelYear: 2025,
      transmission: 'Automatic',
      fuelType: 'Petrol',
      seats: 5,
      luggageBags: 4,
      horsepower: 380,
      depositMad: 18000,
    },
    features: [
      'Livraison Aéroport (RAK)',
      'Apple CarPlay',
      'Caméra 360°',
      'Assurance Tous Risques',
      'Assistance 24h/24 & 7j/7',
      'Toit Panoramique',
    ],
    isFeatured: true,
    isAvailable: true,
  },
  {
    category: 'CAR' as Category,
    title: 'Defender 110 X',
    slug: 'range-rover-defender-110-x-medina',
    neighborhood: 'Médina',
    pricePerDay: 3400,
    description:
      'Conçu pour les traversées Marrakech-Agafay et les escapades vers Ouarzazate sans compromis sur le raffinement intérieur. Doté de 7 vraies places, suspension pneumatique électronique et système audio Meridian.',
    images: [
      '/images/car-defender-110.jpg',
      '/images/hero-marrakech.jpg',
    ],
    attributes: {
      brand: 'Land Rover',
      modelYear: 2025,
      transmission: 'Automatic',
      fuelType: 'Diesel',
      seats: 7,
      luggageBags: 5,
      horsepower: 300,
      depositMad: 25000,
    },
    features: [
      'Livraison Aéroport (RAK)',
      'Apple CarPlay',
      'Caméra 360°',
      'Assurance Tous Risques',
      'Assistance 24h/24 & 7j/7',
    ],
    isFeatured: true,
    isAvailable: true,
  },
  {
    category: 'CAR' as Category,
    title: 'Mercedes-AMG G63',
    slug: 'mercedes-amg-g63-hivernage',
    neighborhood: 'Hivernage',
    pricePerDay: 6900,
    description:
      'L’icône G63 noir obsidienne mat préparée pour vos arrivées VIP à l’Hivernage et vos transferts privés vers la Palmeraie. Disponible avec chauffeur bilingue sur demande ou en conduite libre avec couverture tous risques.',
    images: [
      '/images/car-g63.jpg',
      '/images/concierge-rak.jpg',
    ],
    attributes: {
      brand: 'Mercedes-AMG',
      modelYear: 2024,
      transmission: 'Automatic',
      fuelType: 'Petrol',
      seats: 5,
      luggageBags: 4,
      horsepower: 585,
      depositMad: 40000,
    },
    features: [
      'Livraison Aéroport (RAK)',
      'Apple CarPlay',
      'Caméra 360°',
      'Assurance Tous Risques',
      'Assistance 24h/24 & 7j/7',
      'Option Kilométrage Illimité',
    ],
    isFeatured: false,
    isAvailable: true,
  },

  // MOTOS (3)
  {
    category: 'MOTO' as Category,
    title: 'Ducati Scrambler',
    slug: 'ducati-scrambler-icon-hivernage',
    neighborhood: 'Hivernage',
    pricePerDay: 950,
    description:
      'Bicylindre en L de 803 cm³ agile et expressif, pensé pour les avenues arborées de Marrakech et les balades de fin d’après-midi vers la vallée de l’Ourika. Fourni avec deux casques homologués ECE, gants d’été et support Quad Lock.',
    images: [
      '/images/moto-ducati-scrambler.jpg',
      '/images/hero-marrakech.jpg',
    ],
    attributes: {
      brand: 'Ducati',
      modelYear: 2024,
      engineCc: 803,
      motoType: 'Roadster',
      licenseRequired: 'A',
      depositMad: 8000,
    },
    features: [
      '2 Casques Inclus',
      'Gants & Antivol',
      'Support Téléphone',
      'Livraison Hôtel / Riad',
      'ABS & Contrôle de Traction',
    ],
    isFeatured: true,
    isAvailable: true,
  },
  {
    category: 'MOTO' as Category,
    title: 'BMW R 1250 GS Adventure',
    slug: 'bmw-r1250-gs-adventure-gueliz',
    neighborhood: 'Guéliz',
    pricePerDay: 1450,
    description:
      'La référence absolue pour franchir le col du Tizi n’Tichka et explorer le Haut Atlas. Équipée de valises aluminium, suspension dynamique ESA, régulateur de vitesse et traces GPX sur mesure vers Imlil et Aït Benhaddou.',
    images: [
      '/images/moto-bmw-gs.jpg',
      '/images/moto-ducati-scrambler.jpg',
    ],
    attributes: {
      brand: 'BMW Motorrad',
      modelYear: 2024,
      engineCc: 1254,
      motoType: 'Adventure',
      licenseRequired: 'A',
      depositMad: 12000,
    },
    features: [
      '2 Casques Inclus',
      'Gants & Antivol',
      'Top Case / Valises',
      'Support Téléphone',
      'Livraison Hôtel / Riad',
      'ABS & Contrôle de Traction',
    ],
    isFeatured: false,
    isAvailable: true,
  },
  {
    category: 'MOTO' as Category,
    title: 'Vespa GTS 300 SuperTech',
    slug: 'vespa-gts-300-supertech-medina',
    neighborhood: 'Médina',
    pricePerDay: 550,
    description:
      'Mobilité urbaine élégante entre les galeries de Guéliz, le Jardin Majorelle et les remparts de la Médina. Transmission automatique intuitive avec écran TFT connecté, coffre sous selle et deux casques jet.',
    images: ['/images/moto-vespa-gts.jpg'],
    attributes: {
      brand: 'Vespa',
      modelYear: 2025,
      engineCc: 278,
      motoType: 'Scooter',
      licenseRequired: 'A1',
      depositMad: 4000,
    },
    features: ['2 Casques Inclus', 'Gants & Antivol', 'Support Téléphone', 'Livraison Hôtel / Riad'],
    isFeatured: false,
    isAvailable: true,
  },

  // APPARTEMENTS (3)
  {
    category: 'APARTMENT' as Category,
    title: 'Penthouse Hivernage',
    slug: 'penthouse-hivernage-atlas-terrace',
    neighborhood: 'Hivernage',
    pricePerDay: 3200,
    description:
      'Penthouse d’architecte au dernier étage dominant les jardins de l’Hivernage et les sommets enneigés de l’Atlas. Finitions en tadelakt chaleureux, fibre optique symétrique 500 Mbps, vitrage acoustique et vaste terrasse panoramique.',
    images: [
      '/images/apt-hivernage-penthouse.jpg',
      '/images/apt-gueliz-loft.jpg',
    ],
    attributes: {
      bedrooms: 2,
      bathrooms: 2,
      maxGuests: 4,
      areaSqm: 165,
      floor: 5,
      wifiSpeedMbps: 500,
      minStayNights: 2,
      cleaningFeeMad: 450,
    },
    features: [
      'Wi-Fi Fibre Optique',
      'Climatisation',
      'Parking Privé',
      'Ascenseur',
      'Terrasse / Balcon',
      'Sécurité 24h/24',
      'Espace Bureau Dédié',
    ],
    isFeatured: true,
    isAvailable: true,
  },
  {
    category: 'APARTMENT' as Category,
    title: 'Atelier Loft Guéliz',
    slug: 'atelier-loft-gueliz-carre-eden',
    neighborhood: 'Guéliz',
    pricePerDay: 2200,
    description:
      'À deux pas de Carré Eden et des meilleurs cafés de Marrakech, ce loft minimaliste de deux chambres marie pierre de travertin, laiton brossé et confort de télétravail avec parking souterrain sécurisé.',
    images: ['/images/apt-gueliz-loft.jpg'],
    attributes: {
      bedrooms: 2,
      bathrooms: 2,
      maxGuests: 4,
      areaSqm: 120,
      floor: 3,
      wifiSpeedMbps: 300,
      minStayNights: 2,
      cleaningFeeMad: 350,
    },
    features: [
      'Wi-Fi Fibre Optique',
      'Climatisation',
      'Parking Privé',
      'Ascenseur',
      'Sécurité 24h/24',
      'Espace Bureau Dédié',
    ],
    isFeatured: false,
    isAvailable: true,
  },
  {
    category: 'APARTMENT' as Category,
    title: 'Duplex Résidence Majorelle',
    slug: 'residence-majorelle-duplex-gueliz',
    neighborhood: 'Guéliz',
    pricePerDay: 2750,
    description:
      'Duplex baigné de lumière en double hauteur à quelques minutes du Jardin Majorelle. Pensé pour les séjours prolongés à Marrakech avec cuisine Miele équipée, terrasse arborée et garage souterrain privatif.',
    images: [
      '/images/apt-gueliz-loft.jpg',
      '/images/apt-hivernage-penthouse.jpg',
    ],
    attributes: {
      bedrooms: 3,
      bathrooms: 2,
      maxGuests: 6,
      areaSqm: 185,
      floor: 2,
      wifiSpeedMbps: 500,
      minStayNights: 3,
      cleaningFeeMad: 500,
    },
    features: [
      'Wi-Fi Fibre Optique',
      'Climatisation',
      'Parking Privé',
      'Ascenseur',
      'Terrasse / Balcon',
      'Sécurité 24h/24',
    ],
    isFeatured: false,
    isAvailable: true,
  },

  // VILLAS (3)
  {
    category: 'VILLA' as Category,
    title: 'Villa Palmeraie',
    slug: 'villa-palmeraie-heated-pool-estate',
    neighborhood: 'Palmeraie',
    pricePerDay: 8500,
    description:
      'Nichée au cœur d’un hectare de palmiers centenaires et d’oliviers à la Palmeraie, cette propriété contemporaine de quatre suites s’articule autour d’un miroir d’eau chauffé de 20 mètres, d’un salon brasero, d’un hammam privé et d’une équipe dédiée chef & majordome.',
    images: [
      '/images/villa-palmeraie.jpg',
      '/images/riad-pool.jpg',
      '/images/hero-marrakech.jpg',
    ],
    attributes: {
      bedrooms: 4,
      bathrooms: 5,
      maxGuests: 8,
      landAreaSqm: 10000,
      poolType: 'Heated Private Pool',
      minStayNights: 3,
    },
    features: [
      'Ménage Quotidien',
      'Chef Privé Disponible',
      'Hammam / Spa',
      'Jardin & Salon Extérieur',
      'Transfert VIP Aéroport',
      'Gardiennage 24h/24',
      'Option Piscine Chauffée',
    ],
    isFeatured: true,
    isAvailable: true,
  },
  {
    category: 'VILLA' as Category,
    title: 'Riad Dar Al-Rimal',
    slug: 'riad-dar-al-rimal-medina',
    neighborhood: 'Médina',
    pricePerDay: 5800,
    description:
      'Un sanctuaire intime de trois suites dissimulé dans un derb paisible de la Médina, avec plafonds en cèdre sculpté, bassin chauffé en pierre calcaire dans le patio et solarium panoramique face à la Koutoubia.',
    images: [
      '/images/riad-pool.jpg',
      '/images/villa-palmeraie.jpg',
    ],
    attributes: {
      bedrooms: 3,
      bathrooms: 3,
      maxGuests: 6,
      landAreaSqm: 420,
      poolType: 'Private Plunge Pool',
      minStayNights: 2,
    },
    features: [
      'Ménage Quotidien',
      'Chef Privé Disponible',
      'Hammam / Spa',
      'Transfert VIP Aéroport',
      'Jardin & Salon Extérieur',
    ],
    isFeatured: true,
    isAvailable: true,
  },
  {
    category: 'VILLA' as Category,
    title: 'Villa Amelkis Horizon',
    slug: 'villa-amelkis-horizon-golf-estate',
    neighborhood: 'Amelkis',
    pricePerDay: 11200,
    description:
      'En première ligne du golf d’Amelkis avec vue dégagée sur le Haut Atlas. Six suites minimalistes, piscine chauffée à débordement, pergola de réception et intendant de villa à plein temps.',
    images: [
      '/images/hero-marrakech.jpg',
      '/images/villa-palmeraie.jpg',
    ],
    attributes: {
      bedrooms: 6,
      bathrooms: 6,
      maxGuests: 12,
      landAreaSqm: 2600,
      poolType: 'Infinity Pool',
      minStayNights: 3,
    },
    features: [
      'Ménage Quotidien',
      'Chef Privé Disponible',
      'Hammam / Spa',
      'Jardin & Salon Extérieur',
      'Transfert VIP Aéroport',
      'Gardiennage 24h/24',
      'Option Piscine Chauffée',
    ],
    isFeatured: false,
    isAvailable: true,
  },
];

async function seed() {
  console.log('Initialisation des données NOMAD Motion Marrakech (FR)...');

  for (const raw of SEED_LISTINGS) {
    const validated = ListingPayloadSchema.parse(raw);
    await prisma.listing.upsert({
      where: { slug: validated.slug },
      update: {
        category: validated.category,
        title: validated.title,
        neighborhood: validated.neighborhood,
        pricePerDay: validated.pricePerDay,
        description: validated.description,
        images: validated.images,
        attributes: validated.attributes as Prisma.InputJsonValue,
        features: validated.features,
        isFeatured: validated.isFeatured,
        isAvailable: validated.isAvailable,
      },
      create: {
        category: validated.category,
        title: validated.title,
        slug: validated.slug,
        neighborhood: validated.neighborhood,
        pricePerDay: validated.pricePerDay,
        description: validated.description,
        images: validated.images,
        attributes: validated.attributes as Prisma.InputJsonValue,
        features: validated.features,
        isFeatured: validated.isFeatured,
        isAvailable: validated.isAvailable,
      },
    });
  }

  console.log(`${SEED_LISTINGS.length} annonces Marrakech enregistrées (CAR, MOTO, APARTMENT, VILLA).`);
}

seed()
  .catch((err) => {
    console.error('Échec du seed :', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
