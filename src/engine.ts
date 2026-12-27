import { GROUP_IDS, GROUPS, MUSCLES, MUSCLE_IDS, musclesIn, type GroupId, type MuscleId } from './muscles';
import { AREA_IDS, AREAS as MOBILITY_AREAS, MOBILITY, pickMobility, type AreaId } from './mobility';
import { EXERCISE, KINDS, MOVES, PATTERNS, PATTERN_IDS, exercisesIn, type Exercise, type Move, type PatternId } from './exercises';

export const MAX_SETS = 20; // about an hour
export const MAX_CREDITS = 11; // extra work past this adds little in one session
const MIN_SETS_EACH = 2;
const MAX_SETS_EACH = 4;
const NAMED_TARGET = 5;
/** Plans within 5% of the best, or close to it for short workouts, count as equally good. */
const NEAR_BEST = 0.05, NEAR_SETS = 1.7;

export interface Request { groups: GroupId[]; muscles: MuscleId[]; mobility?: AreaId[] }
export type Credits = Partial<Record<MuscleId, number>>;
type PatternPlan = Partial<Record<PatternId, number>>;
/** What a workout must deliver: credits per muscle, plus a minimum number of direct sets. */
export interface Need { credits: Credits; direct: Credits }
export interface Item { exercise: Exercise; sets: number; group: GroupId }
export interface Workout {
  request: Request; items: Item[]; warmup: Move[]; stretches: Move[]; mobility: Move[]; credits: Credits; need: Need;
  totalSets: number; minutes: number; trimmed: boolean;
}
export type Result = { ok: true; workout: Workout } | { ok: false; split: Request[] };

/** Small seeded generator, so planning gives the same answer on every device. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fair shuffle. Sorting by a random comparator would give different results in different browsers. */
function shuffle<T>(a: T[], rnd: () => number): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const limit = (p: PatternId) => PATTERNS[p].maxSets ?? MAX_SETS_EACH;
/** Exercises the generator may choose by itself. Advanced ones are only offered as swaps. */
const autoIn = (p: PatternId) => exercisesIn(p).filter((e) => !e.manual);
const AUTO = PATTERN_IDS.filter((p) => autoIn(p).length);
const keys = (c: Credits) => Object.keys(c) as MuscleId[];

function totals(plan: PatternPlan): Credits {
  const out: Credits = {};
  for (const p of Object.keys(plan) as PatternId[])
    for (const m of keys(PATTERNS[p].credit)) out[m] = (out[m] ?? 0) + PATTERNS[p].credit[m]! * plan[p]!;
  return out;
}
function directSets(plan: PatternPlan, m: MuscleId) {
  let n = 0;
  for (const p of Object.keys(plan) as PatternId[]) if (PATTERNS[p].credit[m] === 1) n += plan[p]!;
  return n;
}
const meets = (plan: PatternPlan, need: Need) => {
  const c = totals(plan);
  return keys(need.credits).every((m) => (c[m] ?? 0) >= need.credits[m]!) && keys(need.direct).every((m) => directSets(plan, m) >= need.direct[m]!);
};
const underCap = (c: Credits) => keys(c).every((m) => c[m]! <= MAX_CREDITS);
const setCount = (plan: PatternPlan) => Object.values(plan).reduce((a, b) => a + b, 0);

export function targetsFor(req: Request, scale = 1): Need {
  const t: Credits = {};
  for (const g of req.groups) for (const m of musclesIn(g)) t[m] = MUSCLES[m].target;
  for (const m of req.muscles) t[m] = Math.max(NAMED_TARGET, MUSCLES[m].target);
  for (const m of keys(t)) {
    const possible = AUTO.reduce((s, p) => s + (PATTERNS[p].credit[m] === 1 ? limit(p) : 0), 0);
    t[m] = Math.min(t[m]! * scale, possible);
  }
  // Indirect work alone isn't enough: major muscles need 2 direct sets, and named muscles need 3.
  const direct: Credits = {};
  for (const m of keys(t)) {
    if (req.muscles.includes(m)) direct[m] = 3;
    else if (MUSCLES[m].target > 2) direct[m] = 2;
  }
  return { credits: t, direct };
}

