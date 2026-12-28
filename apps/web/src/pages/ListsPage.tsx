import { useState } from "react";
import { CopyPlus, List, Star, Users } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Etat, Fiches, Liens, Retour } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { Button } from "@/components/ui/button";
import type { Infraction } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { useListesCommunes } from "@/lib/mementos";
import { createList, deleteList, getUserLists, importLists } from "@/lib/lists";

export function ListsPage() {
  const { id } = useParams();
  const { data: base, ...etat } = useBase();
  const listes = useAsync(getUserLists, [id]);
  const { items: communes, charge } = useListesCommunes();
  const navigate = useNavigate();
  const [nom, setNom] = useState("");
  const [erreur, setErreur] = useState("");
  if (!base || !listes.data) return <Etat {...etat} />;
  const l = listes.data.find((x) => x.id === id), commune = communes.find((x) => `commune-${x.id}` === id);
  if (!l && !commune && id?.startsWith("commune-") && !charge) return <Etat loading reload={() => undefined} />;
  if (commune) return (
    <div className="space-y-4">
      <Retour to="/listes">Mes listes</Retour>
      <h1>{commune.title}</h1>
      <p className="text-muted-foreground">{commune.subtitle || "Liste commune, tenue par l'administrateur"}</p>
      <Button variant="outline" onClick={async () => navigate(`/listes/${(await createList(commune.title, commune.natinfs)).id}`)}><CopyPlus className="size-4" />Copier dans mes listes</Button>
      <Fiches items={commune.natinfs.map((n) => base.get(n)).filter((x): x is Infraction => Boolean(x))} />
    </div>
  );

  if (l) return (
    <div className="space-y-4">
      <Retour to="/listes">Mes listes</Retour>
      <h1>{l.name}</h1>
      {l.natinfs.length
        ? <Fiches items={l.natinfs.map((n) => base.get(n)).filter((x): x is Infraction => Boolean(x))} />
        : <p className="text-sm text-muted-foreground">Liste vide. Ouvrez une fiche puis touchez « Ajouter à une liste ».</p>}
      {l.id !== "favoris" && <Button variant="outline" onClick={async () => { if (await demander({ titre: "Supprimer cette liste ?", texte: `« ${l.name} » sera effacée de cet appareil.`, action: "Supprimer", danger: true })) { await deleteList(l.id); navigate("/listes"); } }}>Supprimer la liste</Button>}
    </div>
  );

  const exporter = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(listes.data, null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "listes-natinf.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const importer = async (f?: File) => {
    if (!f) return;
    try { await importLists(await f.text()); setErreur(""); listes.reload(); }
    catch (e) { setErreur(e instanceof SyntaxError ? "Ce fichier n'est pas un export de listes NAT-INF" : (e as Error).message); }
  };
  return (
    <div className="space-y-8">
      <Retour to="/carnet">Carnet</Retour>
      <h1>Mes listes</h1>
      <Liens colonnes items={listes.data.map((x) => ({ to: `/listes/${x.id}`, titre: x.name, detail: `${x.natinfs.length} infraction${x.natinfs.length > 1 ? "s" : ""}`, icon: x.id === "favoris" ? Star : List }))} />
      {communes.length > 0 && (
        <section className="space-y-3"><h2>Listes communes</h2>
          <Liens colonnes items={communes.map((x) => ({ to: `/listes/commune-${x.id}`, titre: x.title, detail: `${x.subtitle ? `${x.subtitle} (` : ""}${x.natinfs.length}${x.subtitle ? ")" : ` infraction${x.natinfs.length > 1 ? "s" : ""}`}`, icon: Users }))} />
        </section>
      )}
      <form className="flex max-w-md gap-2" onSubmit={async (e) => { e.preventDefault(); if (nom.trim()) { navigate(`/listes/${(await createList(nom)).id}`); setNom(""); } }}>
        <input className="champ" aria-label="Nom de la nouvelle liste" placeholder="Nouvelle liste" maxLength={60} value={nom} onChange={(e) => setNom(e.target.value)} />
        <Button type="submit" disabled={!nom.trim()}>Créer</Button>
      </form>
      <div className="space-y-3 text-sm text-muted-foreground">
        <p>Les listes restent sur cet appareil. Exportez-les pour les copier sur un autre.</p>
        <div className="flex gap-2 text-foreground">
          <Button variant="outline" size="sm" onClick={exporter}>Exporter</Button>
          <Button variant="outline" size="sm" asChild><label className="cursor-pointer focus-within:outline-2 focus-within:outline-primary">Importer<input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void importer(e.target.files?.[0]); e.target.value = ""; }} /></label></Button>
        </div>
        {erreur && <p role="alert" className="text-erreur">{erreur}</p>}
      </div>
    </div>
  );
}
