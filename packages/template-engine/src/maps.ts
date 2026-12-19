export function chamberMapQuery(input: {
  mapsUrl?: string | null;
  address?: string | null;
  name?: string | null;
}) {
  const raw = input.mapsUrl?.trim();
  if (raw) {
    try {
      const url = new URL(raw);
      const query =
        url.searchParams.get('q') ||
        url.searchParams.get('query') ||
        url.searchParams.get('destination');
      if (query) return query;
    } catch {
      return raw;
    }
  }
  return (input.address || input.name || '').trim();
}

export function chamberMapEmbedSrc(query: string, apiKey?: string | null) {
  const place = query.trim();
  if (!place) return '';
  if (apiKey?.trim()) {
    return `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
      apiKey.trim(),
    )}&q=${encodeURIComponent(place)}`;
  }
  return `https://maps.google.com/maps?q=${encodeURIComponent(place)}&z=15&output=embed`;
}

export function chamberMapLink(query: string) {
  const place = query.trim();
  if (!place) return '';
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;
}
