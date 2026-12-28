import { useParams } from "react-router-dom";
import { Download, Printer } from "lucide-react";
import { ARevoir, Etat, Fiches, Liens, Retour } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { icone } from "@/data/icones";
import { exporter } from "@/lib/exports";
import { useBase } from "@/lib/hooks";
import { useMementos } from "@/lib/mementos";
import type { Infraction } from "@/lib/data";

export function MementosPage() {
  const { id } = useParams();
  const { data: base, ...etat } = useBase();
  const { items: mementos, charge } = useMementos();
  const m = mementos.find((x) => x.id === id);
  // Un lien direct vers un mémento récent attend la réponse de la base
  if (!m && id && !charge) return <Etat loading reload={() => undefined} />;
  if (!m) return (
    <div className="space-y-6">
      <h1>Mémentos</h1>
      <p className="text-muted-foreground">{id ? "Ce mémento n'existe plus. Voici les autres." : "Sélections à imprimer ou à emporter en PDF"}</p>
      <Liens colonnes items={mementos.map((x) => ({ to: `/mementos/${x.id}`, titre: x.title, detail: x.subtitle ? `${x.subtitle} (${x.natinfs.length})` : `${x.natinfs.length} infraction${x.natinfs.length > 1 ? "s" : ""}`, icon: icone(x.id) }))} />
    </div>
  );
  const items = m.natinfs.map((n) => base?.get(n)).filter((x): x is Infraction => Boolean(x));
  return (
    <div className="space-y-4">
      <Retour to="/mementos">Mémentos</Retour>
      <h1>{m.title}</h1>
      <p className="text-sm text-muted-foreground">{m.subtitle}</p>
      {base ? <>
        <ARevoir alertes={base.alertes(`memento:${m.id}`).filter((a) => a.type !== "natinf" || m.natinfs.includes(Number(a.ref)))} />
        <div className="no-print flex gap-2">
          <Button onClick={() => exporter(async () => (await import("@/lib/pdf")).pdfMemento(m.id, m.title, items, base.publieLe))}><Download className="size-4" />PDF</Button>
          <Button variant="outline" onClick={() => print()}><Printer className="size-4" />Imprimer</Button>
        </div>
        <Fiches items={items} />
      </> : <Etat {...etat} />}
    </div>
  );
}
