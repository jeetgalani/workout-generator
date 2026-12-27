import { MOVES, REELS, type Move } from './exercises';
import type { MuscleId } from './muscles';

/** The areas someone can loosen up, from top to bottom, and the muscles each one covers. */
const A = {
  shoulders: { name: 'Shoulders', muscles: ['delt_front', 'delt_side', 'delt_rear', 'rotator', 'traps'] },
  chest: { name: 'Chest', muscles: ['chest_upper', 'chest_mid', 'chest_lower'] },
  upper_back: { name: 'Upper back', muscles: ['upper_back', 'lats'] },
  lower_back: { name: 'Lower back', muscles: ['lower_back'] },
  core: { name: 'Core and waist', muscles: ['abs_upper', 'abs_lower', 'obliques'] },
  glutes: { name: 'Glutes and outer hips', muscles: ['glute_max', 'glute_med'] },
  hip_flexors: { name: 'Hip flexors', muscles: ['hip_flexors'] },
  inner_thighs: { name: 'Inner thighs', muscles: ['adductors'] },
  quads: { name: 'Quads', muscles: ['quads'] },
  hamstrings: { name: 'Hamstrings', muscles: ['hams'] },
  ankles: { name: 'Calves and ankles', muscles: ['gastroc', 'soleus', 'tibialis'] },
} as const satisfies Record<string, { name: string; muscles: MuscleId[] }>;
export type AreaId = keyof typeof A;
export const AREAS: Record<AreaId, { name: string; muscles: readonly MuscleId[] }> = A;
export const AREA_IDS = Object.keys(A) as AreaId[];

/** Activation and relaxation drills. Good moves, but they build neither range of motion nor balance. */
const NOT_MOBILITY = new Set(['tabletop-knee-lifts', 'alt-toe-taps', 'suspension-trainer-lean-back', 'legs-up-the-wall']);
export const MOBILITY = MOVES.filter((m) => m.role !== 'cardio' && !NOT_MOBILITY.has(m.id));

const BALANCE = MOBILITY.filter((m) => /single-leg-(stand|balance)|ankle-stabilisation/.test(m.id));

/** How directly a move works on an area: 1 when it's the move's main muscle, 0.5 when it also helps. */
export function reaches(m: Move, a: AreaId): number {
  const i = m.muscles.findIndex((x) => AREAS[a].muscles.includes(x));
  return i < 0 ? 0 : i === 0 ? 1 : 0.5;
}

/** Variations of the same movement, so one routine never holds two of them. */
const FAMILY = /single-leg-(?:stand|balance)|spiderman|90-90|windmill|t-spine|prying|cobra|cossack|lateral-squat|side-to-side|hip-internal-rotation|pigeon|figure-4|childs?-pose|hamstring-stretch|quad-stretch|leg-swings/;
export const family = (m: Move) => m.id.match(FAMILY)?.[0].replace('single-leg-stand', 'single-leg-balance') ?? m.pic ?? m.id;

/**
 * Reels that play inside another site, checked one by one on 27 Dec 2026. Instagram makes the rest
 * open in its own app, usually because they use a commercial song. A new reel stays a plain link until it's added here.
 */
const PLAYS = new Set('DSfmGnriXi5 Dc84Z7BCQRF Df7bitlz7R_ DLC2RpHOCSw DG0mskhxdC5 DeQkpJ-xNvW DcjG_PfgISX DabyWjkss1M DChGtpAxut- DdWwYNXlYUK DLFcRvtuORh DcbT1Qmu1b7 DeJ9znosOPr Dc0jtU9Pecg Dfla8sii0MR DfWlkc2zSHW'.split(' '));
const code = (url: string) => url.split('/')[4];
const uses = new Map<string, number>();
for (const list of Object.values(REELS)) for (const r of list) uses.set(code(r.url), (uses.get(code(r.url)) ?? 0) + 1);

/** The video to play on the page for a move, or null when it can only be opened on Instagram. */
export function videoFor(id: string) {
  const r = (REELS[id] ?? []).find((x) => PLAYS.has(code(x.url)));
  return r ? { ...r, embed: `${r.url.split('?')[0]}embed/`, shared: uses.get(code(r.url))! > 1 } : null;
}

const SIZE = [0, 5, 6, 7, 8, 8, 8];
const holds = (m: Move) => m.role !== 'warm';

/** Choose a routine: moving drills first, then balance and position holds, then stretches. Every area gets covered, and recent moves are avoided. */
export function pickMobility(areas: AreaId[], stale: (id: string) => number, random: () => number): Move[] {
  if (!areas.length) return [];
  const count = SIZE[areas.length] ?? 10, out: Move[] = [];
  const left = Object.fromEntries(areas.map((a) => [a, 1])) as Record<AreaId, number>;
  const add = (pool: Move[], until: number) => {
    while (out.length < until) {
      let best: Move | undefined, bestScore = 0;
      for (const m of pool) {
        if (out.some((x) => family(x) === family(m))) continue;
        const covers = areas.reduce((s, a) => s + left[a] * reaches(m, a), 0);
        const score = covers / (1 + stale(m.id)) * (videoFor(m.id) ? 1.2 : 1) * (0.8 + 0.4 * random());
        if (score > bestScore) { bestScore = score; best = m; }
      }
      if (!best) return;
      out.push(best);
      for (const a of areas) if (reaches(best, a)) left[a] *= reaches(best, a) === 1 ? 0.2 : 0.45;
    }
  };
  add(MOBILITY.filter((m) => !holds(m)), Math.ceil(count * 0.6));
  // A mixed routine for the hips or ankles always gets one balance drill. A single area gets one some of the time.
  if (areas.length > 1) add(BALANCE.filter((m) => !out.includes(m) && areas.some((a) => reaches(m, a) === 1)), out.some((m) => BALANCE.includes(m)) ? 0 : out.length + 1);
  add(MOBILITY.filter(holds), count);
  add(MOBILITY, count); // some areas have few holds
  const order = { warm: 0, hold: 1, cool: 2, cardio: 3 };
  const first = (m: Move) => AREA_IDS.findIndex((a) => reaches(m, a) === 1);
  return out.sort((a, b) => order[a.role] - order[b.role] || first(a) - first(b));
}
