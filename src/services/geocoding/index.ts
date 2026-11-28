import "server-only";
import { env, features } from "@/config/env";

export interface PlaceSuggestion {
  id: string;
  label: string;
  source: "google_places" | "open_meteo";
  // open-meteo returns full data in the search response
  details?: PlaceDetails;
}
export interface PlaceDetails {
  placeId: string;
  formattedAddress: string;
  latitude: number;
  longitude: number;
  country: string | null;
  region: string | null;
  city: string | null;
  timezone: string | null;
  source: "google_places" | "open_meteo";
}

/** Google Places API (New) autocomplete; falls back to Open-Meteo geocoding (free, no key). */
export async function searchPlaces(q: string, sessionToken?: string): Promise<PlaceSuggestion[]> {
  try {
    return await searchPlacesUnsafe(q, sessionToken);
  } catch (e) {
    console.warn("[geocoding] search failed", (e as Error).message);
    return [];
  }
}

async function searchPlacesUnsafe(q: string, sessionToken?: string): Promise<PlaceSuggestion[]> {
  if (features.googleMaps) {
    const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.googleMapsServerKey! },
      body: JSON.stringify({ input: q, ...(sessionToken ? { sessionToken } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const d = await res.json();
      return (d.suggestions ?? [])
        .filter((s: { placePrediction?: unknown }) => s.placePrediction)
        .map((s: { placePrediction: { placeId: string; text: { text: string } } }) => ({ id: s.placePrediction.placeId, label: s.placePrediction.text.text, source: "google_places" as const }));
    }
  }
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return [];
  const d = await res.json();
  return (d.results ?? []).map((r: { id: number; name: string; admin1?: string; admin2?: string; admin3?: string; country?: string; latitude: number; longitude: number; timezone?: string }) => {
    const label = [r.name, r.admin3, r.admin2, r.admin1, r.country].filter(Boolean).join(", ");
    return {
      id: `om:${r.id}`,
      label,
      source: "open_meteo" as const,
      details: { placeId: `om:${r.id}`, formattedAddress: label, latitude: r.latitude, longitude: r.longitude, country: r.country ?? null, region: r.admin1 ?? null, city: r.name, timezone: r.timezone ?? null, source: "open_meteo" as const },
    };
  });
}

export async function placeDetails(placeId: string, sessionToken?: string): Promise<PlaceDetails | null> {
  if (!features.googleMaps || placeId.startsWith("om:")) return null;
  const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}${sessionToken ? `?sessionToken=${sessionToken}` : ""}`, {
    headers: { "x-goog-api-key": env.googleMapsServerKey!, "x-goog-fieldmask": "id,formattedAddress,location,addressComponents" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const d = await res.json();
  const comp = (type: string) => d.addressComponents?.find((c: { types: string[] }) => c.types.includes(type))?.longText ?? null;
  const lat = d.location?.latitude;
  const lng = d.location?.longitude;
  return {
    placeId: d.id,
    formattedAddress: d.formattedAddress,
    latitude: lat,
    longitude: lng,
    country: comp("country"),
    region: comp("administrative_area_level_1"),
    city: comp("locality") ?? comp("administrative_area_level_2"),
    timezone: await timezoneAt(lat, lng),
    source: "google_places",
  };
}

/** Google Time Zone API → IANA id (offset rules are then applied from the tz database for the birth date). */
export async function timezoneAt(lat: number, lng: number): Promise<string | null> {
  if (!features.googleMaps) return null;
  const res = await fetch(`https://maps.googleapis.com/maps/api/timezone/json?location=${lat},${lng}&timestamp=${Math.floor(Date.now() / 1000)}&key=${env.googleMapsServerKey}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) return null;
  const d = await res.json();
  return d.status === "OK" ? d.timeZoneId : null;
}
