import { useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Coche } from "@/components/commun";
import { GroupesDuMenu } from "@/components/menu";
import { CarteMaj } from "@/components/maj";
import { Button } from "@/components/ui/button";
import { dateFr, telechargerTextes } from "@/lib/data";
import { ADRESSE, installer, partager, useInstallable } from "@/lib/installation";

function Partage() {
  const installable = useInstallable();
  const [etat, setEtat] = useState("");
  const envoyer = async () => { const r = await partager(); if (r === "copie") { setEtat("Lien copié"); setTimeout(() => setEtat(""), 2000); } };
  return (
    <section className="panneau space-y-4 p-5 text-sm leading-relaxed sm:p-6">
      <h2>Installer et partager</h2>
      <p className="text-muted-foreground">Adresse à donner à un collègue</p>
      <p className="text-2xl font-semibold tracking-tight">{ADRESSE}</p>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={envoyer}>{etat ? <Coche /> : <Share2 className="size-4" />}{etat || "Partager le lien"}</Button>
        {installable && <Button onClick={installer}><Download className="size-4" />Installer l'application</Button>}
      </div>
    </section>
  );
}

function HorsLigne() {
  const [pct, setPct] = useState<number | null>(null);
  const [erreur, setErreur] = useState("");
  const [fait, setFait] = useState(() => localStorage.getItem("natinf-textes"));
  const lancer = async () => {
    setErreur(""); setPct(0);
    try { await telechargerTextes(setPct); setFait(localStorage.getItem("natinf-textes")); }
    catch { setErreur("Téléchargement interrompu. Vérifiez la connexion puis relancez."); }
    setPct(null);
  };
  return (
    <section className="panneau space-y-4 p-5 text-sm leading-relaxed sm:p-6">
      <h2>Hors ligne</h2>
      <p className="text-muted-foreground">Les infractions, les mémentos et les outils sont déjà disponibles sans réseau. Les articles de loi le sont une fois ouverts, ou tous d'un coup ici.</p>
      <Button variant="outline" onClick={lancer} disabled={pct !== null}>{pct !== null ? `${pct} %` : fait ? "Mettre à jour les articles" : "Télécharger tous les articles"}</Button>
      {fait && <p className="text-muted-foreground">Articles téléchargés le {dateFr(fait)}</p>}
      {erreur && <p role="alert" className="text-erreur">{erreur}</p>}
    </section>
  );
}

export function PlusPage() {
  return (
    <div className="space-y-8">
      <h1>Plus</h1>
      <GroupesDuMenu />
      <div className="grid items-start gap-4 lg:grid-cols-2"><Partage /><CarteMaj /><HorsLigne /></div>
    </div>
  );
}
