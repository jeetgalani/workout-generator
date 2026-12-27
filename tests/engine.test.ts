import { existsSync } from 'node:fs';
import svgpath from 'svgpath';
import { describe as suite, expect, it } from 'vitest';
import { GROUP_IDS, MUSCLE_IDS, MUSCLES, type GroupId, type MuscleId } from '../src/muscles';
import { EXERCISES, KINDS, MOVES, PATTERNS, REELS, type PatternId } from '../src/exercises';
import { arrange, describe as title, generate, restore, MAX_CREDITS, MAX_SETS, nearBestPlans, swap, swapsFor, targetsFor, type Request, type Workout } from '../src/engine';
import { AREA_IDS, family, MOBILITY, reaches, videoFor, type AreaId } from '../src/mobility';
import body from '../src/body.json';
import stills from '../src/stills.json';

const creditsOf = (items: { exercise: { pattern: PatternId }; sets: number }[]) => {
  const c: Record<string, number> = {};
  for (const i of items) for (const [m, v] of Object.entries(PATTERNS[i.exercise.pattern].credit)) c[m] = (c[m] ?? 0) + v * i.sets;
  return c;
};
const heavy = (i: Workout['items'][0]) => KINDS[PATTERNS[i.exercise.pattern].kind].tier === 0;
/** Fewest same-group neighbours possible after the heavy lifts, by counting. */
function fewestNeighbours(w: Workout) {
  const rest = w.items.filter((i) => !heavy(i)), counts: Record<string, number> = {};
  for (const i of rest) counts[i.group] = (counts[i.group] ?? 0) + 1;
  const most = Math.max(0, ...Object.values(counts));
  const tied = w.items.filter(heavy).at(-1)?.group;
  const base = Math.max(0, most - (rest.length - most) - 1);
  return tied && counts[tied] === most && most > rest.length - most ? base + 1 : base;
}
function checkOrder(w: Workout) {
  const lastHeavy = w.items.findLastIndex(heavy);
  expect(w.items.slice(0, lastHeavy + 1).every(heavy), 'heavy lifts come first').toBe(true);
  let same = 0;
  for (let i = Math.max(1, lastHeavy + 1); i < w.items.length; i++) if (w.items[i].group === w.items[i - 1].group) same++;
  expect(same, 'no avoidable back-to-back work: ' + w.items.map((i) => i.group + (heavy(i) ? '*' : '')).join()).toBeLessThanOrEqual(fewestNeighbours(w));
}
function checkWorkout(w: Workout) {
  checkOrder(w);
  expect(w.items.some((i) => i.exercise.manual), 'advanced exercises are never automatic').toBe(false);
  const c = creditsOf(w.items);
  const met = (items: Workout['items']) => {
    const x = creditsOf(items);
    return Object.entries(w.need.credits).every(([m, t]) => (x[m] ?? 0) >= t)
      && Object.entries(w.need.direct).every(([m, n]) => items.reduce((s, i) => s + (PATTERNS[i.exercise.pattern].credit[m as MuscleId] === 1 ? i.sets : 0), 0) >= n);
  };
  expect(met(w.items), 'every requested muscle reaches its target').toBe(true);
  expect(Math.max(...Object.values(c))).toBeLessThanOrEqual(MAX_CREDITS);
  expect(w.totalSets).toBeLessThanOrEqual(MAX_SETS);
  expect(new Set(w.items.map((i) => i.exercise.pattern)).size).toBe(w.items.length);
  for (const i of w.items) {
    expect(met(w.items.filter((x) => x !== i)), `${i.exercise.id} is needed`).toBe(false);
    if (i.sets > 2) expect(met(w.items.map((x) => (x === i ? { ...x, sets: x.sets - 1 } : x))), `${i.exercise.id} has no spare set`).toBe(false);
  }
}
function run(req: Request, history: string[][] = []) {
  const r = generate(req, history);
  if (r.ok) checkWorkout(r.workout);
  else { expect(r.split.length).toBeGreaterThan(1); for (const d of r.split) { const x = generate(d); expect(x.ok).toBe(true); if (x.ok) checkWorkout(x.workout); }
    expect(r.split.flatMap((d) => d.groups).sort()).toEqual([...req.groups].sort()); expect(r.split.flatMap((d) => d.muscles).sort()).toEqual([...req.muscles].sort()); }
  return r;
}

