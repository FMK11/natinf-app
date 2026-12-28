import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { Etat, Fiches, Liens } from "@/components/commun";
import { Segments } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import { PROFILS } from "@/data/contenus";
import { icone } from "@/data/icones";
import { dateFr } from "@/lib/data";
import { useBase } from "@/lib/hooks";
import { estInstallee } from "@/lib/installation";
import { LIENS_OUTILS } from "./ToolsPage";
import type { Nature, Row } from "@/lib/types";
import { cn } from "@/lib/utils";

const NATURES = [["", "Tout"], ["contravention", "Contraventions"], ["delit", "Délits"], ["crime", "Crimes"]] as const;
const EXEMPLES = ["feu rouge", "téléphone", "alcoolémie", "21526", "R412-6-1", "dépôt ordures"];

export function SearchPage() {
  const { data: base, ...etat } = useBase();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "", nature = (params.get("nature") ?? undefined) as Nature | undefined;
  const profil = PROFILS.find((p) => p.id === params.get("profil"));
  const input = useRef<HTMLInputElement>(null);
  const set = (k: string, v?: string) => setParams((p) => { if (v) p.set(k, v); else p.delete(k); return p; }, { replace: true });

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) || (e.key === "k" && (e.ctrlKey || e.metaKey))) { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  const recherche = useDeferredValue(q);
  const hits = useMemo(() => (recherche.trim() || profil || nature ? base?.search(recherche, nature, profil?.motifs) : undefined), [base, recherche, nature, profil]);

  return (
    <div className="space-y-6">
      <section className="bandeau -mt-[6.25rem] pt-[4.75rem] text-white sm:-mt-[7.25rem]">
        <div className={cn("grid gap-10 py-8 sm:pt-14 lg:gap-16", hits ? "sm:pb-10" : "sm:pb-14 lg:grid-cols-[minmax(0,1fr)_24rem]")}>
          <div className="space-y-5">
            <h1 className="max-w-[16ch] text-4xl sm:text-6xl sm:leading-[1.06]">Trouver une infraction et son texte</h1>
            <div className="relative max-w-2xl">
              <Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
              <input ref={input} type="search" value={q} onChange={(e) => set("q", e.target.value)} aria-label="Numéro NATINF, mots ou article de loi" placeholder="Numéro, mots ou article" autoComplete="off" enterKeyHint="search"
                className="h-16 w-full rounded-full bg-card pl-13 pr-14 text-lg text-foreground placeholder:text-muted-foreground focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-or [&::-webkit-search-cancel-button]:hidden" />
              {q ? <button onClick={() => { set("q"); input.current?.focus(); }} aria-label="Effacer" className="absolute right-3 top-3 grid size-10 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-5" /></button>
                : <kbd aria-hidden="true" className="pointer-events-none absolute right-5 top-5 hidden h-6 min-w-6 place-items-center rounded border border-border font-sans text-sm text-muted-foreground pointer-fine:grid">/</kbd>}
            </div>
            {!hits && <>
              <p className="flex flex-wrap items-center gap-2">
                {EXEMPLES.map((e) => <button key={e} onClick={() => set("q", e)} className="h-10 rounded-full border border-white/30 px-4 text-sm hover:border-white/70 hover:bg-white/10 focus-visible:outline-or">{e}</button>)}
              </p>
              <p className="text-white/75">Codes NATINF, articles de loi et calculateurs, même sans réseau.</p>
            </>}
          </div>
          {!hits && <Nomenclature rows={base?.rows} onChoix={(n) => set("nature", n)} />}
        </div>
      </section>
      <Etat {...etat} />
      {hits && (
        <div className="space-y-4">
          <Segments label="Nature" value={nature ?? ""} onChange={(v) => set("nature", v || undefined)} options={NATURES} />
          {profil && (
            <div className="panneau flex items-center justify-between gap-4 py-1 pl-4 pr-1 text-sm">
              <span>Limité à : <strong className="font-semibold">{profil.name}</strong></span>
              <Button variant="ghost" size="sm" onClick={() => set("profil")}>Retirer</Button>
            </div>
          )}
          {hits.length ? <>
            <p role="status" className="text-sm text-muted-foreground">{hits.length.toLocaleString("fr-FR")} résultat{hits.length > 1 && "s"}</p>
            <Fiches key={`${recherche}${nature}${profil?.id}`} items={hits} />
          </> : <p role="status" className="py-8 text-sm text-muted-foreground">Aucune infraction pour « {recherche} ». Essayez un mot plus court ou le numéro d'article.</p>}
        </div>
      )}
      {base && !hits && (
        <div className="space-y-12 pt-4 sm:pt-6">
          <section className="space-y-5">
            <div className="flex items-baseline justify-between gap-4"><h2 className="sm:text-2xl">Par métier</h2><Link to="/parcourir" className="lien text-sm">Thèmes et catégories</Link></div>
            <Liens colonnes items={PROFILS.map((p) => ({ to: `/?profil=${p.id}`, titre: p.name, detail: p.description, icon: icone(p.id) }))} />
          </section>
          <section className="space-y-5">
            <h2 className="sm:text-2xl">Outils</h2>
            <Liens colonnes items={LIENS_OUTILS} />
          </section>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {base.rows.length.toLocaleString("fr-FR")} infractions, liste du ministère de la Justice publiée le {dateFr(base.publieLe)}
            {!estInstallee() && <>. <Link to="/plus" className="lien">Installer l'app sur l'écran d'accueil</Link></>}
          </p>
        </div>
      )}
    </div>
  );
}

const BLOCS = [["contravention", "C", "Contraventions"], ["delit", "D", "Délits"], ["crime", "K", "Crimes"]] as const;

/** Répartition réelle de la liste officielle ; chaque ligne ouvre les codes de cette nature. */
function Nomenclature({ rows, onChoix }: { rows?: Row[]; onChoix: (n: Nature) => void }) {
  const totaux = useMemo(() => BLOCS.map(([n]) => rows?.filter((r) => r[1] === n).length ?? 0), [rows]);
  if (!rows) return <div className="h-72" />;
  return (
    <div className="self-center motion-safe:animate-apparition">
      <div aria-hidden="true" className="flex h-2 gap-1">{BLOCS.map(([n], i) => <span key={n} className="rounded-sm" style={{ flexGrow: totaux[i], background: `var(--${n})` }} />)}</div>
      <ul className="mt-3 divide-y divide-white/12">
        {BLOCS.map(([n, s, l], i) => (
          <li key={n}><button onClick={() => onChoix(n)} className="group flex w-full items-center gap-4 py-3.5 text-left focus-visible:outline-or">
            <span aria-hidden="true" className="grid size-9 place-items-center rounded-lg font-bold" style={{ background: `var(--${n})`, color: `var(--${n}-texte)` }}>{s}</span>
            <span className="flex-1 text-white/80 group-hover:text-white">{l}</span>
            <span className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{totaux[i].toLocaleString("fr-FR")}</span>
          </button></li>
        ))}
      </ul>
    </div>
  );
}
