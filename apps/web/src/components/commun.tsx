import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ExternalLink, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dateFr, libelleNature, type ArticleTexte, type Infraction } from "@/lib/data";
import type { Alerte, Nature } from "@/lib/types";
import { cn } from "@/lib/utils";

const TEINTE: Record<Nature, string> = { contravention: "text-contravention", delit: "text-delit", crime: "text-crime", autre: "text-muted-foreground" };

export function NatureLabel({ nature, classe }: { nature: Nature; classe: number }) {
  return <span className={cn("text-sm font-medium", TEINTE[nature])}>{libelleNature(nature, classe)}</span>;
}

export function Fiches({ items, pas = 40 }: { items: Infraction[]; pas?: number }) {
  const [n, setN] = useState(pas);
  return (
    <>
      <ul className="panneau divide-y divide-border overflow-hidden">
        {items.slice(0, n).map((h) => (
          <li key={h.natinf}>
            <Link to={`/infraction/${h.natinf}`} className="grid grid-cols-[3.5rem_1fr] gap-4 px-4 py-3 hover:bg-muted">
              <span className="text-right font-semibold tabular-nums text-primary">{h.natinf}</span>
              <span className="min-w-0">
                <NatureLabel nature={h.nature} classe={h.classe} />
                <span className="line-clamp-3 text-sm leading-normal">{h.qualification}</span>
              </span>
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
  return <Link to={to} className="no-print inline-flex h-9 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />{children}</Link>;
}

export function Etat({ loading, error, reload }: { loading: boolean; error?: string; reload: () => void }) {
  if (error) return (
    <div role="alert" className="panneau space-y-3 p-4 text-sm"><p>{error}</p><Button size="sm" variant="outline" onClick={reload}>Réessayer</Button></div>
  );
  return loading ? <p role="status" className="py-8 text-sm text-muted-foreground">Chargement de la nomenclature</p> : null;
}

/** Signal de la veille : le contenu s'appuie sur une source officielle qui a changé. */
export function ARevoir({ alertes }: { alertes: Alerte[] }) {
  if (!alertes.length) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-xl border border-delit/50 bg-delit/10 p-4 text-sm">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-delit" />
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

export function Article({ a }: { a: ArticleTexte }) {
  const lien = <a href={a.url} target="_blank" rel="noreferrer" className="lien inline-flex items-center gap-1.5">Voir sur Légifrance<ExternalLink className="size-3.5" /></a>;
  const titre = <><strong className="font-semibold">Article {a.numero}</strong> <span className="text-muted-foreground">{a.codeName}</span></>;
  if (!a.texte?.texte) return <div className="space-y-1 px-4 py-3 text-sm"><p>{titre}</p>{lien}</div>;
  return (
    <details className="group text-sm">
      <summary className="px-4 py-3 hover:bg-muted">{titre}</summary>
      <div className="space-y-3 px-4 pb-4">
        <p className="text-muted-foreground">Version en vigueur depuis le {dateFr(a.texte.debut)}{(a.texte.next ?? a.texte.fin) && `, changement prévu le ${dateFr((a.texte.next ?? a.texte.fin)!)}`}</p>
        <p className="max-w-prose whitespace-pre-line leading-relaxed">{a.texte.texte}</p>
        {lien}
      </div>
    </details>
  );
}
