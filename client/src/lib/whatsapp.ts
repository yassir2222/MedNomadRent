import { formatFrenchShortDate } from '../components/booking/DateRangeCalendar';

export const WHATSAPP_BUSINESS_PHONE = '212658853111';
export const WHATSAPP_BUSINESS_DISPLAY = '+212 658-853111';

export interface WhatsAppBookingParams {
  title: string;
  detailPath?: string;
  imageUrl?: string;
  neighborhood?: string;
  startDate?: string;
  endDate?: string;
  days?: number;
  unitLabel?: 'jour' | 'nuit';
  pricePerDayMad?: number;
  totalMad?: number;
  totalEurFormatted?: string;
  promoCode?: string;
  pickupLocation?: string;
  customerNote?: string;
  phone?: string;
}

/**
 * Resolves a relative app route or media path against the current browser origin
 * so WhatsApp receives clickable, shareable URLs.
 */
export function toAbsoluteUrl(pathOrUrl?: string | null): string | undefined {
  const clean = pathOrUrl?.trim();
  if (!clean) return undefined;
  if (/^https?:\/\//i.test(clean)) return clean;
  if (typeof window === 'undefined' || !window.location?.origin) return clean;
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  return `${window.location.origin}${normalized}`;
}

/**
 * Builds a pre-filled WhatsApp booking URL targeting NOMAD Motion's concierge line.
 */
export function buildWhatsAppBookingUrl({
  title,
  detailPath,
  imageUrl,
  neighborhood,
  startDate,
  endDate,
  days,
  unitLabel = 'jour',
  pricePerDayMad,
  totalMad,
  totalEurFormatted,
  promoCode,
  pickupLocation,
  customerNote,
  phone = WHATSAPP_BUSINESS_PHONE,
}: WhatsAppBookingParams): string {
  const lines: string[] = [
    'Bonjour NOMAD Motion Marrakech, je souhaite réserver cet article :',
    `• Article : ${title}${neighborhood ? ` (${neighborhood})` : ''}`,
  ];

  if (startDate && endDate) {
    const startLabel = formatFrenchShortDate(startDate);
    const endLabel = formatFrenchShortDate(endDate);
    const durationSuffix =
      days && days > 0 ? ` (${days} ${unitLabel}${days > 1 ? 's' : ''})` : '';
    lines.push(`• Dates : Du ${startLabel} au ${endLabel}${durationSuffix}`);
  }

  if (typeof pricePerDayMad === 'number' && pricePerDayMad > 0) {
    lines.push(
      `• Tarif : ${pricePerDayMad.toLocaleString('fr-FR')} MAD / ${unitLabel}`,
    );
  }

  if (typeof totalMad === 'number' && totalMad >= 0) {
    const eurLabel =
      totalEurFormatted ?? `${Math.round(totalMad / 10.9).toLocaleString('fr-FR')} €`;
    lines.push(
      `• Total estimé : ${totalMad.toLocaleString('fr-FR')} MAD (soit ${eurLabel})`,
    );
  }

  if (promoCode) {
    lines.push(`• Code promo : ${promoCode}`);
  }

  if (pickupLocation) {
    lines.push(`• Lieu de livraison : ${pickupLocation}`);
  }

  const fullArticleUrl = toAbsoluteUrl(detailPath);
  if (fullArticleUrl) {
    lines.push(`• Lien de l'article : ${fullArticleUrl}`);
  }

  const fullImageUrl = toAbsoluteUrl(imageUrl);
  if (fullImageUrl) {
    lines.push(`• Image de l'article : ${fullImageUrl}`);
  }

  if (customerNote?.trim()) {
    lines.push(`• Note : ${customerNote.trim()}`);
  }

  const cleanPhone = phone.replace(/\D/g, '') || WHATSAPP_BUSINESS_PHONE;
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}
