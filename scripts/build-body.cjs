/** Turns the MIT-licensed outline from react-native-body-highlighter 3.2.0 into src/body.json. Usage: node scripts/build-body.cjs <package dir> */
const svgpath = require('svgpath');
const fs = require('fs'), path = require('path'), dir = process.argv[2];
const load = (f) => { const m = require(path.resolve(dir, 'dist/assets', f)); return m[Object.keys(m).find((k) => Array.isArray(m[k]))]; };
const wrapper = fs.readFileSync(path.join(dir, 'dist/components/SvgMaleWrapper.js'), 'utf8');
const outlines = [...wrapper.matchAll(/side === "(front|back)" && \(<[^>]*? d="([^"]+)"/g)];
// Each entry: muscle, or a list of [muscle, axis, from, to] slices. x runs from the outside of the body to the middle.
const MAP = {
  front: {
    chest: [[['chest_upper', 'y', 0, .34], ['chest_mid', 'y', .34, .7], ['chest_lower', 'y', .7, 1]]],
    obliques: Array(8).fill('obliques'),
    abs: ['abs_upper', 'abs_lower', 'abs_upper', [['abs_lower', 'y', 0, .42], ['deep_core', 'y', .42, 1]]],
    neck: Array(2).fill('neck'), trapezius: ['traps'],
    deltoids: [[['delt_side', 'x', 0, .45], ['delt_front', 'x', .45, 1]]],
    biceps: [[['biceps_long', 'xy', 0, .5], ['biceps_short', 'xy', .5, 1], ['brachialis', 'low', .68, 1]]],
    triceps: ['tri_long'],
    adductors: ['hip_flexors', 'adductors', 'adductors'], quadriceps: Array(3).fill('quads'),
    tibialis: ['tibialis'], calves: ['soleus', 'gastroc'], forearm: ['brachiorad', 'fore_flex', 'fore_flex'],
  },
  back: {
    neck: ['neck'], trapezius: [[['traps', 'y', 0, .36], ['upper_back', 'y', .36, 1]]],
    deltoids: [[['delt_side', 'x', 0, .4], ['delt_rear', 'x', .4, 1]]],
    'upper-back': ['rotator', 'lats', 'rotator'], triceps: ['tri_lat', 'tri_long', 'tri_lat'],
    'lower-back': ['obliques', 'lower_back'], forearm: Array(4).fill('fore_ext'),
    gluteal: ['glute_med', 'glute_max'], adductors: ['adductors'],
    hamstring: ['quads', 'hams', 'hams', 'hams'], calves: ['gastroc', 'soleus', 'gastroc', 'soleus'],
  },
};
const GAP = 3;
/** Box around a path, sampled from its end and control points. */
function box(d) {
  const xs = [], ys = [];
  svgpath(d).unarc().abs().iterate((seg, _i, x, y) => {
    const n = seg.slice(1);
    if (seg[0] === 'H') xs.push(n[0]); else if (seg[0] === 'V') ys.push(n[0]);
    else n.forEach((v, i) => (i % 2 ? ys : xs).push(v));
  });
  const x = Math.min(...xs), y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
function slices(d, side, map) {
  if (!Array.isArray(map)) return [{ m: map }];
  const b = box(d);
  return map.map(([m, axis, from, to]) => {
    let x0 = b.x - 1, x1 = b.x + b.w + 1, y0 = b.y - 1, y1 = b.y + b.h + 1;
    if (axis === 'y' || axis === 'low') { if (from) y0 = b.y + b.h * from + GAP; if (to < 1) y1 = b.y + b.h * to - GAP; }
    else {
      const [f, t] = side === 'left' ? [from, to] : [1 - to, 1 - from];
      if (f) x0 = b.x + b.w * f + GAP / 1.5; if (t < 1) x1 = b.x + b.w * t - GAP / 1.5;
      if (axis === 'xy') y1 = b.y + b.h * .68 - GAP;
    }
    return { m, clip: [x0, y0, x1 - x0, y1 - y0].map((v) => +v.toFixed(1)) };
  });
}
const out = {};
for (const [view, file] of [['front', 'bodyFront.js'], ['back', 'bodyBack.js']]) {
  const parts = [], head = [];
  for (const { slug, path: p } of load(file)) {
    if (slug === 'head' || slug === 'hair') head.push(...p.common);
    const map = MAP[view][slug]; if (!map) continue;
    // The right-hand shapes are listed in a different order, so pair each with its mirror image on the left.
    const mid = view === 'front' ? 363.5 : 1082.5, left = (p.left || []).map(box);
    left.forEach((_, i) => slices(p.left[i], 'left', map[i]).forEach((s) => parts.push({ d: p.left[i], ...s })));
    const used = new Set();
    for (const d of p.right || []) {
      const b = box(d), mirror = 2 * mid - b.x - b.w;
      const off = left.map((l) => Math.abs(l.x - mirror) + Math.abs(l.y - b.y) + Math.abs(l.w - b.w) + Math.abs(l.h - b.h));
      const i = off.indexOf(Math.min(...off));
      if (used.has(i) || off[i] > 25) throw new Error(`no mirror for ${view} ${slug} (${off[i]})`);
      used.add(i);
      slices(d, 'right', map[i]).forEach((s) => parts.push({ d, ...s }));
    }
    // Midline shapes on the front of the neck.
    if (slug === 'neck') (p.common || []).forEach((d) => parts.push({ d, m: 'neck' }));
  }
  out[view] = { outline: outlines.filter((o) => o[1] === view).map((o) => o[2]).concat(head), parts };
}
if (!out.front.outline.length || !out.back.outline.length) throw new Error('outline not found');
fs.writeFileSync(path.join(__dirname, '../src/body.json'), JSON.stringify(out));
for (const v in out) console.log(v, out[v].outline.length, out[v].parts.length, out[v].parts.filter((p) => !p.m).length, 'unmapped');
