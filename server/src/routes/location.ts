import { Router, Request, Response } from 'express';
import { isIP } from 'node:net';

export const locationRouter = Router();

interface ExtractedLocation {
  latitude: number;
  longitude: number;
  label?: string;
}

function toCoordPair(rawLat: string, rawLng: string): ExtractedLocation | null {
  const lat = Number(rawLat);
  const lng = Number(rawLng);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    (lat === 0 && lng === 0)
  ) {
    return null;
  }
  return {
    latitude: Number(lat.toFixed(6)),
    longitude: Number(lng.toFixed(6)),
  };
}

function extractPlaceLabel(input: string): string | undefined {
  const placeMatch = /\/maps\/place\/([^/@?]+)/i.exec(input);
  if (placeMatch) {
    try {
      const cleaned = decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')).trim();
      if (cleaned && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(cleaned)) {
        return cleaned.slice(0, 140);
      }
    } catch {
      // Ignore malformed encoding
    }
  }

  const ogTitle =
    /<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i.exec(input) ??
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:title["']/i.exec(input);
  if (ogTitle?.[1]) {
    const cleaned = ogTitle[1]
      .replace(/\s*[-·|]\s*Google Maps.*$/i, '')
      .replace(/^Google Maps$/i, '')
      .trim();
    if (cleaned && cleaned.length >= 2) {
      return cleaned.slice(0, 140);
    }
  }

  return undefined;
}

export function extractCoordsFromText(raw: string): ExtractedLocation | null {
  if (!raw) return null;

  let text = raw.replace(/\\u0026/gi, '&').replace(/\\u003d/gi, '=').replace(/\\\//g, '/');
  try {
    const decoded = decodeURIComponent(text);
    text = `${text}\n${decoded}`;
  } catch {
    // Keep original if partial %-escapes exist
  }

  // If URL is Google Consent wrapper, also inspect ?continue= target
  const consentContinue = /[?&]continue=([^&\s]+)/i.exec(raw);
  if (consentContinue?.[1]) {
    try {
      text = `${text}\n${decodeURIComponent(consentContinue[1])}`;
    } catch {
      // ignore
    }
  }

  const label = extractPlaceLabel(text);

  // Priority-ordered coordinate patterns (pinned !3d/!4d before viewport @lat,lng)
  const patterns: RegExp[] = [
    /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/i,
    /[?&](?:q|query|ll|sll|destination|daddr|center|coordinate)=(?:loc:)?(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/i,
    /\/maps\/(?:search|dir)\/(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/i,
    /geo:(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/i,
    /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/i,
    /#map=\d+\/(-?\d{1,3}\.\d+)\/(-?\d{1,3}\.\d+)/i,
    /[?&]lat=(-?\d{1,3}(?:\.\d+)?)[^#\s]*[?&](?:lng|lon)=(-?\d{1,3}(?:\.\d+)?)/i,
    /[?&](?:lng|lon)=(-?\d{1,3}(?:\.\d+)?)[^#\s]*[?&]lat=(-?\d{1,3}(?:\.\d+)?)/i,
    /"latitude"\s*:\s*(-?\d{1,3}\.\d+)\s*,\s*"longitude"\s*:\s*(-?\d{1,3}\.\d+)/i,
    /center=(-?\d{1,3}\.\d+)%2C(-?\d{1,3}\.\d+)/i,
    /(?:^|[\s(])(-?\d{1,2}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})(?:$|[\s),])/m,
  ];

  for (let i = 0; i < patterns.length; i++) {
    const match = patterns[i].exec(text);
    if (!match) continue;
    // Pattern 7 has lng before lat
    const rawLat = i === 7 ? match[2] : match[1];
    const rawLng = i === 7 ? match[1] : match[2];
    const coords = toCoordPair(rawLat, rawLng);
    if (coords) {
      return { ...coords, ...(label ? { label } : {}) };
    }
  }

  return null;
}

function isPrivateIp(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/^::ffff:/, '');
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd') || normalized.startsWith('fe80:')) {
    return true;
  }

  const parts = normalized.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function isSafePublicHttpUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.endsWith('.localhost')
    ) {
      return null;
    }
    const bareHost = host.replace(/^\[|\]$/g, '');
    if (isIP(bareHost) !== 0 && isPrivateIp(bareHost)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function resolveWithSafeRedirects(initialUrl: URL): Promise<{ finalUrl: string; body: string }> {
  let current = initialUrl;
  let body = '';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    for (let hop = 0; hop < 6; hop++) {
      const response = await fetch(current.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'fr-FR,fr;q=0.9,en;q=0.8',
        },
      });

      const locationHeader = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && locationHeader) {
        const nextUrl = isSafePublicHttpUrl(new URL(locationHeader, current).toString());
        if (!nextUrl) {
          throw new Error('Unsafe redirect URL');
        }
        current = nextUrl;

        // Fast short-circuit if redirected URL already carries exact pinned coords
        const fastCoords = extractCoordsFromText(current.toString());
        if (fastCoords && /!3d/i.test(current.toString())) {
          return { finalUrl: current.toString(), body: '' };
        }
        continue;
      }

      const text = await response.text();
      body = text.slice(0, 140_000);
      return { finalUrl: current.toString(), body };
    }
    return { finalUrl: current.toString(), body };
  } finally {
    clearTimeout(timeout);
  }
}

// POST /api/location/resolve
locationRouter.post('/resolve', async (req: Request, res: Response) => {
  try {
    const rawInput = typeof req.body?.input === 'string' ? req.body.input.trim() : '';
    if (!rawInput || rawInput.length > 2000) {
      return res.status(400).json({ error: 'Veuillez fournir un lien ou des coordonnées GPS valides.' });
    }

    // 1. Direct coordinates in input text / full link
    const direct = extractCoordsFromText(rawInput);
    if (direct) {
      return res.json({
        latitude: direct.latitude,
        longitude: direct.longitude,
        label: direct.label ?? null,
        resolvedUrl: rawInput,
      });
    }

    // 2. Extract first http(s) URL (handles WhatsApp/Snapchat shared messages containing text + URL)
    const urlMatch = /https?:\/\/[^\s<>"']+/i.exec(rawInput);
    if (!urlMatch) {
      return res.status(422).json({
        error:
          'Aucune coordonnée ou URL reconnue. Essayez la recherche de lieu ou cliquez directement sur la carte.',
      });
    }

    const safeUrl = isSafePublicHttpUrl(urlMatch[0]);
    if (!safeUrl) {
      return res.status(400).json({ error: 'Lien de localisation non autorisé.' });
    }

    const { finalUrl, body } = await resolveWithSafeRedirects(safeUrl);

    const fromFinalUrl = extractCoordsFromText(finalUrl);
    if (fromFinalUrl) {
      return res.json({
        latitude: fromFinalUrl.latitude,
        longitude: fromFinalUrl.longitude,
        label: fromFinalUrl.label ?? extractPlaceLabel(body) ?? null,
        resolvedUrl: finalUrl,
      });
    }

    const fromHtml = extractCoordsFromText(body);
    if (fromHtml) {
      return res.json({
        latitude: fromHtml.latitude,
        longitude: fromHtml.longitude,
        label: fromHtml.label ?? extractPlaceLabel(finalUrl) ?? null,
        resolvedUrl: finalUrl,
      });
    }

    return res.status(422).json({
      error:
        'Impossible d’extraire les coordonnées de ce lien. Essayez la recherche de lieu dans l’app ou cliquez sur la carte.',
    });
  } catch (error) {
    console.error('Error resolving location link:', error);
    res.status(422).json({
      error:
        'Impossible de résoudre ce lien raccourci pour le moment. Utilisez la recherche de lieu ou cliquez sur la carte.',
    });
  }
});

interface NominatimItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  name?: string;
  address?: {
    road?: string;
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
    city?: string;
    town?: string;
  };
}

async function queryNominatim(query: string): Promise<NominatimItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=ma&q=${encodeURIComponent(
      query,
    )}`;
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'NOMAD-Motion-Marrakech/1.0 (https://nomadmotion.ma)',
        'Accept-Language': 'fr,en;q=0.8',
      },
    });
    if (!response.ok) return [];
    const data = (await response.json()) as unknown;
    return Array.isArray(data) ? (data as NominatimItem[]) : [];
  } finally {
    clearTimeout(timeout);
  }
}

// GET /api/location/search?q=...
locationRouter.get('/search', async (req: Request, res: Response) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (q.length < 2) {
      return res.status(400).json({ error: 'Saisissez au moins 2 caractères pour rechercher un lieu.' });
    }

    let items = await queryNominatim(q);
    if (items.length === 0 && !/marrakech/i.test(q)) {
      items = await queryNominatim(`${q}, Marrakech, Maroc`);
    }

    const results = items
      .map((item) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        const addr = item.address ?? {};
        const primary = item.name || addr.road || addr.neighbourhood || addr.suburb;
        const area = addr.suburb || addr.city_district || addr.city || addr.town;
        const shortLabel = [primary, area]
          .filter((part, idx, arr) => Boolean(part) && arr.indexOf(part) === idx)
          .join(', ');

        return {
          displayName: item.display_name || shortLabel || q,
          shortLabel: shortLabel || item.display_name?.split(',').slice(0, 2).join(',').trim() || q,
          latitude: Number(lat.toFixed(6)),
          longitude: Number(lng.toFixed(6)),
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    res.json({ results });
  } catch (error) {
    console.error('Error searching locations:', error);
    res.status(502).json({ error: 'La recherche de localisation est momentanément indisponible.' });
  }
});
