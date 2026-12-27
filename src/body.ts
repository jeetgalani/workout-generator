import data from './body.json';
import { MUSCLES, type MuscleId } from './muscles';

type View = 'front' | 'back';
interface Part { d: string; m: MuscleId; clip?: number[] }
export type Shade = 'main' | 'some' | 'move';
const BOX: Record<View, string> = { front: '40 84 644 1262', back: '764 84 644 1262' };
let uid = 0;

/** The black figure, with worked muscles in yellow. */
export function bodySvg(view: View, shades: Partial<Record<MuscleId, Shade>>, label: string, pickable = false): string {
  const v = data[view] as { outline: string[]; parts: Part[] };
  const n = `b${uid++}`;
  let clips = '', shapes = '';
  v.parts.forEach((p, i) => {
    if (p.clip) clips += `<clipPath id="${n}-${i}"><rect x="${p.clip[0]}" y="${p.clip[1]}" width="${p.clip[2]}" height="${p.clip[3]}"/></clipPath>`;
    shapes += `<path d="${p.d}" class="m ${shades[p.m] ?? ''}"${p.clip ? ` clip-path="url(#${n}-${i})"` : ''}${pickable ? ` data-muscle="${p.m}"><title>${MUSCLES[p.m].name}</title></path>` : '/>'}`;
  });
  return `<svg class="body${pickable ? ' pickable' : ''}" viewBox="${BOX[view]}" role="img" aria-label="${label}"><defs>${clips}</defs>${v.outline.map((d) => `<path class="skin" d="${d}"/>`).join('')}${shapes}</svg>`;
}
