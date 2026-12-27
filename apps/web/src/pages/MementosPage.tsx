import { useParams } from "react-router-dom";
import { Download, Printer } from "lucide-react";
import { ARevoir, Etat, Fiches, Liens, Retour } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { MEMENTOS } from "@/data/contenus";
import { icone } from "@/data/icones";
import { useBase } from "@/lib/hooks";
import type { Infraction } from "@/lib/data";

export function MementosPage() {
  const { id } = useParams();
  const { data: base, ...etat } = useBase();
  const m = MEMENTOS.find((x) => x.id === id);
  if (!m) return (
    <div className="space-y-6">
      <h1>Mémentos</h1>
      <p className="text-muted-foreground">Sélections à imprimer ou à emporter en PDF</p>
      <Liens colonnes items={MEMENTOS.map((x) => ({ to: `/mementos/${x.id}`, titre: x.title, detail: `${x.subtitle} (${x.natinfs.length})`, icon: icone(x.id) }))} />
    </div>
  );
  const items = m.natinfs.map((n) => base?.get(n)).filter((x): x is Infraction => Boolean(x));
  return (
    <div className="space-y-4">
      <Retour to="/mementos">Mémentos</Retour>
      <h1>{m.title}</h1>
      <p className="text-sm text-muted-foreground">{m.subtitle}</p>
      {base ? <>
        <ARevoir alertes={base.alertes(`memento:${m.id}`)} />
        <div className="no-print flex gap-2">
          <Button onClick={async () => (await import("@/lib/pdf")).pdfMemento(m.id, m.title, items, base.publieLe)}><Download className="size-4" />PDF</Button>
          <Button variant="outline" onClick={() => print()}><Printer className="size-4" />Imprimer</Button>
        </div>
        <Fiches items={items} />
      </> : <Etat {...etat} />}
    </div>
  );
}
