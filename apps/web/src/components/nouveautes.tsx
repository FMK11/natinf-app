import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Cartouche } from "@/components/commun";
import { ANNONCES_OUTILS } from "@/data/annonces";
import { NOUVELLES_LOIS } from "@/data/nouvelles-lois";
import { jourLocal } from "@/lib/carnet";
import { lireNouveautes } from "@/lib/compte";
import { dateFr, getChangements, type Base } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { automatiques, composer, RUBRIQUES, type LigneNouveaute, type Nouveaute, type Rubrique } from "@/lib/nouveautes";

const CLE = "natinf:nouveautes";
function gardees(): LigneNouveaute[] {
  try { const x: unknown = JSON.parse(localStorage.getItem(CLE) ?? "[]"); return Array.isArray(x) && x.every((l) => typeof l?.id === "string" && typeof l.titre === "string" && l.rubrique in RUBRIQUES && Array.isArray(l.natinfs)) ? x : []; } catch { return []; }
}

export function useAutomatiques(): Nouveaute[] | undefined {
  const { data, error } = useAsync(getChangements, []), jour = jourLocal();
  return useMemo(() => (data || error ? automatiques({ outils: ANNONCES_OUTILS, lois: NOUVELLES_LOIS, changements: data }, jour) : undefined), [data, error, jour]);
}

const TOUT: Partial<Record<Rubrique, [string, string]>> = { outils: ["/outils", "Tous les outils"], legislation: ["/nouvelles-lois", "Toutes les nouvelles lois"], natinf: ["/changements", "Toutes les infractions créées ou modifiées"] };

function Codes({ x, base, max }: { x: Nouveaute; base: Base; max: number }) {
  const fiches = x.natinfs.flatMap((n) => base.get(n) ?? []);
  if (!fiches.length) return null;
  return (
    <ul>
      {fiches.slice(0, max).map((f) => (
        <li key={f.natinf}><Link to={`/infraction/${f.natinf}`} className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted">
          <Cartouche n={f.natinf} nature={f.nature} classe={f.classe} /><span className="libelle line-clamp-3 min-w-0 flex-1 text-sm leading-tight">{f.qualification}</span>
        </Link></li>
      ))}
    </ul>
  );
}

function Ligne({ x, base, jour }: { x: Nouveaute; base: Base; jour: string }) {
  const liste = x.id.startsWith("natinf:"), titre = "font-semibold leading-snug";
  const date = x.id.startsWith("loi:") ? `${x.le > jour ? "À partir du" : "Depuis le"} ${dateFr(x.le)}` : liste ? `Liste officielle du ${dateFr(x.le)}` : "";
  return (
    <li className="space-y-1">
      {!x.lien ? <p className={titre}>{x.titre}</p>
        : x.lien.startsWith("/") ? <Link to={x.lien} className={`${titre} inline-block hover:underline`}>{x.titre}</Link>
        : <a href={x.lien} target="_blank" rel="noreferrer" className={`${titre} inline-flex items-center gap-1.5 hover:underline`}>{x.titre}<ExternalLink className="size-3.5 shrink-0" /></a>}
      {(date || x.detail) && <p className="whitespace-pre-line text-sm leading-normal text-muted-foreground">{[date, x.detail].filter(Boolean).join(". ")}</p>}
      <Codes x={x} base={base} max={liste || x.id.startsWith("perso-") ? 3 : 1} />
    </li>
  );
}

/** Encart de l'accueil. Absent s'il n'y a rien de neuf. */
export function Nouveautes({ base }: { base: Base }) {
  const autos = useAutomatiques(), jour = jourLocal();
  const [lignes, setLignes] = useState(gardees);
  useEffect(() => {
    let on = true;
    lireNouveautes().then((x) => {
      if (!x) return;
      try { localStorage.setItem(CLE, JSON.stringify(x)); } catch { /* stockage plein : l'encart reste lu en ligne */ }
      if (on) setLignes(x);
    }).catch(() => undefined);
    return () => { on = false; };
  }, []);
  if (!autos) return null;
  const rubriques = composer(autos, lignes, jour);
  if (!rubriques.length) return null;
  return (
    <section aria-labelledby="nouveautes" className="panneau overflow-hidden">
      <h2 id="nouveautes" className="border-b border-border px-5 py-3.5 sm:px-6">Nouveautés</h2>
      <div className={`grid gap-x-8 gap-y-6 px-5 py-5 sm:px-6 ${rubriques.length > 1 ? "md:grid-cols-2" : ""} ${rubriques.length === 3 ? "lg:grid-cols-3" : ""}`}>
        {rubriques.map(([r, items]) => { const tout = TOUT[r]; return (
          <div key={r} className="min-w-0 space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {tout ? <Link to={tout[0]} aria-label={tout[1]} className="-my-2 inline-flex min-h-10 items-center gap-1 hover:text-foreground">{RUBRIQUES[r]}<ChevronRight className="size-4" /></Link> : RUBRIQUES[r]}
            </h3>
            <ul className="space-y-4">{items.map((x) => <Ligne key={x.id} x={x} base={base} jour={jour} />)}</ul>
          </div>
        ); })}
      </div>
    </section>
  );
}
