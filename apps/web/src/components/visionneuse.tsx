import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { agrandir, borner, ENTIERE, MAX, type Cadre, type Vue } from "@/lib/zoom";

/** Photo en plein écran : deux doigts, double appui, molette, boutons ou clavier (+, −, 0 et flèches). */
export function Visionneuse({ src, titre, legende, fermer }: { src: string; titre: string; legende: ReactNode; fermer: () => void }) {
  const boite = useRef<HTMLDialogElement>(null), scene = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null);
  const vue = useRef<Vue>(ENTIERE), doigts = useRef(new Map<number, { x: number; y: number }>()), appui = useRef({ t: 0, x: 0, y: 0, bouge: true });
  const [s, setS] = useState(1);

  const cadre = (): Cadre => {
    const z = scene.current!, i = img.current!, k = i.naturalWidth ? Math.min(i.offsetWidth / i.naturalWidth, i.offsetHeight / i.naturalHeight) : 0;
    return { L: z.clientWidth, H: z.clientHeight, l: i.naturalWidth * k, h: i.naturalHeight * k };
  };
  /** `doux` : pour un bouton ou un double appui. Sous le doigt, l'image suit sans délai. */
  const poser = (v: Vue, doux = false) => {
    const n = borner(v, cadre()), el = img.current!;
    vue.current = n;
    el.style.transition = doux && !matchMedia("(prefers-reduced-motion: reduce)").matches ? "transform 200ms cubic-bezier(0.2, 0, 0, 1)" : "none";
    el.style.transform = `translate(${n.x}px, ${n.y}px) scale(${n.s})`;
    setS(n.s);
  };
  const centre = (x: number, y: number) => { const b = scene.current!.getBoundingClientRect(); return [x - b.left - b.width / 2, y - b.top - b.height / 2] as const; };
  const zoomer = (facteur: number, x = 0, y = 0) => poser(agrandir(vue.current, facteur, x, y), true);

  useLayoutEffect(() => { const el = boite.current!; el.showModal(); return () => el.close(); }, []);
  useEffect(() => {
    const z = scene.current!;
    // React pose la molette en écoute passive : elle ne pourrait pas empêcher le zoom de la page
    const molette = (e: WheelEvent) => { e.preventDefault(); poser(agrandir(vue.current, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), ...centre(e.clientX, e.clientY))); };
    const o = new ResizeObserver(() => poser(vue.current));
    z.addEventListener("wheel", molette, { passive: false }); o.observe(z);
    return () => { z.removeEventListener("wheel", molette); o.disconnect(); };
  }, []);

  const milieu = () => { const [a, b] = [...doigts.current.values()]; return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : { ...a, d: 0 }; };
  const poserDoigt = (e: PointerEvent) => {
    if (e.button || doigts.current.size === 2) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.current.size === 2) appui.current.bouge = true;
    else appui.current = { ...appui.current, bouge: false };
  };
  const bouger = (e: PointerEvent) => {
    const p = doigts.current.get(e.pointerId);
    if (!p) return;
    const avant = milieu();
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > 3) appui.current.bouge = true;
    doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const apres = milieu(), v = avant.d ? agrandir(vue.current, apres.d / avant.d, ...centre(avant.x, avant.y)) : vue.current;
    poser({ s: v.s, x: v.x + apres.x - avant.x, y: v.y + apres.y - avant.y });
  };
  const lever = (e: PointerEvent) => {
    if (!doigts.current.delete(e.pointerId) || e.type === "pointercancel" || appui.current.bouge || doigts.current.size) return;
    const a = appui.current, double = e.timeStamp - a.t < 320 && Math.hypot(e.clientX - a.x, e.clientY - a.y) < 30;
    appui.current = { t: double ? 0 : e.timeStamp, x: e.clientX, y: e.clientY, bouge: true };
    if (double) { if (vue.current.s > 1) poser(ENTIERE, true); else zoomer(2.5, ...centre(e.clientX, e.clientY)); }
  };
  const touche = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const v = vue.current, d = ({ ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowUp: [0, 60], ArrowDown: [0, -60] } as Record<string, [number, number]>)[e.key];
    if (e.key === "+" || e.key === "=") zoomer(1.5); else if (e.key === "-") zoomer(1 / 1.5); else if (e.key === "0") poser(ENTIERE, true);
    else if (d) poser({ ...v, x: v.x + d[0], y: v.y + d[1] }, true); else return;
    e.preventDefault();
  };
  return (
    <dialog ref={boite} aria-label={titre} onKeyDown={touche} onCancel={(e) => { e.preventDefault(); fermer(); }}
      className="no-print fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-card p-0 pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-foreground open:flex">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border py-2 pl-5 pr-2">
        <h2 className="min-w-0 font-sans text-base">{titre}</h2>
        <Button variant="ghost" size="icon" onClick={fermer} aria-label="Fermer la photo"><X className="size-5" /></Button>
      </div>
      <div ref={scene} onPointerDown={poserDoigt} onPointerMove={bouger} onPointerUp={lever} onPointerCancel={lever}
        className={`grid min-h-0 flex-1 touch-none select-none place-items-center overflow-hidden bg-muted ${s > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}>
        <img ref={img} src={src} alt={titre} draggable={false} onLoad={() => poser(vue.current)} className="h-full max-h-full min-h-0 w-full max-w-4xl object-contain" />
      </div>
      <div className="flex shrink-0 items-center justify-between gap-4 border-t border-border px-5 py-2">
        <p className="min-w-0 text-xs leading-relaxed text-muted-foreground">{legende}</p>
        <div role="group" aria-label="Agrandissement" className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Réduire" aria-disabled={s <= 1} className="aria-disabled:opacity-50" onClick={() => zoomer(1 / 1.5)}><Minus className="size-5" /></Button>
          <output className="w-12 text-center text-sm tabular-nums">{Math.round(s * 100)}&nbsp;%</output>
          <Button variant="ghost" size="icon" aria-label="Agrandir" aria-disabled={s >= MAX} className="aria-disabled:opacity-50" onClick={() => zoomer(1.5)}><Plus className="size-5" /></Button>
        </div>
      </div>
    </dialog>
  );
}
