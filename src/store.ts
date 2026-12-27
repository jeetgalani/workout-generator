import type { Request } from './engine';

/** Everything is saved in this browser only. If storage is blocked, it lasts until the page closes. */
export interface Kept { name: string; request: Request; items: { id: string; sets: number }[]; moves?: string[]; mobility?: string[] }
const memory: Record<string, unknown> = {};
function read<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); if (v) return JSON.parse(v) as T; } catch { /* blocked or damaged */ }
  return (memory[key] as T) ?? fallback;
}
function write(key: string, value: unknown) {
  memory[key] = value;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* blocked or full */ }
}
const list = <T>(v: T[]) => (Array.isArray(v) ? v : []);
export const getHistory = () => list(read<string[][]>('workout-history', [])).filter(Array.isArray);
export const addHistory = (ids: string[]) => write('workout-history', [ids, ...getHistory()].slice(0, 8));
export const getKept = () => list(read<Kept[]>('workout-kept', []));
export const setKept = (k: Kept[]) => write('workout-kept', k);
