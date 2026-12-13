import test from 'node:test';
import assert from 'node:assert/strict';
import { ListingPayloadSchema, InquiryCreateSchema } from './listingSchemas.js';

test('validates CAR listing payload', () => {
  const result = ListingPayloadSchema.safeParse({
    category: 'CAR',
    title: 'Porsche Macan S',
    slug: 'porsche-macan-s',
    neighborhood: 'Guéliz',
    pricePerDay: 2400,
    description: 'Luxury SUV in Marrakech with panoramic sunroof and RAK delivery.',
    images: ['https://example.com/macan.jpg'],
    attributes: {
      brand: 'Porsche',
      modelYear: 2025,
      transmission: 'Automatic',
      fuelType: 'Petrol',
      seats: 5,
      luggageBags: 4,
      depositMad: 18000,
    },
    features: ['Airport Delivery (RAK)', 'Apple CarPlay'],
  });
  assert.equal(result.success, true);
});

test('rejects CAR payload with invalid transmission', () => {
  const result = ListingPayloadSchema.safeParse({
    category: 'CAR',
    title: 'Porsche Macan S',
    slug: 'porsche-macan-s',
    neighborhood: 'Guéliz',
    pricePerDay: 2400,
    description: 'Luxury SUV in Marrakech with panoramic sunroof and RAK delivery.',
    images: ['https://example.com/macan.jpg'],
    attributes: {
      brand: 'Porsche',
      modelYear: 2025,
      transmission: 'CVT',
      fuelType: 'Petrol',
      seats: 5,
      luggageBags: 4,
      depositMad: 18000,
    },
    features: [],
  });
  assert.equal(result.success, false);
});

test('validates MOTO listing payload', () => {
  const result = ListingPayloadSchema.safeParse({
    category: 'MOTO',
    title: 'Ducati Scrambler',
    slug: 'ducati-scrambler',
    neighborhood: 'Hivernage',
    pricePerDay: 950,
    description: '803cc scrambler with two helmets and phone mount for Marrakech.',
    images: ['https://example.com/ducati.jpg'],
    attributes: {
      brand: 'Ducati',
      modelYear: 2024,
      engineCc: 803,
      motoType: 'Roadster',
      licenseRequired: 'A',
      depositMad: 8000,
    },
    features: ['2 Helmets Included'],
  });
  assert.equal(result.success, true);
});

test('validates VILLA listing payload and defaults minStayNights', () => {
  const result = ListingPayloadSchema.safeParse({
    category: 'VILLA',
    title: 'Villa Palmeraie',
    slug: 'villa-palmeraie',
    neighborhood: 'Palmeraie',
    pricePerDay: 8500,
    description: 'Architectural four-suite estate with heated private pool in Palmeraie.',
    images: ['https://example.com/villa.jpg'],
    attributes: {
      bedrooms: 4,
      bathrooms: 5,
      maxGuests: 8,
      landAreaSqm: 10000,
      poolType: 'Heated Private Pool',
    },
    features: ['Daily Housekeeping', 'Private Chef Available'],
  });
  assert.equal(result.success, true);
  if (result.success && result.data.category === 'VILLA') {
    assert.equal(result.data.attributes.minStayNights, 2);
  }
});

test('validates APARTMENT listing payload', () => {
  const result = ListingPayloadSchema.safeParse({
    category: 'APARTMENT',
    title: 'Penthouse Hivernage',
    slug: 'penthouse-hivernage',
    neighborhood: 'Hivernage',
    pricePerDay: 3200,
    description: 'Top-floor penthouse in Hivernage with 500 Mbps fiber Wi-Fi and elevator.',
    images: ['https://example.com/penthouse.jpg'],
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
    features: ['Fiber Wi-Fi', 'Elevator'],
  });
  assert.equal(result.success, true);
});

test('validates InquiryCreateSchema', () => {
  const result = InquiryCreateSchema.safeParse({
    fullName: 'Amine Benali',
    email: 'amine@example.com',
    phone: '+212600000000',
    category: 'CAR',
    pickupLocation: 'Marrakech Menara Airport (RAK)',
  });
  assert.equal(result.success, true);
});
