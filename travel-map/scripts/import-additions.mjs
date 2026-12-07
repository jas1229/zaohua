// Fold places and trips added on the page (saved inside an exported 旅行地图.html)
// into data/destinations.json and data/trips.json.
// Usage: node scripts/import-additions.mjs <旅行地图.html>
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { cleanAdditions } from '../map-state.js';

const root = resolve(import.meta.dirname, '..');
const json = async path => JSON.parse(await readFile(resolve(root, path), 'utf8'));
const write = (path, value) => writeFile(resolve(root, path), JSON.stringify(value, null, 2) + '\n');

try {
  if (process.argv.length !== 3) throw Error('用法：node scripts/import-additions.mjs <导出的旅行地图.html>');
  const html = await readFile(process.argv[2], 'utf8');
  const match = html.match(/<script id="travel-state" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) throw Error('这个文件里没有找到地图数据，请确认是「保存地图」导出的文件。');
  const state = JSON.parse(match[1]);

  const catalog = await json('data/destinations.json');
  const trips = await json('data/trips.json');
  const additions = cleanAdditions(state.additions, catalog.map(place => place.id));
  const known = new Set(trips.map(trip => trip.id));
  const newTrips = additions.trips.filter(trip => !known.has(trip.id));
  const used = new Set(newTrips.flatMap(trip => trip.places));
  const newPlaces = additions.destinations.filter(place => used.has(place.id));

  await write('data/destinations.json', [...catalog, ...newPlaces]);
  await write('data/trips.json', [...trips, ...newTrips]);
  console.log('导入：' + newPlaces.length + ' 个新地点，' + newTrips.length + ' 趟旅行');
  for (const trip of newTrips) console.log('  ' + trip.year + '-' + trip.month + ' ' + trip.places.join('、') + (trip.friends ? '（' + trip.friends.join('、') + '）' : ''));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
