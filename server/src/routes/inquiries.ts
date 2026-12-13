import { Router, Request, Response } from 'express';
import { InquiryCreateSchema } from '@nomad/shared';
import { prisma } from '../lib/prisma.js';

export const inquiriesRouter = Router();

inquiriesRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const inquiries = await prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ inquiries });
  } catch (error) {
    console.error('Error fetching inquiries:', error);
    res.status(500).json({ error: 'Failed to fetch inquiries' });
  }
});

inquiriesRouter.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = InquiryCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Invalid inquiry details',
        details: parsed.error.flatten(),
      });
    }

    const d = parsed.data;
    const created = await prisma.inquiry.create({
      data: {
        listingId: d.listingId ?? null,
        listingTitle: d.listingTitle ?? null,
        category: d.category ?? null,
        fullName: d.fullName,
        email: d.email,
        phone: d.phone,
        startDate: d.startDate ?? null,
        endDate: d.endDate ?? null,
        pickupLocation: d.pickupLocation ?? null,
        message: d.message ?? null,
      },
    });

    res.status(201).json({ inquiry: created });
  } catch (error) {
    console.error('Error creating inquiry:', error);
    res.status(500).json({ error: 'Failed to submit inquiry' });
  }
});

inquiriesRouter.patch('/:id/status', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const status = String(req.body.status || 'REVIEWED');
    const updated = await prisma.inquiry.update({
      where: { id },
      data: { status },
    });
    res.json({ inquiry: updated });
  } catch (error) {
    console.error('Error updating inquiry status:', error);
    res.status(500).json({ error: 'Failed to update inquiry' });
  }
});
