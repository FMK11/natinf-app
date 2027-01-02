import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Cartouche } from "@/components/commun";
import { Button } from "@/components/ui/button";
import type { Base } from "@/lib/data";
import { useGlissement, usePresence } from "@/lib/mouvement";
import { effacerRecentes, useRecentes } from "@/lib/recentes";

/** Dernières fiches ouvertes, à faire défiler sur le côté. Absent tant qu'aucune fiche n'a été ouverte. */
export function VuesRecemment({ base }: { base: Base }) {
  const ns = useRecentes(), fiches = ns.flatMap((n) => base.get(n) ?? []);
  // Le contenu reste affiché pendant la fermeture
  const [vues, setVues] = useState(fiches);
  if (fiches.length && fiches.map((f) => f.natinf).join() !== vues.map((f) => f.natinf).join()) setVues(fiches);
  const { ref, monte } = usePresence<HTMLElement>(fiches.length > 0, { opacity: 0, transform: "scale(0.98)" });
  const liste = useRef<HTMLUListElement>(null);
  useGlissement(liste, "recentes", vues.map((f) => f.natinf).join());
  if (!monte) return null;
  return (
    <section ref={ref} aria-labelledby="recentes" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id="recentes" className="sm:text-2xl">Vues récemment</h2>
        <Button variant="ghost" size="sm" aria-label="Effacer les fiches vues récemment" onClick={() => { effacerRecentes(); document.querySelector("main")?.focus({ preventScroll: true }); }}>Effacer</Button>
      </div>
      <ul ref={liste} className="relative -mx-4 flex snap-x gap-3 overflow-x-auto scroll-px-4 px-4 pb-3 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] pointer-coarse:[scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6">
        {vues.map((f) => (
          <li key={f.natinf} data-cle={f.natinf} className="w-60 shrink-0 snap-start">
            <Link to={`/infraction/${f.natinf}`} className="panneau flex h-full flex-col items-start gap-3 p-4 hover:border-accent focus-visible:-outline-offset-2">
              <Cartouche n={f.natinf} nature={f.nature} classe={f.classe} />
              <span className="libelle line-clamp-3">{f.qualification}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
