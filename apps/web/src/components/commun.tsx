import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ChevronDown, ChevronRight, ExternalLink, TriangleAlert, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dateFr, libelleNature, sigle, teinte, type ArticleTexte, type Infraction } from "@/lib/data";
import type { Alerte, Nature } from "@/lib/types";
import { cn } from "@/lib/utils";

export function NatureLabel({ nature, classe }: { nature: Nature; classe: number }) {
  return <span className="text-sm font-medium text-muted-foreground">{libelleNature(nature, classe)}</span>;
}

/** Plaque NATINF : C1 à C4 vert, C5 ambre, D orange, K rouge. Le sigle est lu avec la nature en toutes lettres. */
export function Cartouche({ n, nature, classe, grand }: { n: number; nature: Nature; classe: number; grand?: boolean }) {
  return <span className="cartouche shrink-0" data-teinte={teinte(nature, classe)} data-grand={grand || undefined}><abbr title={libelleNature(nature, classe)} className="no-underline">{sigle(nature, classe)}</abbr><span>{n}</span></span>;
}

/** Entrées de navigation : lignes sur téléphone, cartes sur trois colonnes au-delà avec `colonnes`. */
export function Liens({ items, colonnes }: { items: { to: string; titre: string; detail?: string; icon?: LucideIcon }[]; colonnes?: boolean }) {
  return (
    <ul className={cn("grid gap-2", colonnes && "sm:grid-cols-2 sm:gap-4 lg:grid-cols-3")}>
      {items.map(({ to, titre, detail, icon: Icon }) => (
        <li key={to}><Link to={to} className={cn("panneau group flex h-full min-h-16 items-center gap-4 px-4 py-3 hover:border-accent", colonnes && "sm:flex-col sm:items-start sm:p-5")}>
          {Icon && <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-fond text-accent transition-colors duration-150 group-hover:bg-bouton group-hover:text-bouton-texte"><Icon className="size-5" strokeWidth={1.75} /></span>}
          <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{titre}</span>{detail && <span className="mt-0.5 block text-sm leading-normal text-muted-foreground">{detail}</span>}</span>
          <ChevronRight className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transform-none", colonnes && "sm:hidden")} />
        </Link></li>
      ))}
    </ul>
  );
}

export function Fiches({ items, pas = 40 }: { items: Infraction[]; pas?: number }) {
  const [n, setN] = useState(pas);
  return (
    <>
      <ul className="panneau divide-y divide-border overflow-hidden">
        {items.slice(0, n).map((h) => (
          <li key={h.natinf}>
            <Link to={`/infraction/${h.natinf}`} className="flex flex-col gap-2 px-4 py-4 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:flex-row sm:gap-5">
              <span className="flex shrink-0 items-center gap-3 whitespace-nowrap sm:w-72 sm:self-start"><Cartouche n={h.natinf} nature={h.nature} classe={h.classe} /><NatureLabel nature={h.nature} classe={h.classe} /></span>
              <span className="libelle line-clamp-3 min-w-0 flex-1 sm:pt-1">{h.qualification}</span>
            </Link>
          </li>
        ))}
      </ul>
      {items.length > n && (
        <Button variant="outline" className="w-full" onClick={() => setN(n + 100)}>
          Afficher la suite ({(items.length - n).toLocaleString("fr-FR")})
        </Button>
      )}
    </>
  );
}

export function Retour({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to} className="no-print -ml-1 inline-flex h-10 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{children}</Link>;
}

export function Etat({ loading, error, reload }: { loading: boolean; error?: string; reload: () => void }) {
  if (error) return (
    <div role="alert" className="panneau space-y-3 p-4 text-sm"><p>{error}</p><Button size="sm" variant="outline" onClick={reload}>Réessayer</Button></div>
  );
  return loading ? (
    <div role="status" className="panneau divide-y divide-border">
      <span className="sr-only">Chargement</span>
      {[0, 1, 2].map((i) => <div key={i} className="flex gap-5 px-4 py-5"><div className="h-7 w-17 rounded-md bg-muted" /><div className="flex-1 space-y-2 pt-1"><div className="h-3 rounded bg-muted" /><div className="h-3 w-3/5 rounded bg-muted" /></div></div>)}
    </div>
  ) : null;
}

/** Signal de la veille : le contenu s'appuie sur une source officielle qui a changé. */
export function ARevoir({ alertes }: { alertes: Alerte[] }) {
  if (!alertes.length) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-2xl border border-alerte/50 bg-alerte/10 p-4 text-sm">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-alerte" />
      <div className="space-y-1">
        <p className="font-semibold">À revérifier avant usage</p>
        <p>Une source officielle a changé depuis la dernière relecture. Consultez Légifrance.</p>
        <ul className="text-muted-foreground">
          {alertes.map((a) => <li key={a.ref}>{a.type === "natinf" ? `NATINF ${a.ref}` : a.ref.replace(":", " ")} : {a.message.toLowerCase()}</li>)}
        </ul>
      </div>
    </div>
  );
}

/** Les articles cités dans un texte de loi deviennent des liens : ils ouvrent les infractions qui s'appuient dessus. */
function TexteDeLoi({ texte }: { texte: string }) {
  return texte.split(/(\b[LRD]\. ?\d+(?:-\d+)+|(?<=\barticles? )\d+(?:-\d+)+)/).map((t, i) => (i % 2 ? <Link key={i} to={`/?q=${t.replace(/[. ]/g, "")}`} className="lien" title="Voir les infractions liées à cet article">{t}</Link> : t));
}

export function Article({ a }: { a: ArticleTexte & { ancien?: boolean } }) {
  const lien = <a href={a.url} target="_blank" rel="noreferrer" className="lien inline-flex items-center gap-1.5">Voir sur Légifrance<ExternalLink className="size-3.5" /></a>;
  const titre = <><strong className="font-semibold">Article {a.numero}</strong>{a.ancien && a.texte && <span className="etiquette mx-2" data-teinte="c5">Rédaction d'époque</span>} <span className="text-muted-foreground">{a.codeName}</span></>;
  if (!a.texte?.texte) return <div className="space-y-1 px-4 py-3 text-sm"><p>{titre}</p>{lien}</div>;
  return (
    <details className="group text-sm">
      <summary className="flex min-h-14 list-none items-center justify-between gap-4 px-4 py-3 hover:bg-muted/60 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden"><span>{titre}</span><ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" /></summary>
      <div className="space-y-3 px-4 pb-5 motion-safe:animate-entree">
        <p className="text-muted-foreground">{a.ancien ? `Version en vigueur du ${dateFr(a.texte.debut)} au ${dateFr(a.texte.fin!)}` : `Version en vigueur depuis le ${dateFr(a.texte.debut)}`}{!a.ancien && (a.texte.next ?? a.texte.fin) && `, changement prévu le ${dateFr((a.texte.next ?? a.texte.fin)!)}`}</p>
        <p className="max-w-prose whitespace-pre-line text-[0.9375rem] leading-relaxed"><TexteDeLoi texte={a.texte.texte} /></p>
        {lien}
      </div>
    </details>
  );
}
