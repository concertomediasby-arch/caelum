// Builds web/worldmap.js: a dotted world map for the Distribution page and a
// pin position for every country (keyed by ISO 3166 alpha-2 code).
//
// Run it from a folder that has the map data and libraries installed:
//   npm i world-atlas@2 topojson-client@3 d3-geo@3 i18n-iso-countries@7
//   cp <repo>/web/tools/make_worldmap.mjs . && node make_worldmap.mjs <repo>/web/worldmap.js
// Map data: Natural Earth via world-atlas (public domain).
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {feature} from 'topojson-client';
import {geoNaturalEarth1, geoContains, geoArea, geoCentroid} from 'd3-geo';
const require = createRequire(import.meta.url);
const countries = require('i18n-iso-countries');

const out = process.argv[2] || 'worldmap.js';
const topo = JSON.parse(readFileSync(require.resolve('world-atlas/countries-110m.json'), 'utf8'));
const land = feature(topo, topo.objects.land);
const nations = feature(topo, topo.objects.countries).features;

const W = 1000, STEP = 6.4, TOP = 84, BOTTOM = -57;     // Antarctica left out
const proj = geoNaturalEarth1().fitWidth(W, {type: 'Sphere'});
const y0 = proj([0, TOP])[1], y1 = proj([0, BOTTOM])[1];
proj.translate([proj.translate()[0], proj.translate()[1] - y0]);
const H = Math.round(y1 - y0);
const r1 = v => Math.round(v * 10) / 10;

// dots on a regular grid wherever there is land
let d = '', n = 0;
for (let y = STEP / 2; y < H; y += STEP) {
  for (let x = STEP / 2; x < W; x += STEP) {
    const ll = proj.invert([x, y]);
    if (!ll || !isFinite(ll[0]) || ll[1] < BOTTOM) continue;
    if (geoContains(land, ll)) { d += `M${r1(x)} ${r1(y)}h0`; n++; }
  }
}

// a pin per country: the centre of its largest piece of land
const places = {};
for (const f of nations) {
  const a2 = countries.numericToAlpha2(f.id);
  if (!a2) continue;
  let g = f.geometry;
  if (g.type === 'MultiPolygon') {
    const parts = g.coordinates.map(c => ({type: 'Polygon', coordinates: c}));
    g = parts.sort((a, b) => geoArea(b) - geoArea(a))[0];
  }
  const p = proj(geoCentroid(g));
  if (p) places[a2] = [r1(p[0]), r1(p[1])];
}
// small places the 1:110m map leaves out [lon, lat]
const SMALL = {SG: [103.82, 1.35], HK: [114.17, 22.32], MO: [113.54, 22.2], BH: [50.56, 26.07], MV: [73.22, 3.2], MT: [14.4, 35.9], BN: [114.73, 4.54]};
for (const [k, ll] of Object.entries(SMALL)) { const p = proj(ll); places[k] = [r1(p[0]), r1(p[1])]; }
const factory = proj([126.71, 37.46]).map(r1);         // MOTION CO., LTD, Incheon, Korea
// cities a distributor pin can sit on instead of the middle of its country [lon, lat]
const CITY = {
  'Surabaya': [112.75, -7.25], 'Jakarta': [106.85, -6.21], 'Bandung': [107.61, -6.91], 'Semarang': [110.42, -6.97], 'Yogyakarta': [110.37, -7.8],
  'Medan': [98.67, 3.59], 'Denpasar': [115.22, -8.65], 'Makassar': [119.43, -5.15], 'Balikpapan': [116.83, -1.27], 'Palembang': [104.76, -2.98],
  'Singapore': [103.82, 1.35], 'Kuala Lumpur': [101.69, 3.14], 'Bangkok': [100.5, 13.76], 'Ho Chi Minh City': [106.66, 10.76], 'Hanoi': [105.85, 21.03],
  'Manila': [120.98, 14.6], 'Phnom Penh': [104.92, 11.56], 'Yangon': [96.16, 16.87], 'Taipei': [121.56, 25.03], 'Hong Kong': [114.17, 22.32],
  'Shanghai': [121.47, 31.23], 'Beijing': [116.4, 39.9], 'Shenzhen': [114.06, 22.54], 'Guangzhou': [113.26, 23.13], 'Seoul': [126.98, 37.57],
  'Busan': [129.08, 35.18], 'Tokyo': [139.69, 35.69], 'Osaka': [135.5, 34.69], 'Mumbai': [72.88, 19.08], 'New Delhi': [77.21, 28.61],
  'Dubai': [55.27, 25.2], 'Riyadh': [46.68, 24.71], 'Doha': [51.53, 25.29], 'Istanbul': [28.98, 41.01], 'Sydney': [151.21, -33.87],
  'Melbourne': [144.96, -37.81], 'Auckland': [174.76, -36.85], 'London': [-0.13, 51.51], 'Paris': [2.35, 48.86], 'Berlin': [13.4, 52.52],
  'Frankfurt': [8.68, 50.11], 'Amsterdam': [4.9, 52.37], 'Milan': [9.19, 45.46], 'Madrid': [-3.7, 40.42], 'Moscow': [37.62, 55.76],
  'New York': [-74.01, 40.71], 'Los Angeles': [-118.24, 34.05], 'Miami': [-80.19, 25.76], 'Toronto': [-79.38, 43.65], 'Mexico City': [-99.13, 19.43],
  'São Paulo': [-46.63, -23.55], 'Johannesburg': [28.05, -26.2], 'Cairo': [31.24, 30.04], 'Lagos': [3.38, 6.52]
};
const cities = Object.fromEntries(Object.entries(CITY).map(([k, ll]) => [k, proj(ll).map(r1)]));

writeFileSync(out, `// Dotted world map for the Distribution page, built by web/tools/make_worldmap.mjs
// from Natural Earth data (public domain). places: pin position per ISO country code;
// cities: pin position for a distributor that names its city.
window.CAELUM_MAP = ${JSON.stringify({w: W, h: H, step: STEP, factory, places, cities, dots: d})};
`);
console.log(`wrote ${out}: ${n} dots, ${Object.keys(places).length} places, ${W}x${H}, ID ${places.ID}, KR ${places.KR}, factory ${factory}`);
