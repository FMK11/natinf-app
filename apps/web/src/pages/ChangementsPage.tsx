import { useState } from "react";
import { Link } from "react-router-dom";
import { Cartouche, Etat } from "@/components/commun";
import { Segments } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import { dateFr, getChangements } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import type { Change } from "@/lib/types";

const TYPES: [Change["type"], string][] = [["ajout", "Créées"], ["modification", "Modifiées"], ["suppression", "Supprimées"]];

export function ChangementsPage() {
  const { data, ...etat } = useAsync(getChangements, []);
  const [type, setType] = useState<Change["type"]>("ajout");
  const [n, setN] = useState(50);
  const base = useBase().data;
  if (!data) return <Etat {...etat} />;
  const items = data.changes.filter((c) => c.type === type);
  return (
    <div className="space-y-6">
      <h1>Derniers changements</h1>
      <p className="text-sm text-muted-foreground">Écarts entre la liste publiée le {dateFr(data.publieLe)} et la précédente. Le contenu des textes est dans <Link className="lien" to="/nouvelles-lois">Nouvelles lois</Link>.</p>
      <Segments label="Type de changement" value={type} onChange={(t) => { setType(t); setN(50); }} options={TYPES.map(([id, l]) => [id, `${l} (${data.changes.filter((c) => c.type === id).length})`] as const)} />
      <ul className="panneau divide-y divide-border overflow-hidden text-sm">
        {items.slice(0, n).map((c) => {
          const corps = <><span><Cartouche n={c.n} nature={base?.get(c.n)?.nature ?? "autre"} classe={base?.get(c.n)?.classe ?? 0} /></span><span className="min-w-0 flex-1 sm:pt-1"><span className="libelle block">{c.q}</span>{c.champs && <span className="mt-1 block text-muted-foreground">Modifié : {c.champs.join(", ")}</span>}</span></>;
          const cls = "flex flex-col gap-2 px-4 py-4 sm:flex-row sm:gap-5";
          return <li key={c.n}>{type === "suppression" ? <div className={cls}>{corps}</div> : <Link to={`/infraction/${c.n}`} className={`${cls} hover:bg-muted/60`}>{corps}</Link>}</li>;
        })}
      </ul>
      {items.length > n && <Button variant="outline" className="w-full" onClick={() => setN(n + 100)}>Afficher la suite ({items.length - n})</Button>}
    </div>
  );
}
