import { useDeferredValue, useEffect, useMemo, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Sparkles, X } from "lucide-react";
import { Etat, Fiches, flechesResultats, Liens } from "@/components/commun";
import { RechercheParFaits } from "@/components/faits";
import { Segments } from "@/components/formulaire";
import { Nouveautes } from "@/components/nouveautes";
import { VuesRecemment } from "@/components/recentes";
import { Button } from "@/components/ui/button";
import { PROFILS } from "@/data/contenus";
import { icone } from "@/data/icones";
import { dateFr, getChangements, teinte, type Teinte } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { LIENS_OUTILS } from "./ToolsPage";

type Filtre = Exclude<Teinte, "autre"> | "abroge";
const GRAVITES: [Filtre, string][] = [["c14", "Contraventions 1 à 4"], ["c5", "Contraventions 5e classe"], ["delit", "Délits"], ["crime", "Crimes"], ["abroge", "Supprimés"]];
const EXEMPLES = ["feu rouge", "téléphone", "alcoolémie", "21526", "R412-6-1", "dépôt ordures"];

export function SearchPage() {
  const { data: base, ...etat } = useBase();
  const changements = useAsync(getChangements, []).data;
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "", filtre = (GRAVITES.find(([g]) => g === params.get("gravite"))?.[0]), parFaits = params.get("mode") === "faits";
  const profil = PROFILS.find((p) => p.id === params.get("profil"));
  const input = useRef<HTMLInputElement>(null);
  const set = (k: string, v?: string) => setParams((p) => { if (v) p.set(k, v); else p.delete(k); return p; }, { replace: true });

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey;
      if (!input.current || document.querySelector("dialog[open]") || !(k || (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)))) return;
      e.preventDefault(); input.current.focus(); input.current.select();
    };
    // Avant la palette, qui laisse la main si le champ est déjà là
    addEventListener("keydown", f, true);
    return () => removeEventListener("keydown", f, true);
  }, []);

  const recherche = useDeferredValue(q);
  const abroge = filtre === "abroge";
  const hits = useMemo(() => (!abroge && (recherche.trim() || profil || filtre) ? base?.search(recherche, filtre as Teinte | undefined, profil?.motifs) : undefined), [base, recherche, filtre, abroge, profil]);
  const totaux = useMemo(() => {
    const t: Partial<Record<Filtre, number>> = { abroge: changements?.changes.filter((c) => c.type === "suppression").length };
    base?.rows.forEach((r) => { const g = teinte(r[1], r[2]); if (g !== "autre") t[g] = (t[g] ?? 0) + 1; });
    return t;
  }, [base, changements]);
  const accueil = !hits && !abroge && !parFaits;

  return (
    <div className="space-y-6" onKeyDown={flechesResultats}>
      <section className="space-y-5 sm:space-y-6">
        <h1 className={accueil ? "max-w-[18ch] text-4xl sm:text-5xl sm:leading-[1.08]" : "sr-only"}>Trouver une infraction et son texte</h1>
        <Segments label="Type de recherche" value={parFaits ? "faits" : "mots"} onChange={(v) => set("mode", v === "faits" ? "faits" : undefined)} options={[["mots", "Mots ou numéro"], ["faits", "Décrire les faits (IA)"]]} className="max-w-md" />
        {!parFaits && <>
          <div className="verre recherche flex h-16 items-center gap-3 pl-5 pr-2">
            <Search className="size-6 shrink-0 text-accent" />
            <input ref={input} type="search" value={q} onChange={(e) => set("q", e.target.value)} aria-label="Numéro NATINF, mots ou article de loi" placeholder="Numéro, mots ou article" autoComplete="off" enterKeyHint="search"
              className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-foreground/70 sm:text-xl [&::-webkit-search-cancel-button]:hidden" />
            {q ? <button onClick={() => { set("q"); input.current?.focus(); }} aria-label="Effacer" className="grid size-12 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-5" /></button>
              : <kbd aria-hidden="true" className="pointer-events-none mr-3 hidden h-7 min-w-7 place-items-center rounded-md border border-border px-2 font-sans text-sm text-muted-foreground pointer-fine:grid">{/Mac/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</kbd>}
          </div>
          <div role="group" aria-label="Gravité" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            <button type="button" className="pilule" data-teinte="tout" aria-pressed={!filtre} onClick={() => set("gravite")}>Tout</button>
            {GRAVITES.map(([g, nom]) => <button key={g} type="button" className="pilule" data-teinte={g} aria-pressed={filtre === g} onClick={() => set("gravite", filtre === g ? undefined : g)}><i />{nom}{totaux[g] !== undefined && <span className="font-normal tabular-nums">{totaux[g]!.toLocaleString("fr-FR")}</span>}</button>)}
          </div>
        </>}
        {accueil && <p className="flex flex-wrap items-center gap-2 text-sm"><span className="text-muted-foreground">Essayez</span>{EXEMPLES.map((e) => <button key={e} onClick={() => set("q", e)} className="h-10 rounded-full px-3 font-medium text-accent hover:bg-accent-fond">{e}</button>)}</p>}
      </section>
      <Etat {...etat} />
      {parFaits && base && <RechercheParFaits base={base} />}
      {!parFaits && abroge && changements && (
        <section className="space-y-4">
          <p className="max-w-prose text-sm text-muted-foreground">Codes retirés de la liste officielle publiée le {dateFr(changements.publieLe)}. Ne plus les utiliser.</p>
          <ul className="panneau divide-y divide-border overflow-hidden">
            {changements.changes.filter((c) => c.type === "suppression" && (!recherche.trim() || `${c.n} ${c.q}`.toLowerCase().includes(recherche.trim().toLowerCase()))).map((c) => (
              <li key={c.n} className="flex flex-col gap-2 px-4 py-4 sm:flex-row sm:gap-5"><span className="cartouche shrink-0 self-start line-through" data-teinte="abroge"><span aria-hidden="true">X</span><span>{c.n}</span></span><span className="libelle min-w-0 flex-1 sm:pt-1">{c.q}</span></li>
            ))}
          </ul>
        </section>
      )}
      {!parFaits && hits && (
        <div className="space-y-4">
          {profil && (
            <div className="panneau flex items-center justify-between gap-4 py-1 pl-4 pr-1 text-sm">
              <span>Limité à : <strong className="font-semibold">{profil.name}</strong></span>
              <Button variant="ghost" size="sm" onClick={() => set("profil")}>Retirer</Button>
            </div>
          )}
          {hits.length ? <>
            <p role="status" className="text-sm text-muted-foreground">{hits.length.toLocaleString("fr-FR")} résultat{hits.length > 1 && "s"}</p>
            <Fiches key={`${recherche}${filtre}${profil?.id}`} items={hits} />
          </> : (
            <div role="status" className="space-y-4 py-6">
              <p className="text-muted-foreground">Aucune infraction pour « {recherche} ». Essayez un mot plus court, le numéro d'article, ou décrivez les faits.</p>
              <Button variant="outline" onClick={() => set("mode", "faits")}><Sparkles className="size-4" />Décrire les faits</Button>
            </div>
          )}
        </div>
      )}
      {base && accueil && (
        <div className="space-y-12 pt-4 sm:pt-6">
          <VuesRecemment base={base} />
          <Nouveautes base={base} />
          <section className="space-y-5">
            <h2 className="sm:text-2xl">Outils</h2>
            <Liens colonnes items={LIENS_OUTILS} />
          </section>
          <section className="space-y-5">
            <div className="flex items-baseline justify-between gap-4"><h2 className="sm:text-2xl">Par métier</h2><Link to="/parcourir" className="lien text-sm">Thèmes et catégories</Link></div>
            <Liens colonnes items={PROFILS.map((p) => ({ to: `/?profil=${p.id}`, titre: p.name, detail: p.description, icon: icone(p.id) }))} />
          </section>
          <p className="text-sm leading-relaxed text-muted-foreground">{base.rows.length.toLocaleString("fr-FR")} infractions, liste du ministère de la Justice publiée le {dateFr(base.publieLe)}</p>
        </div>
      )}
    </div>
  );
}
