/** Image agrandie : échelle et décalage depuis le centre du cadre, en pixels. */
export interface Vue { s: number; x: number; y: number }
/** Cadre visible (L, H) et image à l'échelle 1 (l, h). */
export interface Cadre { L: number; H: number; l: number; h: number }
export const ENTIERE: Vue = { s: 1, x: 0, y: 0 };
export const MAX = 4;

/** Garde l'échelle entre 1 et 4, et l'image dans le cadre. */
export function borner(v: Vue, c: Cadre): Vue {
  const s = Math.min(MAX, Math.max(1, v.s)), mx = Math.max(0, (c.l * s - c.L) / 2), my = Math.max(0, (c.h * s - c.H) / 2);
  return { s, x: Math.min(mx, Math.max(-mx, v.x)), y: Math.min(my, Math.max(-my, v.y)) };
}
/** Agrandit autour d'un point, compté depuis le centre : ce qui est sous le doigt y reste. */
export function agrandir(v: Vue, facteur: number, px: number, py: number): Vue {
  const s = Math.min(MAX, Math.max(1, v.s * facteur)), k = s / v.s;
  return { s, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
}
