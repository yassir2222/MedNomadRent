import { Router, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import {
  CATEGORY_TO_ROUTE,
  Category,
  CategoryEnum,
  ListingPayloadSchema,
  ROUTE_TO_CATEGORY,
} from '@nomad/shared';
import { prisma } from '../lib/prisma.js';

export const listingsRouter = Router();

function matchesAttributeFilters(
  category: Category,
  rawAttributes: unknown,
  query: Request['query'],
): boolean {
  const attrs = (rawAttributes ?? {}) as Record<string, unknown>;

  if (category === 'CAR') {
    if (query.transmission && query.transmission !== 'all' && attrs.transmission !== query.transmission) {
      return false;
    }
    if (query.fuelType && query.fuelType !== 'all' && attrs.fuelType !== query.fuelType) {
      return false;
    }
    if (query.minSeats) {
      const minSeats = Number(query.minSeats);
      if (Number.isFinite(minSeats) && Number(attrs.seats ?? 0) < minSeats) return false;
    }
  }

  if (category === 'MOTO') {
    if (query.motoType && query.motoType !== 'all' && attrs.motoType !== query.motoType) {
      return false;
    }
    if (query.licenseRequired && query.licenseRequired !== 'all' && attrs.licenseRequired !== query.licenseRequired) {
      return false;
    }
    if (query.minCc) {
      const minCc = Number(query.minCc);
      if (Number.isFinite(minCc) && Number(attrs.engineCc ?? 0) < minCc) return false;
    }
    if (query.maxCc) {
      const maxCc = Number(query.maxCc);
      if (Number.isFinite(maxCc) && Number(attrs.engineCc ?? 0) > maxCc) return false;
    }
  }

  if (category === 'APARTMENT' || category === 'VILLA') {
    if (query.minBedrooms) {
      const minBedrooms = Number(query.minBedrooms);
      if (Number.isFinite(minBedrooms) && Number(attrs.bedrooms ?? 0) < minBedrooms) return false;
    }
    if (query.minGuests) {
      const minGuests = Number(query.minGuests);
      if (Number.isFinite(minGuests) && Number(attrs.maxGuests ?? 0) < minGuests) return false;
    }
    if (category === 'VILLA' && query.heatedPool === 'true') {
      const poolType = String(attrs.poolType ?? '').toLowerCase();
      if (!poolType.includes('heated')) return false;
    }
  }

  return true;
}

// GET /api/listings
listingsRouter.get('/', async (req: Request, res: Response) => {
  try {
    const where: Prisma.ListingWhereInput = {};

    const rawCategory = req.query.category as string | undefined;
    if (rawCategory && rawCategory.toLowerCase() !== 'all') {
      const mapped = ROUTE_TO_CATEGORY[rawCategory.toLowerCase()] ?? rawCategory.toUpperCase();
      const parsedCat = CategoryEnum.safeParse(mapped);
      if (!parsedCat.success) {
        return res.status(400).json({ error: 'Invalid category filter' });
      }
      where.category = parsedCat.data;
    }

    const neighborhood = req.query.neighborhood as string | undefined;
    if (neighborhood && neighborhood !== 'all') {
      where.neighborhood = { contains: neighborhood, mode: 'insensitive' };
    }

    if (req.query.featured === 'true') {
      where.isFeatured = true;
    }

    if (req.query.includeUnavailable !== 'true') {
      where.isAvailable = true;
    }

    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
      where.pricePerDay = {
        ...(Number.isFinite(minPrice) ? { gte: minPrice } : {}),
        ...(Number.isFinite(maxPrice) ? { lte: maxPrice } : {}),
      };
    }

    const tagFilter = (req.query.tag as string | undefined)?.trim();
    if (tagFilter) {
      where.tags = { has: tagFilter };
    }

    const q = (req.query.q as string | undefined)?.trim();
    if (q) {
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { neighborhood: { contains: q, mode: 'insensitive' } },
        { tags: { has: q } },
      ];
    }

    const items = await prisma.listing.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
    });

    const filtered = items.filter((item) =>
      matchesAttributeFilters(item.category as Category, item.attributes, req.query),
    );

    res.json({ listings: filtered, total: filtered.length });
  } catch (error) {
    console.error('Error fetching listings:', error);
    res.status(500).json({ error: 'Failed to fetch listings' });
  }
});