/** Areas that must get a heavy lift whenever a workout with one fits. */
const BIG_AREAS: MuscleId[][] = [['chest_upper', 'chest_mid', 'chest_lower'], ['lats', 'upper_back'], ['delt_front'], ['quads'], ['glute_max']];

const missingHeavy = (plan: PatternPlan, targets: Credits) => BIG_AREAS.filter((area) => area.some((m) => targets[m])
  && !(Object.keys(plan) as PatternId[]).some((p) => KINDS[PATTERNS[p].kind].tier === 0 && area.some((m) => PATTERNS[p].credit[m] === 1)));

/** Lower is better: fewer sets, fewer exercises, big lifts over small ones, no muscle worked more than it needs. */
function cost(plan: PatternPlan, targets: Credits): number {
  const c = totals(plan);
  let extra = 0;
  for (const m of keys(c)) {
    const want = targets[m];
    // Work on muscles nobody asked for counts against a plan, mostly when it's direct.
    extra += want === undefined ? 0.05 * c[m]! + 0.35 * directSets(plan, m) : 0.4 * Math.max(0, c[m]! - want - 1);
  }
  for (const p of Object.keys(plan) as PatternId[]) {
    const t = KINDS[PATTERNS[p].kind].tier;
    extra += (t === 0 ? 0 : t === 1 ? 0.1 : 0.2) * plan[p]!;
  }
  extra += 6 * missingHeavy(plan, targets).length;
  return setCount(plan) + 0.5 * Object.keys(plan).length + extra;
}

// The search below runs tens of thousands of times per request, so it uses plain number arrays.
const M_INDEX = new Map(MUSCLE_IDS.map((m, i) => [m, i]));
const ROWS = PATTERN_IDS.map((p) => keys(PATTERNS[p].credit).map((m) => ({ m: M_INDEX.get(m)!, c: PATTERNS[p].credit[m]! })));
const LIMITS = PATTERN_IDS.map(limit);
const HEAVY = PATTERN_IDS.map((p) => KINDS[PATTERNS[p].kind].tier === 0);
const AREAS = BIG_AREAS.map((area) => area.map((m) => M_INDEX.get(m)!));

const cache = new Map<string, PatternPlan[]>();

