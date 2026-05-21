// Lightweight geo helpers — used by venues.tsx and map features.

import { Platform } from 'react-native';

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

/** Haversine great-circle distance in kilometres. Returns null if any coord is null. */
export function distanceKm(
  lat1: number, lon1: number,
  lat2: number | null, lon2: number | null,
): number | null {
  if (lat2 == null || lon2 == null) return null;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Human-readable distance string. Returns empty string for null input. */
export function formatDistance(km: number | null): string {
  if (km == null) return '';
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

interface VenueCoords {
  name?: string | null;
  latitude: number | null;
  longitude: number | null;
  address?: string | null;
  place_id?: string | null;
}

/** Platform-appropriate maps URL for a venue object. */
export function mapsUrl(venue: VenueCoords): string {
  const { latitude: lat, longitude: lon, name, address } = venue;
  if (lat == null || lon == null) return '';
  const label = address ?? name ?? '';
  const q = label ? encodeURIComponent(label) : `${lat},${lon}`;
  if (Platform.OS === 'android') {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lon}`;
  }
  return `https://maps.apple.com/?q=${q}&ll=${lat},${lon}`;
}

/** Platform-appropriate directions URL for a venue object. */
export function directionsUrl(venue: VenueCoords): string {
  const { latitude: lat, longitude: lon } = venue;
  if (lat == null || lon == null) return '';
  if (Platform.OS === 'android') {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
  }
  return `https://maps.apple.com/?daddr=${lat},${lon}&dirflg=d`;
}
