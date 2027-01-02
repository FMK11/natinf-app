import { useLayoutEffect, useRef, useState, type RefObject } from "react";

/**
 * Petit moteur d'animation, sur l'API du navigateur (element.animate), sans dépendance.
 * Techniques étudiées : FLIP (googlearchive/flipjs, Apache 2.0) et auto-animate (formkit, MIT). Aucun code repris.
 * Seuls transform et opacity bougent. Un mouvement interrompu repart de ce qui est à l'écran.
 */
const COURBE = "cubic-bezier(0.2, 0, 0, 1)";
const reduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Garde un élément à l'écran le temps de sa fermeture. `cache` : son état invisible. */
export function usePresence<T extends HTMLElement>(ouvert: boolean, cache: { opacity: number; transform: string }) {
  const ref = useRef<T>(null), anim = useRef<Animation>();
  const [monte, setMonte] = useState(ouvert), [premier] = useState(ouvert);
  const pose = useRef(premier); // déjà à l'écran au premier affichage : rien à animer
  if (ouvert && !monte) setMonte(true);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !monte) return;
    if (pose.current === ouvert) return;
    const s = getComputedStyle(el), depart = anim.current ? { opacity: s.opacity, transform: s.transform } : ouvert ? cache : { opacity: 1, transform: "none" };
    anim.current?.cancel();
    pose.current = ouvert;
    el.inert = !ouvert; // en sortie, il ne prend plus ni clic ni focus
    const fini = () => { anim.current = undefined; if (!ouvert) setMonte(false); };
    if (reduit() || document.hidden) return fini();
    const a = anim.current = el.animate([depart, ouvert ? { opacity: 1, transform: "none" } : cache], { duration: ouvert ? 200 : 140, easing: COURBE, fill: ouvert ? "none" : "forwards" });
    a.onfinish = fini;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouvert, monte]);
  return { ref, monte };
}

type Places = Map<string, { x: number; y: number }>;
/** Place de chaque enfant marqué `data-cle`, mouvement en cours compris. Le défilement n'y change rien. */
function mesurer(parent: HTMLElement): Places {
  const out: Places = new Map();
  for (const el of parent.querySelectorAll<HTMLElement>(":scope > [data-cle]")) {
    const t = new DOMMatrix(getComputedStyle(el).transform);
    out.set(el.dataset.cle!, { x: el.offsetLeft + t.e, y: el.offsetTop + t.f });
  }
  return out;
}

/** Fait glisser chaque enfant de son ancienne place à la nouvelle ; un nouveau venu apparaît en fondu. */
function glisser(parent: HTMLElement, avant: Places) {
  if (reduit() || document.hidden) return;
  for (const el of parent.querySelectorAll<HTMLElement>(":scope > [data-cle]")) {
    const p = avant.get(el.dataset.cle!), dx = p ? p.x - el.offsetLeft : 0, dy = p ? p.y - el.offsetTop : 0;
    if (!p) el.animate([{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }], { duration: 240, easing: COURBE });
    else if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 360, easing: COURBE });
  }
}

/** Places retenues d'un affichage à l'autre, même si la page a été quittée entre-temps. */
const souvenirs = new Map<string, Places>();
/** Anime une liste dont l'ordre a changé depuis son dernier affichage. */
export function useGlissement<T extends HTMLElement>(ref: RefObject<T>, nom: string, ordre: string) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const avant = souvenirs.get(nom);
    if (avant?.size) glisser(el, avant);
    return () => { souvenirs.set(nom, mesurer(el)); };
  }, [ref, nom, ordre]);
}