/** All the near-best ways to reach the targets. Always the same list for the same request. */
export function nearBestPlans(need: Need, tries = 500): PatternPlan[] {
  const targets = need.credits;
  const key = JSON.stringify(need) + tries;
  const hit = cache.get(key);
  if (hit) return hit;
  const rnd = seeded(7);
  const n = MUSCLE_IDS.length;
  const want = MUSCLE_IDS.map((m) => targets[m] ?? 0), wantDirect = MUSCLE_IDS.map((m) => need.direct[m] ?? 0);
  const useful = PATTERN_IDS.map((_, i) => i).filter((i) => AUTO.includes(PATTERN_IDS[i]) && ROWS[i].some((r) => r.c === 1 && want[r.m]));
  const areas = AREAS.filter((area) => area.some((m) => want[m]));
  const found = new Map<string, { plan: PatternPlan; cost: number }>();
  let smallest = Infinity;
  for (let t = 0; t < tries; t++) {
    if (t === 40 && smallest < Infinity && smallest > MAX_SETS + 2) break; // clearly too much for one session
    const sets = new Array<number>(PATTERN_IDS.length).fill(0), have = new Array<number>(n).fill(0), direct = new Array<number>(n).fill(0);
    const add = (p: number, k: number) => { sets[p] += k; for (const r of ROWS[p]) { have[r.m] += r.c * k; if (r.c === 1) direct[r.m] += k; } };
    const done = () => { for (let m = 0; m < n; m++) if (have[m] < want[m] || direct[m] < wantDirect[m]) return false; return true; };
    for (let step = 0; step < 24 && !done(); step++) {
      const open = areas.filter((area) => !useful.some((p) => sets[p] && HEAVY[p] && ROWS[p].some((r) => r.c === 1 && area.includes(r.m))));
      let best = -1, bestGain = 0, bestSets = 0;
      for (const p of useful) {
        // Lean toward heavy lifts for big areas that don't have one yet.
        const boost = HEAVY[p] && open.some((area) => ROWS[p].some((r) => r.c === 1 && area.includes(r.m))) ? 1.6 : 1;
        for (let k = sets[p] ? 1 : MIN_SETS_EACH; sets[p] + k <= LIMITS[p]; k++) {
          let gain = 0;
          for (const r of ROWS[p]) {
            const gap = Math.max(0, want[r.m] - have[r.m]), more = r.c * k;
            gain += Math.min(gap, more) - 0.25 * Math.max(0, more - gap) * (want[r.m] ? 1 : 0.2);
            if (r.c === 1 && wantDirect[r.m]) gain += Math.max(0, Math.min(k, wantDirect[r.m] - direct[r.m]));
          }
          gain = (gain / (k + 0.5)) * (0.55 + 0.9 * rnd()) * boost;
          if (gain > bestGain) { bestGain = gain; best = p; bestSets = k; }
        }
      }
      if (best < 0) break;
      add(best, bestSets);
    }
    if (!done()) continue;
    // Take away any exercise, then any set, that isn't needed to reach the targets.
    const order = shuffle(useful.filter((p) => sets[p]), rnd);
    for (const p of order) { const k = sets[p]; add(p, -k); if (!done()) add(p, k); }
    for (const p of order) while (sets[p] > MIN_SETS_EACH) { add(p, -1); if (!done()) { add(p, 1); break; } }
    const total = sets.reduce((a, b) => a + b, 0);
    smallest = Math.min(smallest, total);
    if (total > MAX_SETS || have.some((c) => c > MAX_CREDITS)) continue;
    const id = sets.join();
    if (found.has(id)) continue;
    const plan: PatternPlan = {};
    sets.forEach((k, i) => { if (k) plan[PATTERN_IDS[i]] = k; });
    found.set(id, { plan, cost: cost(plan, targets) });
  }
  const all = [...found.values()].sort((a, b) => a.cost - b.cost);
  const best = all[0]?.cost ?? 0;
  // Equal quality means about the same score and at most one extra set, so variety never means a longer or weaker workout.
  const close = all.filter((x) => x.cost <= best + Math.max(best * NEAR_BEST, NEAR_SETS)).map((x) => x.plan);
  const fewest = Math.min(...close.map(setCount));
  const plans = close.filter((p) => setCount(p) <= fewest + 1).slice(0, 120);
  cache.set(key, plans);
  return plans;
}

/** Which table an exercise belongs in: the requested group it trains most. */
function tableGroup(p: PatternId, targets: Credits): GroupId {
  const score: Partial<Record<GroupId, number>> = {};
  for (const m of keys(PATTERNS[p].credit)) if (targets[m] && PATTERNS[p].credit[m] === 1) {
    const g = MUSCLES[m].group; score[g] = (score[g] ?? 0) + 1 + (g === PATTERNS[p].home ? 5 : 0);
  }
  return (Object.keys(score) as GroupId[]).sort((a, b) => score[b]! - score[a]!)[0] ?? PATTERNS[p].home;
}

type Chosen = { exercise: Exercise; sets: number; group: GroupId };
const credit = (i: Chosen) => PATTERNS[i.exercise.pattern].credit;
const tier = (i: Chosen) => KINDS[PATTERNS[i.exercise.pattern].kind].tier;

/** How much two back-to-back exercises tire the same muscles. */
export function overlap(a: Chosen, b: Chosen): number {
  let shared = 0;
  for (const m of keys(credit(a))) shared += Math.min(credit(a)[m]!, credit(b)[m] ?? 0);
  return shared + (a.group === b.group ? 3 : 0);
}

/**
 * Find the order with the least back-to-back overlap. Checks every possible order
 * (one session has at most 10 exercises), so the result is the best one, not a guess.
 */