suite('exercise data', () => {
  it('has a picture pair (or one still for holds) for every exercise', () => {
    for (const e of [...EXERCISES, ...MOVES]) {
      if (!e.pic) { expect(REELS[e.id]?.length, `${e.id} has a reel instead`).toBeGreaterThan(0); continue; }
      for (const n of stills.includes(e.pic) ? [1] : [1, 2]) expect(existsSync(`public/exercises/${e.pic}-${n}.webp`), e.id).toBe(true);
    }
    const all = [...EXERCISES, ...MOVES];
    expect(new Set(all.map((e) => e.id)).size).toBe(all.length);
    expect(all.filter((e, i) => all.findIndex((x) => x.name === e.name) !== i).map((e) => e.name)).toEqual([]);
  });
  it('trains every muscle directly', () => {
    for (const m of MUSCLE_IDS) expect(Object.values(PATTERNS).some((p) => p.credit[m] === 1), m).toBe(true);
  });
});

suite('body map', () => {
  it('shows every muscle, with the right side mirroring the left', () => {
    const middle = { front: 363.5, back: 1082.5 }, seen = new Set<string>();
    for (const view of ['front', 'back'] as const) for (const m of MUSCLE_IDS) {
      const boxes = body[view].parts.filter((p) => p.m === m).map((p) => {
        const xs: number[] = [], ys: number[] = [];
        svgpath(p.d).unarc().abs().iterate((seg) => { seg.slice(1).forEach((v, i) => (i % 2 ? ys : xs).push(Number(v))); });
        return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
      });
      if (boxes.length) seen.add(m);
      for (const b of boxes) expect(boxes.some((o) => Math.abs(o.x - (2 * middle[view] - b.x)) < 8 && Math.abs(o.y - b.y) < 8), `${view} ${m} is mirrored`).toBe(true);
    }
    expect([...seen].sort()).toEqual([...MUSCLE_IDS].sort());
  });
});

suite('workouts', () => {
  it.each(MUSCLE_IDS)('works for %s alone', (m) => { expect(run({ groups: [], muscles: [m] }).ok).toBe(true); });
  it.each(GROUP_IDS)('works for the whole %s group, alone and with each focus', (g) => {
    expect(run({ groups: [g], muscles: [] }).ok).toBe(true);
    for (const m of MUSCLE_IDS.filter((x) => MUSCLES[x].group === g)) {
      const r = run({ groups: [g], muscles: [m] });
      if (r.ok) expect(r.workout.credits[m]!).toBeGreaterThanOrEqual(r.workout.trimmed ? 3.75 : Math.min(5, targetsFor({ groups: [], muscles: [m] }).credits[m]!));
    }
  });
  it('gives every major muscle in a group direct work', () => {
    const r = run({ groups: ['back'], muscles: [] }); if (!r.ok) throw new Error('no plan');
    expect(r.workout.need.direct).toMatchObject({ lats: 2, upper_back: 2 });
  });
  it('answers an impossible request quickly', () => {
    const t = performance.now(); expect(generate({ groups: [...GROUP_IDS], muscles: [] }).ok).toBe(false);
    expect(performance.now() - t).toBeLessThan(2500);
  });
  it('works for every pair of groups', () => {
    for (const a of GROUP_IDS) for (const b of GROUP_IDS) if (a < b) run({ groups: [a, b], muscles: [] });
  }, 120000);
  it('works for 150 random mixes, including everything at once', () => {
    let s = 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    run({ groups: [...GROUP_IDS], muscles: [] });
    for (let i = 0; i < 150; i++) {
      const groups = GROUP_IDS.filter(() => r() < 0.25) as GroupId[], muscles = MUSCLE_IDS.filter(() => r() < 0.08) as MuscleId[];
      if (groups.length + muscles.length) run({ groups, muscles });
    }
  }, 240000);
});

