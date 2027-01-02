import { useDeferredValue, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ExternalLink, Search } from "lucide-react";
import { Cartouche, Etat } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { CODES_SP, MOTS_LARGES, TERMES, TERMES_SSMSI } from "@/data/glossaire";
import { reference } from "@/lib/articles";
import { dateFr, getGlossaire, type Base } from "@/lib/data";
import { assembler, chercherAbr, plat, type Abreviations, type Entree } from "@/lib/glossaire";
import { useAsync, useBase } from "@/lib/hooks";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""), PAS = 30;
const initiale = (t: string) => { const l = plat(t).replace(/[^a-z0-9]/g, "")[0]?.toUpperCase() ?? ""; return /[A-Z]/.test(l) ? l : "0-9"; };
const source = "lien inline-flex min-h-11 items-center gap-1.5";

function Terme({ e, base }: { e: Entree; base: Base }) {
  const fiches = e.codes.flatMap((n) => base.get(n) ?? []);
  return (
    <article className="panneau space-y-3 p-5 sm:p-6">
      <h2 className="flex flex-wrap items-center gap-2">{e.terme}{e.neuf && <span className="etiquette" data-teinte="c14">Nouveau</span>}</h2>
      {e.sp.map((d) => (
        <div key={d.id} className="text-sm leading-relaxed">
          <p className="max-w-prose whitespace-pre-line text-base">{d.texte}</p>
          <a className={source} href={`https://www.service-public.gouv.fr/particuliers/glossaire/${d.id}`} target="_blank" rel="noreferrer">Service-Public<ExternalLink className="size-3.5" /></a>
        </div>
      ))}
      {e.loi && e.cle && (
        <div className="text-sm leading-relaxed">
          <h3 className="font-semibold">Ce que dit la loi</h3>
          <blockquote className="mt-1 max-w-prose whitespace-pre-line border-l-2 border-border pl-4">{e.loi.texte}</blockquote>
          <a className={source} href={`https://www.legifrance.gouv.fr/codes/article_lc/${e.loi.id}`} target="_blank" rel="noreferrer">{reference(e.cle)}<ExternalLink className="size-3.5" /></a>
        </div>
      )}
      {e.ssmsi && (
        <p className="text-sm leading-relaxed">{!e.sp.length && !e.loi && <span className="block text-muted-foreground">Définition à lire sur le site du ministère de l'Intérieur.</span>}
          <a className={source} href={`https://statistiques.interieur.gouv.fr/ssmsi/glossaire/${e.ssmsi}`} target="_blank" rel="noreferrer">Glossaire du ministère de l'Intérieur<ExternalLink className="size-3.5" /></a>
        </p>
      )}
      {fiches.length > 0 && (
        <div className="border-t border-border pt-3">
          <h3 className="text-sm font-semibold">{fiches.length > 1 ? "Infractions liées" : "Infraction liée"}</h3>
          <ul className="mt-1">
            {fiches.map((f) => (
              <li key={f.natinf}><Link to={`/infraction/${f.natinf}`} className="-mx-2 flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted">
                <Cartouche n={f.natinf} nature={f.nature} classe={f.classe} /><span className="libelle min-w-0 flex-1 text-sm leading-tight">{f.qualification}</span>
              </Link></li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

function Sigles({ lignes, total }: { lignes: Abreviations["lignes"]; total?: () => void }) {
  return (
    <section aria-labelledby="abreviations" className="panneau space-y-3 p-5 sm:p-6">
      <h2 id="abreviations">Abréviations NATINF</h2>
      {[...new Set(lignes.map((l) => l[2]))].map((g) => (
        <div key={g}>
          {!total && <h3 className="text-sm font-semibold text-muted-foreground">{g}</h3>}
          <dl className={total ? "" : "lg:columns-2 lg:gap-x-10"}>
            {lignes.filter((l) => l[2] === g).map(([a, l]) => (
              <div key={a} className="grid break-inside-avoid grid-cols-[8.5rem_minmax(0,1fr)] gap-3 border-b border-border py-2 text-sm leading-snug last:border-0"><dt className="font-mono font-semibold [overflow-wrap:anywhere]">{a}</dt><dd>{l}</dd></div>
            ))}
          </dl>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-x-5">
        {total && <button type="button" className={source} onClick={total}>Toutes les abréviations</button>}
        <a className={source} href="https://www.justice.gouv.fr/documentation/ressources/liste-infractions-vigueur-nomenclature-natinf" target="_blank" rel="noreferrer">Ministère de la Justice<ExternalLink className="size-3.5" /></a>
      </div>
    </section>
  );
}

export function GlossairePage() {
  const { data: base, ...etatBase } = useBase(), { data, ...etat } = useAsync(getGlossaire, []);
  const [params, setParams] = useSearchParams(), [n, setN] = useState(PAS);
  const q = params.get("q") ?? "", lettre = params.get("lettre") ?? "", liees = params.has("liees"), abr = params.has("abr"), cherche = useDeferredValue(plat(q.trim()));
  const regler = (x: Record<string, string>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(x)) if (v) p.set(k, v); else p.delete(k);
    setParams(p, { replace: true }); setN(PAS);
  };
  const tous = useMemo(() => data && base && assembler(TERMES, TERMES_SSMSI, data, CODES_SP, MOTS_LARGES, base.rows.map((r) => [r[0], r[3]])), [data, base]);
  const lettres = useMemo(() => new Set(tous?.map((e) => initiale(e.terme))), [tous]);
  const vus = useMemo(() => {
    const l = tous?.filter((e) => (!lettre || initiale(e.terme) === lettre) && (!liees || e.codes.length));
    if (!l || !cherche) return l;
    if (/^\d+$/.test(cherche)) return l.filter((e) => e.codes.includes(Number(cherche)));
    const rang = (e: Entree) => { const t = plat(e.terme); return t === cherche ? 0 : t.startsWith(cherche) ? 1 : t.includes(cherche) ? 2 : e.sp.some((d) => plat(d.texte).includes(cherche)) ? 3 : 4; };
    return l.map((e) => [rang(e), e] as const).filter(([r]) => r < 4).sort((a, b) => a[0] - b[0]).map(([, e]) => e);
  }, [tous, cherche, lettre, liees]);
  const sigles = data?.abr && (abr || cherche) ? chercherAbr(data.abr.lignes, cherche) : [];
  return (
    <div className="space-y-6">
      <h1>Glossaire</h1>
      <p className="max-w-prose leading-relaxed text-muted-foreground">
        {tous && data ? `${tous.length.toLocaleString("fr-FR")} mots du droit et de la route. Définitions de Service-Public reprises telles quelles, relues le ${dateFr(data.controleLe)}, puis chaque mois.` : "Mots du droit et de la route, avec leur définition officielle."}
      </p>
      <div className="verre recherche flex h-14 max-w-2xl items-center gap-3 px-4">
        <Search className="size-5 shrink-0 text-accent" />
        <input type="search" value={q} onChange={(e) => regler({ q: e.target.value })} aria-label="Mot ou code NATINF" placeholder="Mot ou code NATINF" autoComplete="off" className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground" />
      </div>
      <Etat {...(etat.error || etat.loading ? etat : etatBase)} />
      {vus && <>
        <div role="group" aria-label="Filtrer" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" data-teinte="tout" className="pilule shrink-0" aria-pressed={liees} onClick={() => regler({ liees: liees ? "" : "1", abr: "" })}>Avec infraction</button>
          {data?.abr && <button type="button" data-teinte="tout" className="pilule shrink-0" aria-pressed={abr} onClick={() => regler({ abr: abr ? "" : "1", liees: "", lettre: "" })}>Abréviations NATINF</button>}
          {["", ...(lettres.has("0-9") ? ["0-9"] : []), ...ALPHABET].map((l) => (
            <button key={l} type="button" data-teinte="tout" aria-pressed={!abr && lettre === l} disabled={l !== "" && !lettres.has(l)} onClick={() => regler({ lettre: l, abr: "" })}
              className={`pilule shrink-0 justify-center disabled:pointer-events-none disabled:opacity-35 ${l.length === 1 ? "min-w-10 !px-0" : ""}`}>{l || "Toutes"}</button>
          ))}
        </div>
        {abr && <p role="status" className="text-sm text-muted-foreground">{sigles.length ? `${sigles.length} abréviation${sigles.length > 1 ? "s" : ""}` : `Aucune abréviation pour « ${q} ». Essayez un mot plus court.`}</p>}
        {sigles.length > 0 && <Sigles key={String(abr)} lignes={abr ? sigles : sigles.slice(0, 3)} total={abr ? undefined : () => regler({ abr: "1", liees: "", lettre: "", q: "" })} />}
        {!abr && <><p role="status" className="text-sm text-muted-foreground">{vus.length ? `${vus.length.toLocaleString("fr-FR")} mot${vus.length > 1 ? "s" : ""}` : sigles.length ? "Aucun autre résultat" : `Aucun mot${q && ` pour « ${q} »`}. Essayez un mot plus court, ou retirez les filtres.`}</p>
        <div className="grid items-start gap-3 lg:grid-cols-2">{vus.slice(0, n).map((e) => <Terme key={e.terme} e={e} base={base!} />)}</div>
        {vus.length > n && <Button variant="outline" className="w-full" onClick={() => setN(n + 60)}>Afficher la suite ({(vus.length - n).toLocaleString("fr-FR")})</Button>}</>}
      </>}
    </div>
  );
}