function spread(items: Chosen[], before: Chosen | undefined, early: (i: Chosen) => number): Chosen[] {
  const n = items.length;
  if (n < 2) return items;
  const size = 1 << n;
  const best = Array.from({ length: size }, () => new Array<number>(n).fill(Infinity));
  const from = Array.from({ length: size }, () => new Array<number>(n).fill(-1));
  // A small nudge puts bigger, named and compound lifts earlier when overlap is equal.
  const place = (i: number, pos: number) => early(items[i]) * (n - pos) * 0.1;
  for (let i = 0; i < n; i++) best[1 << i][i] = (before ? overlap(before, items[i]) : 0) + place(i, 0);
  for (let mask = 1; mask < size; mask++) {
    let pos = 0;
    for (let k = mask; k; k &= k - 1) pos++;
    for (let last = 0; last < n; last++) {
      if (best[mask][last] === Infinity) continue;
      for (let next = 0; next < n; next++) {
        if (mask & (1 << next)) continue;
        const to = mask | (1 << next), c = best[mask][last] + overlap(items[last], items[next]) + place(next, pos);
        if (c < best[to][next] - 1e-9) { best[to][next] = c; from[to][next] = last; }
      }
    }
  }
  let mask = size - 1, last = best[mask].indexOf(Math.min(...best[mask]));
  const out: Chosen[] = [];
  while (last >= 0) { out.unshift(items[last]); const prev = from[mask][last]; mask ^= 1 << last; last = prev; }
  return out;
}

/** When all else is equal, bigger muscle groups go first. */
const GROUP_ORDER: GroupId[] = ['legs', 'back', 'chest', 'glutes', 'shoulders', 'traps', 'triceps', 'biceps', 'calves', 'core', 'forearms'];

/** Heavy lifts first while you're fresh, then the rest arranged so neighbours train different muscles. */
export function arrange(items: Chosen[], named: MuscleId[] = []): Chosen[] {
  const early = (i: Chosen) => tier(i) + 0.06 * GROUP_ORDER.indexOf(i.group) - (named.some((m) => credit(i)[m] === 1) ? 0.5 : 0) - 0.1 * Object.values(credit(i)).reduce((a, b) => a + b, 0);
  const sorted = [...items].sort((a, b) => early(a) - early(b) || a.exercise.pattern.localeCompare(b.exercise.pattern));
  const heavy = spread(sorted.filter((i) => tier(i) === 0), undefined, early);
  return [...heavy, ...spread(sorted.filter((i) => tier(i) > 0), heavy[heavy.length - 1], early)];
}

function assemble(req: Request, chosen: { exercise: Exercise; sets: number }[], need: Need, trimmed: boolean, moves: Pick<Workout, 'warmup' | 'stretches' | 'mobility'>): Workout {
  const items = arrange(chosen.map((c) => ({ ...c, group: tableGroup(c.exercise.pattern, need.credits) })), req.muscles);
  const plan: PatternPlan = {};
  for (const c of chosen) plan[c.exercise.pattern] = c.sets;
  const seconds = items.reduce((s, i) => { const k = KINDS[PATTERNS[i.exercise.pattern].kind]; return s + i.sets * (k.restSec + k.workSec) + 60; }, 0);
  return { request: req, items, ...moves, credits: totals(plan), need, totalSets: setCount(plan), minutes: Math.round(seconds / 300) * 5, trimmed };
}

