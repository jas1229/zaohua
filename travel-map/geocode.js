// Place lookup through OpenStreetMap's public Nominatim service. Its usage policy
// allows light, user-triggered use: one request a second, no search-as-you-type.
const endpoint = 'https://nominatim.openstreetmap.org/';
let last = 0;

async function request(path, params) {
  const wait = last + 1100 - Date.now();
  if (wait > 0) await new Promise(done => setTimeout(done, wait));
  last = Date.now();
  const url = new URL(path, endpoint);
  for (const [key, value] of Object.entries({ ...params, format: 'jsonv2', addressdetails: 1, 'accept-language': 'zh-CN,zh,en' }))
    url.searchParams.set(key, String(value));
  const response = await fetch(url);
  if (!response.ok) throw Error('地名服务暂时不可用');
  return response.json();
}

const pick = (...values) => values.find(value => typeof value === 'string' && value.trim())?.trim();

function describe(result) {
  const address = result.address ?? {};
  const lon = Number(result.lon), lat = Number(result.lat);
  if (![lon, lat].every(Number.isFinite)) return null;
  const name = pick(result.name, address.city, address.town, address.village, address.county, address.state,
    result.display_name?.split(',')[0]);
  const detail = (result.display_name ?? '').split(',').map(part => part.trim()).filter(part => part && part !== name).slice(0, 3).join('，');
  return { name: (name ?? '').slice(0, 40), region: (pick(address.country) ?? '').slice(0, 24), detail,
    coords: [+lon.toFixed(2), +lat.toFixed(2)] };
}

export async function searchPlaces(query) {
  const results = await request('search', { q: query, limit: 5 });
  return (Array.isArray(results) ? results : []).map(describe).filter(Boolean);
}

// City-level name for a spot, or null over open sea.
export async function nameAt([lon, lat]) {
  const result = await request('reverse', { lat, lon, zoom: 10 });
  return result?.error ? null : describe(result);
}
