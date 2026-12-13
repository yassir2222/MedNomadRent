import { Router, Request, Response } from 'express';
import { Category, DailyVisitPoint } from '@nomad/shared';
import { prisma } from '../lib/prisma.js';

export const analyticsRouter = Router();

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

analyticsRouter.post('/track', async (req: Request, res: Response) => {
  try {
    const path = String(req.body.path || '/').slice(0, 300);
    const listingId = req.body.listingId ? String(req.body.listingId) : null;
    const visitorId = req.body.visitorId ? String(req.body.visitorId).slice(0, 120) : null;

    if (path.startsWith('/admin')) {
      return res.status(204).send();
    }

    await prisma.pageView.create({
      data: {
        path,
        listingId,
        visitorId,
      },
    });

    res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Error tracking page view:', error);
    res.status(500).json({ error: 'Failed to track visit' });
  }
});

analyticsRouter.get('/summary', async (req: Request, res: Response) => {
  try {
    const requestedDays = Number(req.query.days ?? 14);
    const days = Number.isFinite(requestedDays)
      ? Math.min(Math.max(Math.round(requestedDays), 1), 90)
      : 14;

    const now = new Date();
    const todayKey = toDayKey(now);
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    start.setUTCDate(start.getUTCDate() - (days - 1));

    const [views, listings, inquiries] = await Promise.all([
      prisma.pageView.findMany({
        where: { createdAt: { gte: start } },
        select: { id: true, listingId: true, visitorId: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
      prisma.listing.findMany({
        select: {
          id: true,
          title: true,
          slug: true,
          category: true,
          neighborhood: true,
          images: true,
          pricePerDay: true,
          isAvailable: true,
        },
      }),
      prisma.inquiry.findMany({
        where: { listingId: { not: null } },
        select: { listingId: true },
      }),
    ]);

    const seriesMap = new Map<string, { views: number; visitors: Set<string> }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setUTCDate(start.getUTCDate() + i);
      seriesMap.set(toDayKey(d), { views: 0, visitors: new Set<string>() });
    }

    const totalVisitors = new Set<string>();
    const todayVisitors = new Set<string>();
    const listingTotalViews = new Map<string, number>();
    const listingTodayViews = new Map<string, number>();

    let todayViews = 0;

    for (const v of views) {
      const dayKey = toDayKey(v.createdAt);
      const visitorKey = v.visitorId || v.id;
      totalVisitors.add(visitorKey);

      const bucket = seriesMap.get(dayKey);
      if (bucket) {
        bucket.views += 1;
        bucket.visitors.add(visitorKey);
      }

      if (dayKey === todayKey) {
        todayViews += 1;
        todayVisitors.add(visitorKey);
      }

      if (v.listingId) {
        listingTotalViews.set(v.listingId, (listingTotalViews.get(v.listingId) ?? 0) + 1);
        if (dayKey === todayKey) {
          listingTodayViews.set(v.listingId, (listingTodayViews.get(v.listingId) ?? 0) + 1);
        }
      }
    }

    const inquiriesCountByListing = new Map<string, number>();
    for (const inq of inquiries) {
      if (inq.listingId) {
        inquiriesCountByListing.set(
          inq.listingId,
          (inquiriesCountByListing.get(inq.listingId) ?? 0) + 1,
        );
      }
    }

    const dailySeries: DailyVisitPoint[] = Array.from(seriesMap.entries()).map(([date, data]) => ({
      date,
      views: data.views,
      uniqueVisitors: data.visitors.size,
    }));

    const byListing = listings
      .map((l) => ({
        listingId: l.id,
        title: l.title,
        slug: l.slug,
        category: l.category as Category,
        neighborhood: l.neighborhood,
        coverImage: l.images[0] ?? '/images/hero-marrakech.jpg',
        pricePerDay: l.pricePerDay,
        isAvailable: l.isAvailable,
        totalViews: listingTotalViews.get(l.id) ?? 0,
        todayViews: listingTodayViews.get(l.id) ?? 0,
        inquiriesCount: inquiriesCountByListing.get(l.id) ?? 0,
      }))
      .sort((a, b) => b.totalViews - a.totalViews || b.inquiriesCount - a.inquiriesCount);

    res.json({
      days,
      todayViews,
      todayUniqueVisitors: todayVisitors.size,
      totalViews: views.length,
      totalUniqueVisitors: totalVisitors.size,
      dailySeries,
      byListing,
    });
  } catch (error) {
    console.error('Error generating analytics summary:', error);
    res.status(500).json({ error: 'Failed to load analytics' });
  }
});