/** Pick a few warm-ups or stretches that cover the hardest-worked muscles, avoiding recent ones. */
function pickMoves(roles: Move['role'][], work: Credits, count: number, history: string[][], random: () => number, skip: Move[] = []): Move[] {
  const left = { ...work }, out: Move[] = [];
  while (out.length < count) {
    let best: Move | undefined, bestScore = 0;
    for (const m of MOVES) {
      if (!roles.includes(m.role) || out.includes(m) || skip.includes(m)) continue;
      const covers = m.muscles.reduce((s, x) => s + (left[x] ?? 0), 0);
      const score = covers / (1 + staleness(m.id, history)) * (m.pic ? 1.15 : 1) * (0.85 + 0.3 * random());
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (!best || bestScore < 1) break;
    out.push(best);
    for (const x of best.muscles) if (left[x]) left[x]! *= 0.25;
  }
  return out;
}

/** history: exercise ids of recent workouts, newest first. */
function staleness(id: string, history: string[][]) {
  let s = 0;
  history.forEach((h, i) => { if (h.includes(id)) s += 1 / (i + 1); });
  return s;
}

function solve(req: Request): { plans: PatternPlan[]; need: Need; trimmed: boolean } | null {
  // Heavy lifts matter more than the last bit of volume, so trim volume if that makes room for them.
  let best: { plans: PatternPlan[]; need: Need; trimmed: boolean; gaps: number } | null = null;
  for (const scale of [1, 0.75]) {
    const need = targetsFor(req, scale);
    const plans = nearBestPlans(need);
    if (!plans.length) continue;
    const gaps = missingHeavy(plans[0], need.credits).length;
    if (!best || gaps < best.gaps) best = { plans, need, trimmed: scale < 1, gaps };
    if (!best.gaps) break;
  }
  return best;
}

export function generate(req: Request, history: string[][] = [], random: () => number = Math.random): Result {
  const areas = req.mobility ?? [];
  const mobility = pickMobility(areas, (id) => staleness(id, history), random);
  if (isEmpty(req)) return { ok: true, workout: mobilityOnly(req, mobility) };
  const solved = solve(req);
  // Each day of a split gets its own mobility routine.
  if (!solved) return { ok: false, split: suggestSplit(req).map((d) => (areas.length ? { ...d, mobility: areas } : d)) };
  let best: { exercise: Exercise; sets: number }[] = [], bestScore = Infinity;
  for (const plan of solved.plans) {
    let score = 0;
    const picks = (Object.keys(plan) as PatternId[]).map((p) => {
      const [first] = autoIn(p).map((e) => ({ e, s: staleness(e.id, history) + (e.pic ? 0 : 0.2) + random() * 0.01 })).sort((a, b) => a.s - b.s);
      score += first.s;
      return { exercise: first.e, sets: plan[p]! };
    });
    score = score / picks.length + random() * 0.05;
    if (score < bestScore) { bestScore = score; best = picks; }
  }
  // Match warm-ups and stretches to the muscles trained directly.
  const work: Credits = {};
  for (const b of best) for (const m of keys(PATTERNS[b.exercise.pattern].credit)) if (PATTERNS[b.exercise.pattern].credit[m] === 1) work[m] = (work[m] ?? 0) + b.sets;
  const moves = { mobility, warmup: pickMoves(['warm', 'hold'], work, 3, history, random, mobility), stretches: pickMoves(['cool'], work, 3, history, random, mobility) };
  return { ok: true, workout: assemble(req, best, solved.need, solved.trimmed, moves) };
}

const mobilityOnly = (request: Request, mobility: Move[]): Workout =>
  ({ request, items: [], warmup: [], stretches: [], mobility, credits: {}, need: { credits: {}, direct: {} }, totalSets: 0, minutes: 0, trimmed: false });

/** Replacements that train the same muscles, or that still reach every target. */
export function swapsFor(w: Workout, id: string): Exercise[] {
  const item = w.items.find((i) => i.exercise.id === id)!;
  const same = exercisesIn(item.exercise.pattern).filter((e) => e.id !== id);
  const rest = w.items.filter((i) => i !== item);
  const others = PATTERN_IDS.filter((p) => p !== item.exercise.pattern && !rest.some((i) => i.exercise.pattern === p) && item.sets <= limit(p)).filter((p) => {
    const plan: PatternPlan = { [p]: item.sets };
    for (const i of rest) plan[i.exercise.pattern] = i.sets;
    return meets(plan, w.need) && underCap(totals(plan));
  });
  return [...same, ...others.flatMap(exercisesIn)].sort((a, b) => Number(!!a.manual) - Number(!!b.manual));
}

export function swap(w: Workout, id: string, to: string): Workout {
  return assemble(w.request, w.items.map((i) => ({ exercise: i.exercise.id === id ? EXERCISE.get(to)! : i.exercise, sets: i.sets })), w.need, w.trimmed, { warmup: w.warmup, stretches: w.stretches, mobility: w.mobility });
}

/** Rebuild a kept workout from its saved exercise ids. Returns null if one no longer exists. */
export function restore(req: Request, saved: { id: string; sets: number }[], moveIds: string[] = [], mobilityIds: string[] = []): Workout | null {
  const mobility = mobilityIds.flatMap((id) => MOBILITY.find((m) => m.id === id) ?? []);
  if (isEmpty(req)) return mobility.length ? mobilityOnly(req, mobility) : null;
  const solved = solve(req);
  if (!solved || saved.some((s) => !EXERCISE.has(s.id))) return null;
  return assemble(req, saved.map((s) => ({ exercise: EXERCISE.get(s.id)!, sets: s.sets })), solved.need, solved.trimmed, {
    mobility, warmup: MOVES.filter((m) => moveIds.includes(m.id) && m.role !== 'cool'), stretches: MOVES.filter((m) => moveIds.includes(m.id) && m.role === 'cool'),
  });
}

const HALF: Record<GroupId, 'push' | 'pull' | 'legs'> = {
  chest: 'push', shoulders: 'push', triceps: 'push', core: 'push',
  back: 'pull', traps: 'pull', biceps: 'pull', forearms: 'pull', legs: 'legs', glutes: 'legs', calves: 'legs',
};
function part(req: Request, groups: GroupId[]): Request {
  return { groups: req.groups.filter((g) => groups.includes(g)), muscles: req.muscles.filter((m) => groups.includes(MUSCLES[m].group)) };
}
const isEmpty = (r: Request) => !r.groups.length && !r.muscles.length;

/** When a request won't fit in one session, divide it into the fewest days that do. */
export function suggestSplit(req: Request): Request[] {
  const by = (...k: string[]) => GROUP_IDS.filter((g) => k.includes(HALF[g]));
  const options: GroupId[][][] = [
    [by('push', 'pull'), by('legs')], [by('push'), by('pull', 'legs')], [by('push', 'legs'), by('pull')],
    [by('push'), by('pull'), by('legs')],
  ];
  for (const option of options) {
    const days = option.map((g) => part(req, g)).filter((r) => !isEmpty(r));
    if (days.length > 1 && days.every((d) => solve(d))) return days;
  }
  // Otherwise fill each day with related muscles until it's full, then start the next.
  const days: GroupId[][] = [[]];
  for (const g of ['chest', 'triceps', 'shoulders', 'back', 'biceps', 'traps', 'forearms', 'legs', 'glutes', 'calves', 'core'] as GroupId[]) {
    if (isEmpty(part(req, [g]))) continue;
    const today = days[days.length - 1];
    if (today.length && !solve(part(req, [...today, g]))) days.push([g]); else today.push(g);
  }
  return days.map((d) => part(req, d));
}

export function describe(req: Request): string {
  const names = req.groups.map((g) => {
    const focus = req.muscles.filter((m) => MUSCLES[m].group === g).map((m) => MUSCLES[m].name.replace(/ \(.*\)/, '').toLowerCase());
    return GROUPS[g] + (focus.length ? ` (extra ${list(focus)})` : '');
  });
  for (const m of req.muscles) if (!req.groups.includes(MUSCLES[m].group)) names.push(MUSCLES[m].name.replace(/ \(.*\)/, ''));
  const strength = list(names.map((n, i) => (i ? n[0].toLowerCase() + n.slice(1) : n)));
  const areas = AREA_IDS.filter((a) => req.mobility?.includes(a));
  if (!areas.length) return strength;
  const mobility = areas.length === AREA_IDS.length ? 'Full-body mobility' : `Mobility for ${list(areas.map((a) => MOBILITY_AREAS[a].name.toLowerCase()))}`;
  return strength ? `${strength}, plus ${mobility[0].toLowerCase()}${mobility.slice(1)}` : mobility;
}
export function list(a: string[]) {
  return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
}

/** Muscles sorted by how likely they are to be sore: direct work first. */
export function soreness(w: Workout) {
  const main: MuscleId[] = [], some: MuscleId[] = [];
  const direct = new Set(w.items.flatMap((i) => keys(PATTERNS[i.exercise.pattern].credit).filter((m) => PATTERNS[i.exercise.pattern].credit[m] === 1)));
  for (const m of MUSCLE_IDS) { const c = w.credits[m]; if (c) (direct.has(m) && c >= 2 ? main : some).push(m); }
  const byCredit = (a: MuscleId, b: MuscleId) => w.credits[b]! - w.credits[a]!;
  return { main: main.sort(byCredit), some: some.sort(byCredit) };
}
