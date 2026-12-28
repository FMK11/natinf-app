import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

/** Place l'élément `de` à la position `vers`. */
export const placer = <T,>(l: T[], de: number, vers: number) => { const x = [...l]; x.splice(vers, 0, ...x.splice(de, 1)); return x; };

interface Geste { de: number; vers: number; dy: number; hauteur: number }

/** Glisser-déposer d'une liste verticale, à la souris et au doigt. Les lignes sont les enfants directs de `liste`. */
export function useGlisser<E extends HTMLElement>(onPlacer: (de: number, vers: number) => void) {
  const liste = useRef<E>(null), [g, setG] = useState<Geste | null>(null);
  const fin = useRef<(() => void) | null>(null);
  useEffect(() => () => fin.current?.(), []);
  const saisir = (i: number) => (e: PointerEvent<HTMLElement>) => {
    if (e.button || !liste.current || fin.current) return;
    e.preventDefault();
    const poignee = e.currentTarget, id = e.pointerId;
    poignee.setPointerCapture(id);
    const lignes = [...liste.current.children].map((x) => { const r = x.getBoundingClientRect(); return { haut: r.top + scrollY, h: r.height }; });
    const depart = e.clientY + scrollY, moi = lignes[i];
    let y = e.clientY, vers = i, image = 0;
    // Recalculé à chaque image : la page défile seule près des bords, même doigt immobile
    const suivre = () => {
      const bord = y < 96 ? y - 96 : y > innerHeight - 120 ? y - innerHeight + 120 : 0;
      if (bord) scrollBy(0, bord / 6);
      const dy = y + scrollY - depart, centre = moi.haut + moi.h / 2 + dy;
      vers = lignes.reduce((n, l, k) => (k !== i && l.haut + l.h / 2 < centre ? n + 1 : n), 0);
      setG({ de: i, vers, dy, hauteur: moi.h });
      image = requestAnimationFrame(suivre);
    };
    const bouger = (x: globalThis.PointerEvent) => { y = x.clientY; };
    const touche = (x: globalThis.KeyboardEvent) => { if (x.key === "Escape") finir(false); };
    const finir = (garde: boolean) => {
      cancelAnimationFrame(image); fin.current = null;
      poignee.removeEventListener("pointermove", bouger); poignee.removeEventListener("pointerup", lacher); poignee.removeEventListener("pointercancel", perdre);
      removeEventListener("keydown", touche);
      setG(null);
      if (garde && vers !== i) onPlacer(i, vers);
    };
    const lacher = () => finir(true), perdre = () => finir(false);
    fin.current = perdre;
    poignee.addEventListener("pointermove", bouger); poignee.addEventListener("pointerup", lacher); poignee.addEventListener("pointercancel", perdre);
    addEventListener("keydown", touche);
    suivre();
  };
  const style = (i: number): CSSProperties | undefined => {
    if (!g) return undefined;
    if (i === g.de) return { transform: `translateY(${g.dy}px)`, position: "relative", zIndex: 1 };
    const pas = i > g.de && i <= g.vers ? -g.hauteur : i < g.de && i >= g.vers ? g.hauteur : 0;
    return { transform: `translateY(${pas}px)`, transition: "transform 150ms ease-out" };
  };
  return { liste, style, saisi: g?.de, poignee: (i: number) => ({ onPointerDown: saisir(i), onKeyDown: (e: KeyboardEvent) => { const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0, n = liste.current?.children.length ?? 0; if (d && i + d >= 0 && i + d < n) { e.preventDefault(); onPlacer(i, i + d); } } }) };
}
