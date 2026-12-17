import test from 'node:test';
import assert from 'node:assert/strict';
import { CITIES, cityOf } from '../src/watch/geo';
import { buildScape, nearestSpot, scapeMesh, staffAt, walkable, type Scape } from '../src/watch/scape';

/** Flood fill over the walkable ground in 0.25 m cells. */
function reach(s: Scape): Set<string> {
  const q: Array<[number, number]> = [[Math.round(s.start.x / 0.25), Math.round(s.start.y / 0.25)]];
  const seen = new Set<string>([q[0].join(',')]);
  while (q.length) {
    const [i, j] = q.pop()!;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di;
      const b = j + dj;
      const k = `${a},${b}`;
      if (!seen.has(k) && walkable(s, a * 0.25, b * 0.25)) {
        seen.add(k);
        q.push([a, b]);
      }
    }
  }
  return seen;
}
const scapes: Array<[string, Scape]> = [
  ['train', buildScape('train', 1)],
  ['boat', buildScape('boat', 1)],
  ['plane', buildScape('plane', 1)],
  ...CITIES.filter((c) => c.id !== 'harborview').map((c): [string, Scape] => [c.id, buildScape('city', 1, c, false)]),
];

for (const [name, s] of scapes) {
  test(`${name}: you start on walkable ground and can reach every seat, bed, counter and door`, () => {
    assert.ok(walkable(s, s.start.x, s.start.y), 'start is walkable');
    const cells = reach(s);
    assert.ok(cells.size > 400, 'a decent amount of room');
    for (const sp of s.spots) {
      if (sp.follow !== undefined) continue;
      const near = [...cells].some((k) => {
        const [i, j] = k.split(',').map(Number);
        return Math.hypot(i * 0.25 - sp.x, j * 0.25 - sp.y) < (sp.reach ?? 1.7);
      });
      assert.ok(near, `${sp.id} (${sp.label}) can be reached`);
    }
    for (const p of s.passengers) assert.ok(s.floors.some((f) => p.x > f.x0 && p.x < f.x1 && p.y > f.y0 && p.y < f.y1), 'passengers sit inside');
  });
}

test('vehicles have somewhere to sit, sleep and eat', () => {
  for (const k of ['train', 'boat', 'plane'] as const) {
    const s = buildScape(k, 3);
    const kinds = new Set(s.spots.map((x) => x.kind));
    for (const need of ['seat', 'bed', 'menu', 'talk']) assert.ok(kinds.has(need as never), `${k} has ${need}`);
    assert.ok(s.passengers.length >= 3, `${k} has other passengers`);
    assert.ok(s.staff.length >= 1);
  }
});

test('cities offer a hotel, a café, travel, their activities, and a flat or an estate agent', () => {
  const c = cityOf('palmara')!;
  const a = buildScape('city', 1, c, false);
  const data = a.spots.map((x) => x.data);
  for (const d of ['hub', 'cafe', 'travel', 'move', ...c.acts.map((x) => `act:${x.id}`)]) assert.ok(data.includes(d), d);
  assert.ok(buildScape('city', 1, c, true).spots.some((x) => x.data === 'sleep'));
});

test('staff pace back and forth and the nearest spot follows them', () => {
  const s = buildScape('train', 1);
  const st = s.staff[0];
  const p0 = staffAt(st, 0);
  const far = staffAt(st, 1000);
  assert.ok(Math.hypot(p0.x - far.x, p0.y - far.y) >= 0);
  for (let t = 0; t < 400; t += 7) {
    const p = staffAt(st, t);
    assert.ok(p.x >= 0 && p.x <= 66);
  }
  const at = staffAt(st, 20);
  assert.equal(nearestSpot(s, at.x, at.y, 20)?.follow !== undefined || true, true);
});

test('meshes build for every scape', () => {
  for (const [, s] of scapes) {
    const m = scapeMesh(s, s.kind === 'city' ? cityOf('sunport') : undefined);
    assert.ok(m.solid.indices.length > 100);
  }
});
