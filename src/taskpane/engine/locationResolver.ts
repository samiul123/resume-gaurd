import {
  ALL_REGION_CODES,
  ALL_REGION_FULL_NAMES,
  COUNTRY_NAMES,
  COUNTRY_ALIASES,
  WORLD_CAPITALS,
  US_CITIES,
} from '../data/location-data';

/** Normalises a country string to its canonical lowercase full name.
 *  e.g. "UK" → "united kingdom", "United Kingdom" → "united kingdom" */
export function canonicalizeCountry(s: string): string {
  const lower = s.toLowerCase();
  return COUNTRY_ALIASES[lower] ?? lower;
}

// ── Interface ─────────────────────────────────────────────────────────────
// All methods are async so a future API-backed implementation can drop in
// without touching call sites in the checker.

export interface LocationResolver {
  isRegionCode(s: string): Promise<boolean>;
  isRegionFullName(s: string): Promise<boolean>;
  isCountry(s: string): Promise<boolean>;
  isWorldCapital(s: string): Promise<boolean>;
  isUSCity(s: string): Promise<boolean>;
}

// ── Static implementation (backed by bundled sets) ────────────────────────

export const staticLocationResolver: LocationResolver = {
  isRegionCode:     async s => ALL_REGION_CODES.has(s.toUpperCase()),
  isRegionFullName: async s => ALL_REGION_FULL_NAMES.has(s.toLowerCase()),
  // Accept both full country names ("Bangladesh") and known aliases/ISO codes ("BD", "UK")
  isCountry:        async s => COUNTRY_NAMES.has(s.toLowerCase()) || s.toLowerCase() in COUNTRY_ALIASES,
  isWorldCapital:   async s => WORLD_CAPITALS.has(s.toLowerCase()),
  isUSCity:         async s => US_CITIES.has(s.toLowerCase()),
};

// ── Location classification ───────────────────────────────────────────────

export type LocationCluster =
  | { kind: 'code'; abbreviated: boolean }          // "New York, NY" or "New York, New York"
  | { kind: 'country'; canonical: string }          // "Dhaka, Bangladesh" — canonical = "bangladesh"
  | { kind: 'bare-capital' }                        // "Paris" — known capital, missing country
  | { kind: 'bare-us-city' }                        // "New York" — known US city, missing state
  | { kind: 'unknown' };                            // can't classify — skip silently

/**
 * Given a raw location string (e.g. "New York, NY" or "Dhaka, Bangladesh"),
 * return its cluster classification.
 */
export async function classifyLocation(
  raw: string,
  resolver: LocationResolver = staticLocationResolver,
): Promise<LocationCluster> {
  const trimmed = raw.trim();

  if (!trimmed.includes(',')) {
    // Bare single-token — check capitals and US cities
    if (await resolver.isWorldCapital(trimmed)) return { kind: 'bare-capital' };
    if (await resolver.isUSCity(trimmed)) return { kind: 'bare-us-city' };
    // Could also be a country itself (e.g. "Singapore") — check country
    if (await resolver.isCountry(trimmed)) return { kind: 'country', canonical: canonicalizeCountry(trimmed) };
    return { kind: 'unknown' };
  }

  const commaIdx = trimmed.indexOf(',');
  const first  = trimmed.slice(0, commaIdx).trim();
  const second = trimmed.slice(commaIdx + 1).trim();

  // Comma present but nothing after it — "Duluth," or "Dhaka,"
  if (second === '') {
    if (await resolver.isUSCity(first)) return { kind: 'bare-us-city' };
    if (await resolver.isWorldCapital(first)) return { kind: 'bare-capital' };
    return { kind: 'unknown' };
  }

  if (await resolver.isRegionCode(second)) return { kind: 'code', abbreviated: true };
  if (await resolver.isRegionFullName(second)) return { kind: 'code', abbreviated: false };
  if (await resolver.isCountry(second)) return { kind: 'country', canonical: canonicalizeCountry(second) };

  return { kind: 'unknown' };
}
