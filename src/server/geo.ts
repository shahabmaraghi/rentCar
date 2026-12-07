export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const earthRadiusKm = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;

  return earthRadiusKm * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function parseCoordinates(value: string | null | undefined) {
  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as {
      lat?: number;
      lng?: number;
      Lat?: number;
      Lng?: number;
    };
    const lat = parsed.lat ?? parsed.Lat;
    const lng = parsed.lng ?? parsed.Lng;

    if (typeof lat === "number" && typeof lng === "number") {
      return { lat, lng };
    }
  } catch {
    const [lat, lng] = value.split(",").map(Number);

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng };
    }
  }

  return null;
}
