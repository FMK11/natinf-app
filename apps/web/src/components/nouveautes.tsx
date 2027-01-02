import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, ExternalLink } from "lucide-react";
import { Cartouche } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { ANNONCES_OUTILS } from "@/data/annonces";
import { NOUVELLES_LOIS } from "@/data/nouvelles-lois";
import { jourLocal } from "@/lib/carnet";
import { lireNouveautes } from "@/lib/compte";
import { dateFr, getChangements, type Base } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { automatiques, composer, marquer, RUBRIQUES, type LigneNouveaute, type Nouveaute, type Rubrique } from "@/lib/nouveautes";

const CLE = "natinf:nouveautes";
function gardees(): LigneNouveaute[] {
  try { const x: unknown = JSON.parse(localStorage.getItem(CLE) ?? "[]"); return Array.isArray(x) && x.every((l) => typeof l?.id === "string" && typeof l.titre === "string" && l.rubrique in RUBRIQUES && Array.isArray(l.natinfs)) ? x : []; } catch { return []; }
}

const LUES = "natinf:nouveautes-lues";
function dejaLues(): string[] {
  try { const x: unknown = JSON.parse(localStorage.getItem(LUES) ?? "[]"); return Array.isArray(x) ? x.filter((i): i is string => typeof i === "string") : []; } catch { return []; }
}

export function useAutomatiques(): Nouveaute[] | undefined {
  const { data, error } = useAsync(getChangements, []), jour = jourLocal();
  return useMemo(() => (data || error ? automatiques({ outils: ANNONCES_OUTILS, lois: NOUVELLES_LOIS, changements: data }, jour) : undefined), [data, error, jour]);
}

const TOUT: Partial<Record<Rubrique, [string, string]>> = { outils: ["/outils", "Tous les outils"], legislation: ["/nouvelles-lois", "Toutes les nouvelles lois"], natinf: ["/changements", "Toutes les infractions créées ou modifiées"] };

function Codes({ x, base, lire }: { x: Nouveaute; base: Base; lire: () => void }) {
  const fiches = x.natinfs.flatMap((n) => base.get(n) ?? []);
  if (!fiches.length) return null;
  return (
    <ul>
      {fiches.slice(0, 3).map((f) => (
        <li key={f.natinf}><Link to={`/infraction/${f.natinf}`} onClick={lire} className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted">
          <Cartouche n={f.natinf} nature={f.nature} classe={f.classe} /><span className="libelle line-clamp-3 min-w-0 flex-1 text-sm leading-tight">{f.qualification}</span>
        </Link></li>
      ))}
    </ul>
  );
}

function Ligne({ x, base, jour, lue, lire }: { x: Nouveaute; base: Base; jour: string; lue: boolean; lire: () => void }) {
  const liste = x.id.startsWith("natinf:"), titre = "font-semibold leading-snug";
  const date = x.id.startsWith("loi:") ? `${x.le > jour ? "À partir du" : "Depuis le"} ${dateFr(x.le)}` : liste ? `Liste officielle du ${dateFr(x.le)}` : "";
  return (
    <li className="relative space-y-1">
      {!lue && <span className="absolute -left-3.5 top-2 size-2 rounded-full bg-primary"><span className="sr-only">Non lu</span></span>}
      {!x.lien ? <p className={titre}>{x.titre}</p>
        : x.lien.startsWith("/") ? <Link to={x.lien} onClick={lire} className={`${titre} inline-block hover:underline`}>{x.titre}</Link>
        : <a href={x.lien} onClick={lire} target="_blank" rel="noreferrer" className={`${titre} inline-flex items-center gap-1.5 hover:underline`}>{x.titre}<ExternalLink className="size-3.5 shrink-0" /></a>}
      {(date || x.detail) && <p className="whitespace-pre-line break-words text-sm leading-normal text-muted-foreground">{[date, x.detail].filter(Boolean).join(". ")}</p>}
      <Codes x={x} base={base} lire={lire} />
    </li>
  );
}

/** Encart de l'accueil. Absent s'il n'y a rien de neuf. */
export function Nouveautes({ base }: { base: Base }) {
  const autos = useAutomatiques(), jour = jourLocal();
  const [lignes, setLignes] = useState(gardees), [lues, setLues] = useState(dejaLues);
  const lire = (ids: string[]) => { const l = marquer(lues, ids); setLues(l); try { localStorage.setItem(LUES, JSON.stringify(l)); } catch { /* stockage plein : lues jusqu'à la fermeture */ } };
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
  const nonLues = rubriques.flatMap(([, l]) => l.map((x) => x.id)).filter((id) => !lues.includes(id));
  return (
    <section aria-labelledby="nouveautes" className="panneau overflow-hidden">
      <div className="flex min-h-14 items-center justify-between gap-4 border-b border-border pl-5 pr-3 sm:pl-6">
        <h2 id="nouveautes">Nouveautés</h2>
        {nonLues.length > 0 && <Button variant="ghost" size="sm" onClick={() => lire(nonLues)}>Tout marquer comme lu</Button>}
      </div>
      <div className={`grid gap-x-8 gap-y-6 px-5 py-5 sm:px-6 ${rubriques.length > 1 ? "md:grid-cols-2" : ""} ${rubriques.length === 3 ? "lg:grid-cols-3" : ""}`}>
        {rubriques.map(([r, items]) => { const tout = TOUT[r]; return (
          <div key={r} className="min-w-0 space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">
              {tout ? <Link to={tout[0]} onClick={() => lire(items.map((x) => x.id))} aria-label={tout[1]} className="-my-2 inline-flex min-h-10 items-center gap-1 hover:text-foreground">{RUBRIQUES[r]}<ChevronRight className="size-4" /></Link> : RUBRIQUES[r]}
            </h3>
            <ul className="space-y-4">{items.map((x) => <Ligne key={x.id} x={x} base={base} jour={jour} lue={lues.includes(x.id)} lire={() => lire([x.id])} />)}</ul>
          </div>
        ); })}
      </div>
    </section>
  );
}
