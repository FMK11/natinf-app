import { Link } from "react-router-dom";
import { Timer } from "lucide-react";
import { AVERTISSEMENT, enHeures, etatGav } from "@/lib/gav";
import { useGavs, useMaintenant } from "@/lib/gavs";

/** Dans l'en-tête tant qu'une garde à vue est en cours : la plus proche de son échéance, vert puis rouge à trois heures de la fin. Sous 1280 px, l'icône remplace le mot « GAV ». */
export function DecompteEntete() {
  const l = useGavs(), maintenant = useMaintenant();
  if (!l.length) return null;
  const g = l[0], { reste, niveau } = etatGav(g, maintenant), mot = niveau === "depasse" ? "délai dépassé" : `reste ${enHeures(reste)}`;
  return (
    <Link to={l.length > 1 ? "/gav" : `/gav/${g.id}`} data-teinte={niveau === "ok" ? "c14" : "crime"} aria-label={`Garde à vue, personne ${g.rang}, ${mot}${l.length > 1 ? `, ${l.length} gardes à vue en cours` : ""}`}
      className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-(--teinte) bg-(--teinte-fond) px-3 text-sm font-semibold tabular-nums text-(--teinte) hover:bg-card xl:gap-2 xl:px-3.5">
      <Timer className="size-4 shrink-0" /><span className="max-xl:hidden">GAV</span>{niveau === "depasse" ? "dépassée" : enHeures(reste)}{l.length > 1 && <span className="font-normal"><span className="max-xl:hidden">sur </span><span className="xl:hidden">/ </span>{l.length}</span>}
    </Link>
  );
}

export const Avertissement = () => (
  <section aria-labelledby="gav-avertissement" className="rounded-2xl border border-(--c5) bg-(--c5-fond) p-5 sm:p-6" data-teinte="c5">
    <h2 id="gav-avertissement" className="text-lg">Avertissement</h2>
    <div className="mt-2 max-w-[75ch] space-y-2 text-sm leading-relaxed">{AVERTISSEMENT.map((p) => <p key={p}>{p}</p>)}</div>
  </section>
);
