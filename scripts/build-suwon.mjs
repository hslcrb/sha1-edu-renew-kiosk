// Run with node scripts/build-suwon.mjs ../thehanbom after installing both repos' dependencies.
// Use the upstream DEM and building replacement rules, including the corrected train grades.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ShapeUtils, Vector2 } from 'three';

const root = resolve(process.argv[2] || '../thehanbom');
const source = name => import(pathToFileURL(resolve(root, name + '.js')).href);
const asset = name => readFileSync(resolve(root, 'public', name));
const { elevation } = await source('city');
const { flattenLakes } = await source('water');
const { school, local, replaced, palaceFootprint } = await source('places');
const { starfieldClear } = await source('starfield');
const replaces = [replaced, palaceFootprint];
for (const [module, landmark] of Object.entries({
    'hwaseo-stop': 'hwaseoStop', cityhall: 'cityHall', gwonseon: 'gwonseon',
    station: 'station', hwaseo: 'hwaseo', tapdong: 'tapdong', fortress: 'fortress', starfield: 'starfield',
})) replaces.push((await source(module))[landmark + 'Footprint']);
const height = elevation(flattenLakes(new Int16Array(Uint8Array.from(asset('heights.bin')).buffer)));
const datum = height(school.x, school.z);
const cells = new Map();
const stats = { source: 0, replaced: 0, buildings: 0, near: 0, points: 0, triangles: 0 };

for (const filename of ['suwon.json', 'infill.json']) {
    for (const path of JSON.parse(asset(filename))) {
        const [h, x, z] = path;
        if (!(h > 0)) continue;
        stats.source++;
        if (replaces.some(test => test(path)) || (filename === 'infill.json' && starfieldClear(x, z))) {
            stats.replaced++;
            continue;
        }
        const [east, south] = local(x, z);
        const id = Math.floor(east / 1750) + 100 * Math.floor(south / 1750);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(path);
    }
}

// SWB1. x,z stay on the source metre grid. Vertical values are decimetres
// relative to the flattened school datum. Store short edge deltas as two bytes.
const bin = Buffer.alloc(4 * 1024 * 1024);
let cursor = 0;
function u8(v) { cursor = bin.writeUInt8(v, cursor); }
function i16(v) { cursor = bin.writeInt16LE(v, cursor); }
bin.write('SWB1'); cursor = 4;
cursor = bin.writeFloatLE(school.angle, cursor);
i16(school.x); i16(school.z); i16(cells.size);
for (const paths of cells.values()) {
    const offset = cursor;
    cursor += 12;
    let count = 0, vertices = 0, indices = 0;
    for (const path of paths) {
        const [h, x, z] = path;
        const distance = Math.hypot(x - school.x, z - school.z);
        const anchor = height(x, z);
        const roof = anchor + h - datum;
        let floor = anchor;
        const ring = [];
        for (let i = 1; i < path.length - 2; i += 2) {
            const p = new Vector2(path[i], path[i + 1]);
            if (!ring.at(-1)?.equals(p)) ring.push(p);
            floor = Math.min(floor, height(p.x, p.y));
        }
        if (ring.at(-1)?.equals(ring[0])) ring.pop();
        if (ring.length < 3) continue;
        // Counterclockwise in X,Z gives the outward wall normal (dz, 0, -dx).
        if (ShapeUtils.isClockWise(ring)) ring.splice(1, ring.length - 1, ...ring.slice(1).reverse());
        const walls = [];
        const full = distance < 1600;
        for (let i = 0; i < ring.length; i++) {
            const a = ring[i], b = ring[(i + 1) % ring.length];
            const dx = b.x - a.x, dz = b.y - a.y;
            // Faces hidden from every point in the 100 m camera envelope can
            // never contribute. Preserve the measured edges, including distant towers.
            if (full || (school.x - a.x) * dz - (school.z - a.y) * dx > -100 * Math.hypot(dx, dz)) walls.push(i);
        }
        const top = full || (roof < 40 && distance < 3200) ? ShapeUtils.triangulateShape(ring, []) : [];
        const n = ring.length;
        u8(n); u8(walls.length); u8(top.length);
        i16(x); i16(z); i16(Math.round((floor - datum - 3) * 10)); i16(Math.round(roof * 10));
        for (let i = 1; i < n; i++) {
            const dx = ring[i].x - ring[i - 1].x, dz = ring[i].y - ring[i - 1].y;
            if (Math.max(Math.abs(dx), Math.abs(dz)) <= 127) {
                u8(dx + 127); u8(dz + 127);
            } else {
                u8(255); i16(dx); i16(dz);
            }
        }
        for (const i of walls) u8(i);
        for (const [a, b, c] of top) { u8(a); u8(c); u8(b); }
        vertices += 4 * walls.length + (top.length ? n : 0);
        indices += 6 * walls.length + 3 * top.length;
        count++;
        stats.points += n;
        if (distance <= 800) stats.near++;
    }
    bin.writeUInt32LE(count, offset);
    bin.writeUInt32LE(vertices, offset + 4);
    bin.writeUInt32LE(indices, offset + 8);
    stats.buildings += count;
    stats.triangles += indices / 3;
}
console.log({ ...stats, cells: cells.size, datum, bytes: cursor });
writeFileSync('site/assets/winter/suwon-buildings.bin', bin.subarray(0, cursor));
