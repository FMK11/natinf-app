import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { Repli } from "@/components/commun";
import { Champ } from "@/components/formulaire";
import { Codes, Photo, Rubrique } from "@/components/vehicules";
import { ANCIENS, CARROSSERIES, chercher, DEMARCHES, ENERGIES, GENRES, INFRACTIONS, MENTIONS, PLAN, PRECISIONS, PROVISOIRES, RUBRIQUES, SUITE_RUBRIQUE, type Delai, type Ligne } from "@/data/carte-grise";
import { reference } from "@/lib/articles";
import { cn } from "@/lib/utils";

export const Lignes = ({ items, notes = PRECISIONS }: { items: { code: string; nom: string; case?: string }[]; notes?: Record<string, string> }) => (
  <dl className="divide-y divide-border text-sm">
    {items.map((x) => { const suite = SUITE_RUBRIQUE[x.code]; return (
      <div key={x.code + x.case} className="grid grid-cols-[5.5rem_1fr] gap-x-3 px-5 py-3 sm:px-6">
        <dt className="break-words font-mono font-semibold leading-relaxed">{x.code}</dt>
        <dd className="max-w-prose leading-relaxed">{x.nom}{notes[x.code] && <span className="mt-1 block">{notes[x.code]}</span>}{x.case && x.case !== "Case" && <span className="block text-muted-foreground">{x.case}</span>}{suite && <Link className="lien flex min-h-11 items-center" to={suite.to}>{suite.titre}</Link>}</dd>
      </div>
    ); })}
  </dl>
);
export const versItems = (l: Ligne[]) => l.map(([code, nom]) => ({ code, nom }));

export const Delais = ({ items }: { items: Delai[] }) => (
  <ul className="panneau divide-y divide-border overflow-hidden text-sm">
    {items.map((d) => <li key={d.titre} className="grid gap-x-4 gap-y-1 px-5 py-4 sm:grid-cols-[9rem_1fr] sm:px-6"><p className="text-xl font-bold tracking-tight">{d.valeur}</p><div className="max-w-prose space-y-1 leading-relaxed"><h3 className="text-base font-semibold leading-snug">{d.titre}</h3><p>{d.detail}</p><p className="text-muted-foreground">{reference(d.article)}</p></div></li>)}
  </ul>
);

const NOMS = new Map(RUBRIQUES.flatMap((r) => r.lignes));
const LARGEURS = { 1: "col-span-1", 2: "col-span-2", 3: "col-span-3", 4: "col-span-4" } as const;

/** La carte dessinée, chaque case à sa place. Toucher une case ouvre son sens juste dessous. */
function Plan() {
  const [ouverte, setOuverte] = useState<string | null>(null);
  return (
    <div className="panneau overflow-hidden">
      <p className="border-b border-border px-5 py-3 text-center text-sm font-semibold">Certificat d'immatriculation</p>
      <div className="grid grid-cols-4 gap-px bg-border">
        {PLAN.map((ligne) => { const code = ligne.find(([c]) => c === ouverte)?.[0]; return (
          <Fragment key={ligne[0][0]}>
            {ligne.map(([c, l]) => (
              <button key={c} type="button" aria-expanded={c === ouverte} onClick={() => setOuverte(c === ouverte ? null : c)} className={cn("flex min-h-11 min-w-0 items-center gap-3 bg-card px-3 text-left text-sm transition-colors duration-150 hover:bg-muted focus-visible:-outline-offset-2 aria-expanded:bg-muted sm:px-4", LARGEURS[l])}>
                <span className="shrink-0 font-mono font-semibold">{c}</span>
                <span className={cn("truncate text-muted-foreground", l === 1 && "sr-only")}>{NOMS.get(c)}</span>
              </button>
            ))}
            {code && <div className="col-span-4 bg-card"><Lignes items={[{ code, nom: NOMS.get(code)! }]} /></div>}
          </Fragment>
        ); })}
      </div>
    </div>
  );
}

export function CarteGrise() {
  const [q, setQ] = useState("");
  const cherche = q.trim() !== "", trouves = chercher(q);
  return (
    <>
      <div className="space-y-3">
        <Champ label="Chercher dans la carte grise" aide="Case (P.3), abréviation (VASP, GO) ou mot (places)"><input className="champ" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></Champ>
        <p role="status" className={cherche ? "text-sm text-muted-foreground" : "sr-only"}>{cherche && (trouves.length ? `${trouves.length} résultat${trouves.length > 1 ? "s" : ""}` : "Aucun résultat. Essayez la lettre de la case, par exemple J.1, ou un seul mot.")}</p>
        {trouves.length > 0 && <div className="panneau overflow-hidden"><Lignes items={trouves} /></div>}
      </div>
      {!cherche && <>
        <Rubrique titre="La carte, case par case">
          <p className="max-w-prose text-sm text-muted-foreground">Touchez une case pour lire son sens. Schéma des cases, relevé sur un spécimen de 2009.</p>
          <Plan />
          <div className="panneau max-w-72 overflow-hidden pb-3"><Photo id="carte-grise" className="aspect-[500/560]" /></div>
        </Rubrique>
        <Rubrique titre="Toutes les cases">
          <div className="space-y-3">
            {RUBRIQUES.map((r) => (
              <Repli key={r.titre} titre={r.titre} detail={r.lignes.length > 1 ? `${r.lignes[0][0]} à ${r.lignes[r.lignes.length - 1][0]}` : r.lignes[0][0]}>
                <Lignes items={versItems(r.lignes)} />
                {r.titre === "Mentions" && <ul className="list-disc space-y-1 border-t border-border py-4 pl-10 pr-5 text-sm leading-relaxed sm:pl-11">{MENTIONS.map((m) => <li key={m}>{m.replace(/-(?=numéro|date)/, " : ").replace(/^TE /, "Transport exceptionnel (TE) ")}</li>)}</ul>}
              </Repli>
            ))}
          </div>
        </Rubrique>
        <Rubrique titre="Abréviations">
          <div className="space-y-3">
            <Repli titre="Genre, case J.1" note={GENRES.length + ANCIENS.length}><Lignes items={versItems([...GENRES, ...ANCIENS])} /></Repli>
            <Repli titre="Carrosserie, case J.3" note={CARROSSERIES.length}><Lignes items={versItems(CARROSSERIES)} /></Repli>
            <Repli titre="Énergie, case P.3" note={ENERGIES.length}><Lignes items={versItems(ENERGIES)} /></Repli>
          </div>
        </Rubrique>
        <Rubrique titre="Rouler avec un titre provisoire"><Delais items={PROVISOIRES} /></Rubrique>
        <Rubrique titre="Délais à respecter"><Delais items={DEMARCHES} /></Rubrique>
        <Rubrique titre="Infractions">
          <div className="space-y-3">{INFRACTIONS.map((g) => <Repli key={g.titre} titre={g.titre} note={g.codes.length}><div className="px-5 py-3 sm:px-6"><Codes codes={g.codes} /></div></Repli>)}</div>
        </Rubrique>
      </>}
    </>
  );
}
