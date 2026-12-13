import {
  AnalyticsSummaryResponse,
  Category,
  InquiryCreatePayload,
  InquiryRecord,
  ListingPayload,
  ListingRecord,
  PromoCodePayload,
  PromoCodeRecord,
} from '@nomad/shared';

const API_BASE = '/api';

export function getOrCreateVisitorId(): string {
  try {
    const key = 'nomad_vid';
    let id = window.localStorage.getItem(key);
    if (!id) {
      id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return 'anonymous';
  }
}

export interface ListingFilterParams {
  category?: Category | 'all';
  neighborhood?: string;
  featured?: boolean;
  includeUnavailable?: boolean;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  transmission?: string;
  fuelType?: string;
  minSeats?: number;
  motoType?: string;
  licenseRequired?: string;
  minCc?: number;
  maxCc?: number;
  minBedrooms?: number;
  minGuests?: number;
  heatedPool?: boolean;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message = body.error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export async function fetchListings(params: ListingFilterParams = {}): Promise<ListingRecord[]> {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '' && value !== 'all' && value !== false) {
      sp.set(key, String(value));
    }
  });
  const query = sp.toString();
  const data = await handleResponse<{ listings: ListingRecord[] }>(
    await fetch(`${API_BASE}/listings${query ? `?${query}` : ''}`),
  );
  return data.listings;
}

export async function fetchListingBySlug(
  slug: string,
  category?: string,
): Promise<{ listing: ListingRecord; related: ListingRecord[] }> {
  const sp = category ? `?category=${encodeURIComponent(category)}` : '';
  return handleResponse<{ listing: ListingRecord; related: ListingRecord[] }>(
    await fetch(`${API_BASE}/listings/${encodeURIComponent(slug)}${sp}`, {
      headers: { 'x-visitor-id': getOrCreateVisitorId() },
    }),
  );
}

export async function createListing(payload: ListingPayload): Promise<ListingRecord> {
  const data = await handleResponse<{ listing: ListingRecord }>(
    await fetch(`${API_BASE}/listings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  return data.listing;
}

export async function updateListing(id: string, payload: ListingPayload): Promise<ListingRecord> {
  const data = await handleResponse<{ listing: ListingRecord }>(
    await fetch(`${API_BASE}/listings/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  return data.listing;
}

export async function toggleListingAvailability(id: string, isAvailable: boolean): Promise<ListingRecord> {
  const data = await handleResponse<{ listing: ListingRecord }>(
    await fetch(`${API_BASE}/listings/${encodeURIComponent(id)}/availability`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isAvailable }),
    }),
  );
  return data.listing;
}

export async function deleteListing(id: string): Promise<void> {
  await handleResponse<void>(
    await fetch(`${API_BASE}/listings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  );
}

export async function submitInquiry(payload: InquiryCreatePayload): Promise<InquiryRecord> {
  const data = await handleResponse<{ inquiry: InquiryRecord }>(
    await fetch(`${API_BASE}/inquiries`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  return data.inquiry;
}

export async function fetchInquiries(): Promise<InquiryRecord[]> {
  const data = await handleResponse<{ inquiries: InquiryRecord[] }>(
    await fetch(`${API_BASE}/inquiries`),
  );
  return data.inquiries;
}

export async function updateInquiryStatus(id: string, status: string): Promise<InquiryRecord> {
  const data = await handleResponse<{ inquiry: InquiryRecord }>(
    await fetch(`${API_BASE}/inquiries/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),
  );
  return data.inquiry;
}

export async function fetchPromos(): Promise<PromoCodeRecord[]> {
  const data = await handleResponse<{ promos: PromoCodeRecord[] }>(
    await fetch(`${API_BASE}/promos`),
  );
  return data.promos;
}

export async function createPromo(payload: PromoCodePayload): Promise<PromoCodeRecord> {
  const data = await handleResponse<{ promo: PromoCodeRecord }>(
    await fetch(`${API_BASE}/promos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  return data.promo;
}

export async function updatePromo(id: string, payload: PromoCodePayload): Promise<PromoCodeRecord> {
  const data = await handleResponse<{ promo: PromoCodeRecord }>(
    await fetch(`${API_BASE}/promos/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  return data.promo;
}

export async function togglePromo(id: string, isActive: boolean): Promise<PromoCodeRecord> {
  const data = await handleResponse<{ promo: PromoCodeRecord }>(
    await fetch(`${API_BASE}/promos/${encodeURIComponent(id)}/toggle`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive }),
    }),
  );
  return data.promo;
}

export async function deletePromo(id: string): Promise<void> {
  await handleResponse<void>(
    await fetch(`${API_BASE}/promos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  );
}

export async function fetchAnalyticsSummary(days = 14): Promise<AnalyticsSummaryResponse> {
  return handleResponse<AnalyticsSummaryResponse>(
    await fetch(`${API_BASE}/analytics/summary?days=${days}`),
  );
}

export async function trackPageView(path: string, listingId?: string): Promise<void> {
  try {
    await fetch(`${API_BASE}/analytics/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path,
        listingId: listingId ?? null,
        visitorId: getOrCreateVisitorId(),
      }),
    });
  } catch {
    // Non-blocking analytics
  }
}

export interface UploadedMediaResult {
  url: string;
  mediaType: 'image' | 'video';
  sizeBytes: number;
}

export async function uploadMediaFile(file: File): Promise<UploadedMediaResult> {
  const dataBase64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Impossible de lire le fichier'));
    reader.readAsDataURL(file);
  });

  return handleResponse<UploadedMediaResult>(
    await fetch(`${API_BASE}/uploads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        mimeType: file.type,
        dataBase64,
      }),
    }),
  );
}

export interface ResolvedLocationResponse {
  latitude: number;
  longitude: number;
  label?: string | null;
  resolvedUrl?: string;
}

export interface LocationSearchResult {
  displayName: string;
  shortLabel: string;
  latitude: number;
  longitude: number;
}

export async function resolveLocationLink(input: string): Promise<ResolvedLocationResponse> {
  return handleResponse<ResolvedLocationResponse>(
    await fetch(`${API_BASE}/location/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input }),
    }),
  );
}

export async function searchLocations(query: string): Promise<LocationSearchResult[]> {
  const data = await handleResponse<{ results: LocationSearchResult[] }>(
    await fetch(`${API_BASE}/location/search?q=${encodeURIComponent(query)}`),
  );
  return data.results;
}

export async function validatePromoCode(
  code: string,
  orderAmountMad: number,
  category?: Category,
): Promise<PromoCodeRecord> {
  const res = await fetch(`${API_BASE}/promos/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code: code.trim().toUpperCase(),
      orderAmountMad,
      category: category ?? null,
    }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.valid || !body.promo) {
    throw new Error(body.error || 'Code promo invalide ou expiré');
  }
  return body.promo as PromoCodeRecord;
}
