import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { Etat, Fiches } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { PROFILS } from "@/data/contenus";
import { dateFr } from "@/lib/data";
import { useBase } from "@/lib/hooks";
import { estInstallee } from "@/lib/installation";
import type { Nature } from "@/lib/types";
import { cn } from "@/lib/utils";

const NATURES: { key?: Nature; label: string }[] = [
  { label: "Tout" }, { key: "contravention", label: "Contraventions" }, { key: "delit", label: "Délits" }, { key: "crime", label: "Crimes" },
];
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
  const hits = useMemo(() => (recherche.trim() || profil ? base?.search(recherche, nature, profil?.motifs) : undefined), [base, recherche, nature, profil]);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Rechercher une infraction</h1>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <input ref={input} type="search" value={q} onChange={(e) => set("q", e.target.value)} aria-label="Numéro NATINF, mots ou article de loi" placeholder="Numéro, mots ou article" autoComplete="off"
          className="champ h-14 rounded-xl pl-12 pr-12 text-lg [&::-webkit-search-cancel-button]:hidden" />
        {q && <button onClick={() => { set("q"); input.current?.focus(); }} aria-label="Effacer" className="absolute right-2 top-2 grid size-10 place-items-center rounded-lg text-muted-foreground hover:text-foreground"><X className="size-5" /></button>}
      </div>
      <div role="group" aria-label="Nature" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {NATURES.map((f) => (
          <button key={f.label} onClick={() => set("nature", f.key)} aria-pressed={nature === f.key}
            className={cn("h-9 shrink-0 rounded-lg border px-3 text-sm", nature === f.key ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>{f.label}</button>
        ))}
      </div>
      {profil && (
        <div className="panneau flex items-center justify-between gap-4 py-1 pl-4 pr-1 text-sm">
          <span>Limité à : <strong className="font-semibold">{profil.name}</strong></span>
          <Button variant="ghost" size="sm" onClick={() => set("profil")}>Retirer</Button>
        </div>
      )}
      <Etat {...etat} />
      {base && !hits && (
        <div className="space-y-8 pt-4">
          <div className="flex flex-wrap gap-2">
            {EXEMPLES.map((e) => <button key={e} onClick={() => set("q", e)} className="h-9 rounded-lg bg-muted px-3 text-sm hover:text-primary">{e}</button>)}
          </div>
          <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">
            {base.rows.length.toLocaleString("fr-FR")} infractions de la liste du ministère de la Justice publiée le {dateFr(base.publieLe)}.{" "}
            <Link to="/parcourir" className="lien">Parcourir par thème ou par métier</Link>
            {!estInstallee() && <>, ou <Link to="/plus" className="lien">installer l'app sur l'écran d'accueil</Link></>}.
          </p>
        </div>
      )}
      {hits && (hits.length ? (
        <>
          <p role="status" className="text-sm text-muted-foreground">{hits.length.toLocaleString("fr-FR")} résultat{hits.length > 1 && "s"}</p>
          <Fiches key={`${recherche}${nature}${profil?.id}`} items={hits} />
        </>
      ) : <p role="status" className="py-8 text-sm text-muted-foreground">Aucune infraction pour « {recherche} ». Essayez un mot plus court ou le numéro d'article.</p>)}
    </div>
  );
}