suite('order', () => {
  it('starts with a heavy lift for every big muscle group, alone or paired', () => {
    const areas: Partial<Record<GroupId, MuscleId[]>> = { chest: ['chest_upper', 'chest_mid', 'chest_lower'], back: ['lats', 'upper_back'], shoulders: ['delt_front'], legs: ['quads'], glutes: ['glute_max'] };
    for (const a of Object.keys(areas) as GroupId[]) for (const b of GROUP_IDS) {
      const r = run({ groups: [...new Set([a, b])], muscles: [] }); if (!r.ok) continue;
      expect(heavy(r.workout.items[0]), `${a}+${b}`).toBe(true);
      for (const g of new Set([a, b])) if (areas[g]) expect(r.workout.items.some((i) => heavy(i) && areas[g]!.some((m) => PATTERNS[i.exercise.pattern].credit[m] === 1)), `${a}+${b}: heavy ${g}`).toBe(true);
    }
  }, 60000);
  it('alternates muscle groups after the heavy lifts', () => {
    const r = run({ groups: ['chest', 'back', 'biceps', 'triceps'], muscles: [] });
    const w = r.ok ? r.workout : null;
    if (w) expect(w.items.length).toBeGreaterThan(4);
  });
  it('does not depend on the order it is given', () => {
    const r = run({ groups: ['shoulders', 'biceps'], muscles: [] }); if (!r.ok) throw new Error('no plan');
    const ids = (x: { exercise: { id: string } }[]) => x.map((i) => i.exercise.id).join();
    expect(ids(arrange([...r.workout.items].reverse()))).toBe(ids(arrange(r.workout.items)));
  });
});

suite('consistent but varied', () => {
  it('core days draw on a wide range of exercises, including the added ones', () => {
    const seen = new Set<string>(); let history: string[][] = [];
    for (let i = 0; i < 60; i++) {
      const r = run({ groups: ['core'], muscles: [] }, history); if (!r.ok) throw new Error('no plan');
      const ids = r.workout.items.map((x) => x.exercise.id);
      history = [ids, ...history].slice(0, 8); ids.forEach((x) => seen.add(x));
    }
    expect(seen.size).toBeGreaterThanOrEqual(30);
    expect(seen.has('suitcase-carry') && seen.has('weighted-sit-up')).toBe(true);
  });
  it.each(GROUP_IDS)('%s: ten runs keep the same quality and change the exercises', (g) => {
    const history: string[][] = [], sets: number[] = [], seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const r = run({ groups: [g], muscles: [] }, history); if (!r.ok) throw new Error('no plan');
      const ids = r.workout.items.map((x) => x.exercise.id).sort();
      if (history[0]) expect(ids.join()).not.toBe(history[0].join());
      history.unshift(ids); sets.push(r.workout.totalSets); seen.add(ids.join());
    }
    expect(Math.max(...sets) - Math.min(...sets)).toBeLessThanOrEqual(1);
    expect(seen.size).toBeGreaterThanOrEqual(6);
  });
  it('a much longer search barely improves on the plans it uses', () => {
    const size = (p: object) => Object.values(p).reduce((a: number, b) => a + (b as number), 0);
    for (const g of [['chest', 'triceps'], ['legs'], ['back', 'biceps'], ['shoulders']] as GroupId[][]) {
      const t = targetsFor({ groups: g, muscles: [] });
      expect(size(nearBestPlans(t)[0]) - size(nearBestPlans(t, 8000)[0])).toBeLessThanOrEqual(1);
    }
  }, 120000);
  it('every swap keeps the workout valid', () => {
    const r = run({ groups: ['chest', 'triceps'], muscles: ['chest_upper'] }); if (!r.ok) throw new Error('no plan');
    for (const i of r.workout.items) for (const e of swapsFor(r.workout, i.exercise.id)) {
      const w = swap(r.workout, i.exercise.id, e.id), c = creditsOf(w.items);
      for (const [m, t] of Object.entries(w.need.credits)) expect(c[m] ?? 0).toBeGreaterThanOrEqual(t);
    }
  });
});

