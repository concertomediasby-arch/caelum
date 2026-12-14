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

writeFileSync(out, `// Dotted world map for the Distribution page, built by web/tools/make_worldmap.mjs
// from Natural Earth data (public domain). places: pin position per ISO country code.
window.CAELUM_MAP = ${JSON.stringify({w: W, h: H, step: STEP, factory, places, dots: d})};
`);
console.log(`wrote ${out}: ${n} dots, ${Object.keys(places).length} places, ${W}x${H}, ID ${places.ID}, KR ${places.KR}, factory ${factory}`);
