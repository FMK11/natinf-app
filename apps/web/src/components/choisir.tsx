import { useDeferredValue, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Link } from "react-router-dom";
import { Cartouche } from "@/components/commun";
import { Champ } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import type { Base } from "@/lib/data";

/** Recherche d'une infraction à ajouter, puis liste de celles qui sont retenues. */
export function ChoisirInfractions({ base, codes, onChange, label = "Ajouter une infraction", max = 40 }: { base: Base; codes: number[]; onChange: (codes: number[]) => void; label?: string; max?: number }) {
  const [q, setQ] = useState(""), cherche = useDeferredValue(q.trim());
  const trouves = useMemo(() => (cherche.length > 1 ? base.search(cherche).slice(0, 6) : []), [cherche, base]);
  return (
    <div className="space-y-4">
      <Champ label={label} aide="Numéro, mots ou article"><input className="champ" type="search" value={q} onChange={(e) => setQ(e.target.value)} disabled={codes.length >= max} autoComplete="off" /></Champ>
      {trouves.length > 0 && (
        <ul className="divide-y divide-border">
          {trouves.map((f) => { const deja = codes.includes(f.natinf); return (
            <li key={f.natinf} className="flex flex-wrap items-center gap-3 py-2 sm:flex-nowrap">
              <Cartouche n={f.natinf} nature={f.nature} classe={f.classe} />
              <span className="libelle line-clamp-2 min-w-0 flex-1 basis-48 leading-tight">{f.qualification}</span>
              <Button type="button" size="sm" variant="outline" disabled={deja} onClick={() => { onChange([...codes, f.natinf]); setQ(""); }}>{deja ? "Ajoutée" : "Ajouter"}</Button>
            </li>
          ); })}
        </ul>
      )}
      {cherche.length > 1 && !trouves.length && <p className="text-sm text-muted-foreground">Aucune infraction trouvée</p>}
      {codes.length > 0 && (
        <ul className="divide-y divide-border border-t border-border">
          {codes.map((n) => { const f = base.get(n); return (
            <li key={n} className="flex items-center gap-3 py-2">
              <Link to={`/infraction/${n}`} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 hover:underline">
                <Cartouche n={n} nature={f?.nature ?? "autre"} classe={f?.classe ?? 0} />
                <span className="libelle line-clamp-2 min-w-0 flex-1 basis-48 leading-tight">{f?.qualification ?? "Retirée de la liste officielle"}</span>
              </Link>
              <button type="button" aria-label={`Retirer ${n}`} onClick={() => onChange(codes.filter((x) => x !== n))} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><X className="size-4" /></button>
            </li>
          ); })}
        </ul>
      )}
    </div>
  );
}
