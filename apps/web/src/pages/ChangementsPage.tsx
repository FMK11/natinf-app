import { useState } from "react";
import { Link } from "react-router-dom";
import { Etat } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { dateFr, getChangements } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import type { Change } from "@/lib/types";
import { cn } from "@/lib/utils";

const TYPES: { id: Change["type"]; label: string }[] = [{ id: "ajout", label: "Créées" }, { id: "modification", label: "Modifiées" }, { id: "suppression", label: "Supprimées" }];

export function ChangementsPage() {
  const { data, ...etat } = useAsync(getChangements, []);
  const [type, setType] = useState<Change["type"]>("ajout");
  const [n, setN] = useState(50);
  if (!data) return <Etat {...etat} />;
  const items = data.changes.filter((c) => c.type === type);
  return (
    <div className="space-y-4">
      <h1>Derniers changements</h1>
      <p className="text-sm text-muted-foreground">Écarts entre la liste publiée le {dateFr(data.publieLe)} et la précédente</p>
      <div className="flex gap-2">
        {TYPES.map((t) => <button key={t.id} aria-pressed={type === t.id} onClick={() => { setType(t.id); setN(50); }} className={cn("h-9 rounded-lg border px-3 text-sm tabular-nums", type === t.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted")}>{t.label} {data.changes.filter((c) => c.type === t.id).length}</button>)}
      </div>
      <ul className="panneau divide-y divide-border overflow-hidden text-sm">
        {items.slice(0, n).map((c) => {
          const corps = <><span className="text-right font-semibold tabular-nums text-primary">{c.n}</span><span>{c.q}{c.champs && <span className="block text-muted-foreground">Modifié : {c.champs.join(", ")}</span>}</span></>;
          const cls = "grid grid-cols-[3.5rem_1fr] gap-4 px-4 py-3";
          return <li key={c.n}>{type === "suppression" ? <div className={cls}>{corps}</div> : <Link to={`/infraction/${c.n}`} className={cn(cls, "hover:bg-muted")}>{corps}</Link>}</li>;
        })}
      </ul>
      {items.length > n && <Button variant="outline" className="w-full" onClick={() => setN(n + 100)}>Afficher la suite ({items.length - n})</Button>}
    </div>
  );
}
