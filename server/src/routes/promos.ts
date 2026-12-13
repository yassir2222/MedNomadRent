import { Router, Request, Response } from 'express';
import { PromoCodePayloadSchema } from '@nomad/shared';
import { prisma } from '../lib/prisma.js';

export const promosRouter = Router();

promosRouter.get('/', async (_req: Request, res: Response) => {
  try {
    const promos = await prisma.promoCode.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json({ promos });
  } catch (error) {
    console.error('Error fetching promos:', error);
    res.status(500).json({ error: 'Failed to fetch promo codes' });
  }
});

promosRouter.post('/', async (req: Request, res: Response) => {
  try {
    const parsed = PromoCodePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten(),
      });
    }

    const d = parsed.data;
    if (d.discountType === 'PERCENT' && d.discountValue > 95) {
      return res.status(400).json({ error: 'La remise en pourcentage ne peut pas dépasser 95 %' });
    }

    const existing = await prisma.promoCode.findUnique({ where: { code: d.code } });
    if (existing) {
      return res.status(409).json({ error: `Le code "${d.code}" existe déjà` });
    }

    const created = await prisma.promoCode.create({
      data: {
        code: d.code,
        discountType: d.discountType,
        discountValue: d.discountValue,
        minOrderMad: d.minOrderMad ?? null,
        maxUses: d.maxUses ?? null,
        category: d.category ?? null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isActive: d.isActive,
      },
    });

    res.status(201).json({ promo: created });
  } catch (error) {
    console.error('Error creating promo:', error);
    res.status(500).json({ error: 'Failed to create promo code' });
  }
});

promosRouter.put('/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const parsed = PromoCodePayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten(),
      });
    }

    const d = parsed.data;
    if (d.discountType === 'PERCENT' && d.discountValue > 95) {
      return res.status(400).json({ error: 'La remise en pourcentage ne peut pas dépasser 95 %' });
    }

    const conflict = await prisma.promoCode.findFirst({
      where: { code: d.code, id: { not: id } },
    });
    if (conflict) {
      return res.status(409).json({ error: `Le code "${d.code}" est déjà utilisé` });
    }

    const updated = await prisma.promoCode.update({
      where: { id },
      data: {
        code: d.code,
        discountType: d.discountType,
        discountValue: d.discountValue,
        minOrderMad: d.minOrderMad ?? null,
        maxUses: d.maxUses ?? null,
        category: d.category ?? null,
        expiresAt: d.expiresAt ? new Date(d.expiresAt) : null,
        isActive: d.isActive,
      },
    });

    res.json({ promo: updated });
  } catch (error) {
    console.error('Error updating promo:', error);
    res.status(500).json({ error: 'Failed to update promo code' });
  }
});

promosRouter.patch('/:id/toggle', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    const isActive = Boolean(req.body.isActive);
    const updated = await prisma.promoCode.update({
      where: { id },
      data: { isActive },
    });
    res.json({ promo: updated });
  } catch (error) {
    console.error('Error toggling promo:', error);
    res.status(500).json({ error: 'Failed to toggle promo code' });
  }
});

promosRouter.delete('/:id', async (req: Request, res: Response) => {
  try {
    const id = String(req.params.id);
    await prisma.promoCode.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting promo:', error);
    res.status(500).json({ error: 'Failed to delete promo code' });
  }
});

promosRouter.post('/validate', async (req: Request, res: Response) => {
  try {
    const code = String(req.body.code || '').trim().toUpperCase();
    const orderAmountMad = Number(req.body.orderAmountMad || 0);
    const category = req.body.category ? String(req.body.category) : null;

    if (!code) {
      return res.status(400).json({ valid: false, error: 'Code requis' });
    }

    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.isActive) {
      return res.status(404).json({ valid: false, error: 'Code promo invalide ou inactif' });
    }
    if (promo.expiresAt && promo.expiresAt.getTime() < Date.now()) {
      return res.status(400).json({ valid: false, error: 'Ce code promo a expiré' });
    }
    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
      return res.status(400).json({ valid: false, error: 'Limite d’utilisation atteinte' });
    }
    if (promo.category && category && promo.category !== category) {
      return res.status(400).json({ valid: false, error: 'Code non applicable à cette catégorie' });
    }
    if (promo.minOrderMad !== null && orderAmountMad > 0 && orderAmountMad < promo.minOrderMad) {
      return res.status(400).json({
        valid: false,
        error: `Montant minimum requis : ${promo.minOrderMad.toLocaleString('fr-FR')} MAD`,
      });
    }

    res.json({ valid: true, promo });
  } catch (error) {
    console.error('Error validating promo:', error);
    res.status(500).json({ valid: false, error: 'Validation failed' });
  }
});
