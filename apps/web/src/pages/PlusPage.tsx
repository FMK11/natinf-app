import { useState } from "react";
import { Share, SquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dateFr, telechargerTextes } from "@/lib/data";
import { estInstallee, estIos, useInvite } from "@/lib/installation";
import { Liens } from "./ParcourirPage";

function Installer() {
  const invite = useInvite();
  if (estInstallee()) return null;
  return (
    <section className="panneau space-y-3 p-4 text-sm">
      <h2>Installer sur l'écran d'accueil</h2>
      {invite ? <Button onClick={invite}>Installer l'app</Button> : estIos ? (
        <ol className="space-y-2">
          <li className="flex items-center gap-2"><Share className="size-4 text-primary" />Dans Safari, touchez Partager</li>
          <li className="flex items-center gap-2"><SquarePlus className="size-4 text-primary" />Choisissez « Sur l'écran d'accueil »</li>
        </ol>
      ) : <p>Ouvrez le menu du navigateur, puis choisissez « Installer l'application » ou « Ajouter à l'écran d'accueil ».</p>}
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
    <section className="panneau space-y-3 p-4 text-sm">
      <h2>Hors ligne</h2>
      <p className="text-muted-foreground">Les infractions, les mémentos et les outils sont déjà disponibles sans réseau. Les articles de loi le sont une fois ouverts, ou tous d'un coup ici.</p>
      <Button variant="outline" onClick={lancer} disabled={pct !== null}>{pct !== null ? `${pct} %` : fait ? "Mettre à jour les articles" : "Télécharger tous les articles"}</Button>
      {fait && <p className="text-muted-foreground">Articles téléchargés le {dateFr(fait)}</p>}
      {erreur && <p role="alert" className="text-crime">{erreur}</p>}
    </section>
  );
}

export function PlusPage() {
  return (
    <div className="space-y-6">
      <h1>Plus</h1>
      <Installer />
      <Liens items={[
        { to: "/parcourir", titre: "Parcourir", detail: "Par métier, thème ou catégorie" },
        { to: "/changements", titre: "Derniers changements", detail: "Infractions créées, modifiées, supprimées" },
        { to: "/sources", titre: "Sources et veille", detail: "Dates de contrôle et points à revérifier" },
        { to: "/stats", titre: "Statistiques", detail: "Répartition de la nomenclature" },
        { to: "/compte", titre: "Compte et suggestions", detail: "Profil et signalement d'erreurs" },
        { to: "/contact", titre: "Contact", detail: "Question ou demande sur vos données" },
      ]} />
      <HorsLigne />
    </div>
  );
}
