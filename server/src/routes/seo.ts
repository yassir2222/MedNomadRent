import { Router, Request, Response } from 'express';
import { CATEGORY_TO_ROUTE, Category } from '@nomad/shared';
import { prisma } from '../lib/prisma.js';

export const seoRouter = Router();

seoRouter.get('/sitemap.xml', async (_req: Request, res: Response) => {
  try {
    const baseUrl = (process.env.SITE_URL || 'http://localhost:5173').replace(/\/$/, '');
    const listings = await prisma.listing.findMany({
      where: { isAvailable: true },
      select: { category: true, slug: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    const staticPaths = ['/', '/cars', '/motos', '/apartments', '/villas', '/contact'];
    const urls = [
      ...staticPaths.map(
        (path) => `  <url>
    <loc>${baseUrl}${path}</loc>
    <changefreq>daily</changefreq>
    <priority>${path === '/' ? '1.0' : '0.9'}</priority>
  </url>`,
      ),
      ...listings.map((item) => {
        const routeSlug = CATEGORY_TO_ROUTE[item.category as Category];
        return `  <url>
    <loc>${baseUrl}/${routeSlug}/${item.slug}</loc>
    <lastmod>${item.createdAt.toISOString().split('T')[0]}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`;
      }),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

    res.header('Content-Type', 'application/xml');
    res.send(xml);
  } catch (error) {
    console.error('Error generating sitemap:', error);
    res.status(500).send('Failed to generate sitemap');
  }
});

seoRouter.get('/robots.txt', (_req: Request, res: Response) => {
  const baseUrl = (process.env.SITE_URL || 'http://localhost:5173').replace(/\/$/, '');
  res.header('Content-Type', 'text/plain');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
});
