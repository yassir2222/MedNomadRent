import { Router, Request, Response } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const ALLOWED_EXTENSIONS: Record<string, { ext: string; mediaType: 'image' | 'video' }> = {
  'image/jpeg': { ext: '.jpg', mediaType: 'image' },
  'image/jpg': { ext: '.jpg', mediaType: 'image' },
  'image/png': { ext: '.png', mediaType: 'image' },
  'image/webp': { ext: '.webp', mediaType: 'image' },
  'image/avif': { ext: '.avif', mediaType: 'image' },
  'video/mp4': { ext: '.mp4', mediaType: 'video' },
  'video/webm': { ext: '.webm', mediaType: 'video' },
  'video/quicktime': { ext: '.mov', mediaType: 'video' },
};

export const uploadsRouter = Router();

uploadsRouter.post('/', async (req: Request, res: Response) => {
  try {
    const filename = String(req.body.filename || 'media');
    const mimeType = String(req.body.mimeType || '').toLowerCase();
    const rawData = String(req.body.dataBase64 || '');

    const spec = ALLOWED_EXTENSIONS[mimeType];
    if (!spec) {
      return res.status(400).json({
        error: 'Format non supporté. Utilisez JPG, PNG, WEBP, AVIF, MP4, WEBM ou MOV.',
      });
    }

    const base64Body = rawData.includes(',') ? rawData.split(',')[1] : rawData;
    if (!base64Body) {
      return res.status(400).json({ error: 'Fichier vide' });
    }

    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length > 20 * 1024 * 1024) {
      return res.status(413).json({ error: 'Le fichier dépasse la limite de 20 Mo.' });
    }

    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    const cleanBase = filename
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 40) || 'media';

    const storedName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}-${cleanBase}${spec.ext}`;
    await fs.writeFile(path.join(UPLOADS_DIR, storedName), buffer);

    res.status(201).json({
      url: `/uploads/${storedName}`,
      mediaType: spec.mediaType,
      sizeBytes: buffer.length,
    });
  } catch (error) {
    console.error('Error saving upload:', error);
    res.status(500).json({ error: 'Échec de l’envoi du fichier média' });
  }
});