suite('mobility', () => {
  const routine = (mobility: AreaId[], history: string[][] = []) => {
    const r = generate({ groups: [], muscles: [], mobility }, history); if (!r.ok) throw new Error('no routine');
    return r.workout.mobility;
  };
  const check = (areas: AreaId[], moves: ReturnType<typeof routine>) => {
    for (const a of areas) expect(moves.some((m) => reaches(m, a)), `${areas}: covers ${a}`).toBe(true);
    for (const m of moves) expect(areas.some((a) => reaches(m, a)), `${m.id} is relevant`).toBe(true);
    expect(new Set(moves.map(family)).size, 'no near-duplicates').toBe(moves.length);
    const kinds = moves.map((m) => m.role === 'warm');
    expect(kinds.lastIndexOf(true), 'drills come before holds').toBeLessThan(kinds.includes(false) ? kinds.indexOf(false) : moves.length);
    expect(kinds.includes(false) && kinds.includes(true), 'mixes drills and holds').toBe(true);
  };
  it.each(AREA_IDS)('%s: ten routines are complete and change', (a) => {
    let history: string[][] = [];
    for (let i = 0; i < 10; i++) {
      const moves = routine([a], history), ids = moves.map((m) => m.id).sort();
      check([a], moves); expect(moves.length).toBe(5);
      if (history[0]) expect(ids.join()).not.toBe(history[0].join());
      history = [ids, ...history].slice(0, 8);
    }
  });
  it('covers every area in any mix, up to the full body', () => {
    for (let n = 1; n < 1 << AREA_IDS.length; n++) {
      const areas = AREA_IDS.filter((_, i) => n & (1 << i)); check(areas, routine(areas));
    }
    for (let i = 0; i < 300; i++) expect(routine([...AREA_IDS]).length).toBe(10);
    for (let i = 0; i < 300; i++) check([...AREA_IDS], routine([...AREA_IDS]));
  }, 60000);
  it('adds to a workout without repeating moves or changing the lifting', () => {
    for (let i = 0; i < 20; i++) {
      const r = run({ groups: ['legs'], muscles: [], mobility: ['hip_flexors', 'hamstrings'] }); if (!r.ok) throw new Error('no plan');
      const all = [...r.workout.warmup, ...r.workout.stretches, ...r.workout.mobility].map((m) => m.id);
      expect(r.workout.mobility.length).toBe(6); expect(new Set(all).size).toBe(all.length);
    }
  });
  it('is kept on every day of a split and in a restored workout', () => {
    const s = generate({ groups: [...GROUP_IDS], muscles: [], mobility: ['chest'] }); if (s.ok) throw new Error('expected a split');
    expect(s.split.every((d) => d.mobility?.join() === 'chest')).toBe(true);
    const req = { groups: [], muscles: [], mobility: ['quads'] as AreaId[] }, moves = routine(['quads']);
    expect(restore(req, [], [], moves.map((m) => m.id))?.mobility).toEqual(moves);
    expect(restore(req, [], [], ['gone'])).toBeNull();
  });
  it('includes balance work, one single-leg balance at most', () => {
    const balance = ['supported-single-leg-stand', 'single-leg-balance-foot-on-stool', 'single-leg-balance-with-knee-drive', 'ankle-stabilisation'];
    const seen = new Set<string>(); let history: string[][] = [];
    for (let i = 0; i < 60; i++) for (const a of ['glutes', 'hip_flexors', 'ankles'] as AreaId[]) {
      const moves = routine([a], history), ids = moves.map((m) => m.id);
      check([a], moves); history = [ids, ...history].slice(0, 8); ids.forEach((x) => seen.add(x));
      expect(ids.filter((x) => balance.slice(0, 3).includes(x)).length).toBeLessThanOrEqual(1);
      expect(moves.some((m) => m.role === 'cool'), 'still has a stretch').toBe(true);
    }
    expect(balance.filter((x) => !seen.has(x))).toEqual([]);
    for (let i = 0; i < 200; i++) expect(routine([...AREA_IDS]).some((m) => balance.includes(m.id)), 'full body has balance').toBe(true);
  });
  it('names routines clearly', () => {
    expect(title({ groups: [], muscles: [], mobility: ['quads', 'chest'] })).toBe('Mobility for chest and quads');
    expect(title({ groups: ['back'], muscles: [], mobility: [...AREA_IDS] })).toBe('Back, plus full-body mobility');
  });
  it('has a video or a reel link for every move', () => {
    for (const m of MOBILITY) expect(REELS[m.id]?.length, m.id).toBeGreaterThan(0);
    for (const m of MOBILITY) if (videoFor(m.id)) expect(videoFor(m.id)!.embed).toMatch(/^https:\/\/www\.instagram\.com\/(reel|p)\/[\w-]+\/embed\/$/);
    expect(MOBILITY.filter((m) => videoFor(m.id)).length).toBeGreaterThan(MOBILITY.length / 2);
  });
});