// GET /api/listings/:slug
listingsRouter.get('/:slug', async (req: Request, res: Response) => {
  try {
    const slug = String(req.params.slug);
    const listing = await prisma.listing.findUnique({ where: { slug } });
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    if (req.query.category) {
      const requested = ROUTE_TO_CATEGORY[String(req.query.category).toLowerCase()] ?? String(req.query.category).toUpperCase();
      if (listing.category !== requested) {
        return res.status(404).json({ error: 'Listing not found in this category' });
      }
    }

    const related = await prisma.listing.findMany({
      where: {
        category: listing.category,
        isAvailable: true,
        id: { not: listing.id },
      },
      take: 3,
      orderBy: { isFeatured: 'desc' },
    });

    const visitorId = (req.headers['x-visitor-id'] as string | undefined) || (req.query.vid as string | undefined) || null;
    const routeSlug = CATEGORY_TO_ROUTE[listing.category as Category] ?? 'catalog';
    prisma.pageView
      .create({
        data: {
          path: `/${routeSlug}/${listing.slug}`,
          listingId: listing.id,
          visitorId,
        },
      })
      .catch((err) => console.error('Failed recording listing view:', err));

    res.json({ listing, related });
  } catch (error) {
    console.error('Error fetching listing detail:', error);
    res.status(500).json({ error: 'Failed to fetch listing detail' });
  }
});

// POST /api/listings
listingsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = ListingPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten(),
      });
    }

    const data = parsed.data;
    const existing = await prisma.listing.findUnique({ where: { slug: data.slug } });
    if (existing) {
      return res.status(409).json({ error: `Slug "${data.slug}" is already in use` });
    }

    const supportsMap = data.category === 'APARTMENT' || data.category === 'VILLA';
    const created = await prisma.listing.create({
      data: {
        category: data.category,
        title: data.title,
        slug: data.slug,
        neighborhood: data.neighborhood,
        pricePerDay: data.pricePerDay,
        description: data.description,
        images: data.images,
        videos: data.videos,
        attributes: data.attributes as Prisma.InputJsonValue,
        features: data.features,
        tags: data.tags,
        latitude: supportsMap ? (data.latitude ?? null) : null,
        longitude: supportsMap ? (data.longitude ?? null) : null,
        locationLabel: supportsMap ? (data.locationLabel?.trim() || null) : null,
        isFeatured: data.isFeatured,
        isAvailable: data.isAvailable,
      },
    });

    res.status(201).json({ listing: created });
  } catch (error) {
    console.error('Error creating listing:', error);
    res.status(500).json({ error: 'Failed to create listing' });
  }
});

// PUT /api/listings/:id
listingsRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = ListingPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten(),
      });
    }

    const data = parsed.data;
    const conflict = await prisma.listing.findFirst({
      where: { slug: data.slug, id: { not: id } },
    });
    if (conflict) {
      return res.status(409).json({ error: `Slug "${data.slug}" is already in use` });
    }

    const supportsMap = data.category === 'APARTMENT' || data.category === 'VILLA';
    const updated = await prisma.listing.update({
      where: { id },
      data: {
        category: data.category,
        title: data.title,
        slug: data.slug,
        neighborhood: data.neighborhood,
        pricePerDay: data.pricePerDay,
        description: data.description,
        images: data.images,
        videos: data.videos,
        attributes: data.attributes as Prisma.InputJsonValue,
        features: data.features,
        tags: data.tags,
        latitude: supportsMap ? (data.latitude ?? null) : null,
        longitude: supportsMap ? (data.longitude ?? null) : null,
        locationLabel: supportsMap ? (data.locationLabel?.trim() || null) : null,
        isFeatured: data.isFeatured,
        isAvailable: data.isAvailable,
      },
    });

    res.json({ listing: updated });
  } catch (error) {
    console.error('Error updating listing:', error);
    res.status(500).json({ error: 'Failed to update listing' });
  }
});

// PATCH /api/listings/:id/availability
listingsRouter.patch('/:id/availability', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const isAvailable = Boolean(req.body.isAvailable);
    const updated = await prisma.listing.update({
      where: { id },
      data: { isAvailable },
    });
    res.json({ listing: updated });
  } catch (error) {
    console.error('Error toggling listing availability:', error);
    res.status(500).json({ error: 'Failed to update availability' });
  }
});

// DELETE /api/listings/:id
listingsRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.listing.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting listing:', error);
    res.status(500).json({ error: 'Failed to delete listing' });
  }
});
