/**
 * Google Maps service layer (currently mocked).
 * Replace with Google Maps API when ready.
 * Set NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in env to enable live.
 */

const IS_LIVE = !!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

export function isMapsLive(): boolean {
  return IS_LIVE;
}

export async function geocodeAddress(address: string): Promise<{ lat: number; lng: number }> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[Maps Mock] geocodeAddress: ${address}`);
  }
  // Return mock coordinates (center of US)
  return { lat: 39.8283 + Math.random() * 0.01, lng: -98.5795 + Math.random() * 0.01 };
}

export async function getDirections(
  origin: { lat: number; lng: number },
  destination: { lat: number; lng: number }
): Promise<{ distanceMiles: number; durationMinutes: number }> {
  if (process.env.NODE_ENV === "development") {
    console.warn(`[Maps Mock] getDirections`);
  }
  return { distanceMiles: 5.2, durationMinutes: 12 };
}

/** Returns a Google Maps URL that works without an API key */
export function getGoogleMapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** Returns a Google Maps directions URL */
export function getDirectionsUrl(destination: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
}

/** Returns a static map placeholder (mock) or real static map URL */
export function getStaticMapUrl(lat: number, lng: number, zoom: number = 14): string {
  if (IS_LIVE) {
    return `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=${zoom}&size=400x200&markers=${lat},${lng}&key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}`;
  }
  // Return a placeholder SVG data URI
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect fill="#e5e7eb" width="400" height="200"/><text x="200" y="95" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="14">Map Preview</text><text x="200" y="115" text-anchor="middle" fill="#9ca3af" font-family="sans-serif" font-size="11">${lat.toFixed(4)}, ${lng.toFixed(4)}</text><circle cx="200" cy="70" r="8" fill="#ef4444"/></svg>`)}`;
}
