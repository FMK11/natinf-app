import { Link } from "react-router-dom";
import { Timer } from "lucide-react";
import { AVERTISSEMENT, enHeures, etatGav } from "@/lib/gav";
import { useGavs, useMaintenant } from "@/lib/gavs";

/** Dans l'en-tête tant qu'une garde à vue est en cours : la plus proche de son échéance, vert puis rouge à trois heures de la fin. */
export function DecompteEntete({ className = "", opaque = false }: { className?: string; opaque?: boolean }) {
  const l = useGavs(), maintenant = useMaintenant();
  if (!l.length) return null;
  const g = l[0], { reste, niveau } = etatGav(g, maintenant), mot = niveau === "depasse" ? "délai dépassé" : `reste ${enHeures(reste)}`;
  const puce = (
    <Link to={l.length > 1 ? "/gav" : `/gav/${g.id}`} data-teinte={niveau === "ok" ? "c14" : "crime"} aria-label={`Garde à vue, personne ${g.rang}, ${mot}${l.length > 1 ? `, ${l.length} gardes à vue en cours` : ""}`}
      className={`h-10 items-center gap-2 whitespace-nowrap rounded-full border border-(--teinte) bg-(--teinte-fond) px-3.5 text-sm font-semibold tabular-nums text-(--teinte) hover:bg-card ${className}`}>
      <Timer className="size-4 shrink-0" />GAV {niveau === "depasse" ? "dépassée" : enHeures(reste)}{l.length > 1 && <span className="font-normal">sur {l.length}</span>}
    </Link>
  );
  // Sous l'en-tête du téléphone, la page défile derrière la puce : il lui faut un fond plein
  return opaque ? <span className="rounded-full bg-background">{puce}</span> : puce;
}

export const Avertissement = () => (
  <section aria-labelledby="gav-avertissement" className="rounded-2xl border border-(--c5) bg-(--c5-fond) p-5 sm:p-6" data-teinte="c5">
    <h2 id="gav-avertissement" className="text-lg">Avertissement</h2>
    <div className="mt-2 max-w-[75ch] space-y-2 text-sm leading-relaxed">{AVERTISSEMENT.map((p) => <p key={p}>{p}</p>)}</div>
  </section>
);
