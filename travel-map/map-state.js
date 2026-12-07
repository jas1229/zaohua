// Places and trips added from the page itself, on top of data/destinations.json and data/trips.json.
// On the website they live in this browser; in a saved single-file map they travel inside the file.
const browser = typeof document !== 'undefined';
const stateNode = browser ? document.querySelector('#travel-state') : null;
export const portableState = stateNode ? JSON.parse(stateNode.textContent) : null;

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const text = (value, max) => typeof value === 'string' && value.trim() && value.trim().length <= max ? value.trim() : null;
export const emptyAdditions = () => ({ destinations: [], trips: [] });

// Keep only well-formed entries: additions may come from a file a friend edited.
export function cleanAdditions(raw, knownPlaceIds = []) {
  const result = emptyAdditions();
  if (!raw || typeof raw !== 'object') return result;
  const ids = new Set(knownPlaceIds);
  for (const place of Array.isArray(raw.destinations) ? raw.destinations : []) {
    const name = text(place?.name, 40), region = text(place?.region, 24);
    const [lon, lat] = Array.isArray(place?.coords) ? place.coords : [];
    if (!slug.test(place?.id ?? '') || ids.has(place.id) || !name || !region) continue;
    if (![lon, lat].every(Number.isFinite) || Math.abs(lon) > 180 || Math.abs(lat) > 90) continue;
    ids.add(place.id);
    result.destinations.push({ id: place.id, name, region, coords: [+lon.toFixed(2), +lat.toFixed(2)], items: [] });
  }
  const tripIds = new Set();
  for (const trip of Array.isArray(raw.trips) ? raw.trips : []) {
    if (!slug.test(trip?.id ?? '') || tripIds.has(trip.id)) continue;
    if (!Number.isInteger(trip.year) || trip.year < 1 || trip.year > 9999) continue;
    if (!Number.isInteger(trip.month) || trip.month < 1 || trip.month > 12) continue;
    const places = Array.isArray(trip.places) ? [...new Set(trip.places)] : [];
    if (!places.length || !places.every(id => ids.has(id))) continue;
    const friends = [...new Set((Array.isArray(trip.friends) ? trip.friends : []).map(name => text(name, 24)).filter(Boolean))];
    tripIds.add(trip.id);
    result.trips.push({ id: trip.id, year: trip.year, month: trip.month, places, ...(friends.length ? { friends } : {}) });
  }
  return result;
}

const storageKey = () => 'travel-map.additions:' + location.pathname.replace(/[^/]*$/, '');

export function readAdditions(knownPlaceIds) {
  let raw = null;
  if (portableState) raw = portableState.additions;
  else if (browser) {
    try { raw = JSON.parse(localStorage.getItem(storageKey())); } catch { /* Start empty. */ }
  }
  return cleanAdditions(raw, knownPlaceIds);
}

// Browser copy only; a single-file map rewrites itself (see portable-map.js).
export function storeAdditions(additions) {
  localStorage.setItem(storageKey(), JSON.stringify(additions));
}
