import { useState } from "react";
import { ChartColumn, CircleUserRound, Compass, History, Mail, ShieldCheck, Share, SquarePlus } from "lucide-react";
import { Liens } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { dateFr, telechargerTextes } from "@/lib/data";
import { useSession } from "@/lib/session";
import { estInstallee, estIos, useInvite } from "@/lib/installation";

function Installer() {
  const invite = useInvite();
  if (estInstallee()) return null;
  return (
    <section className="panneau space-y-4 p-5 text-sm leading-relaxed sm:p-6">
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
  const s = useSession().data;
  return (
    <div className="space-y-8">
      <h1>Plus</h1>
      <Liens colonnes items={[
        { to: "/parcourir", titre: "Parcourir", detail: "Par métier, thème ou catégorie", icon: Compass },
        { to: "/changements", titre: "Derniers changements", detail: "Infractions créées, modifiées, supprimées", icon: History },
        { to: "/sources", titre: "Sources et veille", detail: "Dates de contrôle et points à revérifier", icon: ShieldCheck },
        { to: "/stats", titre: "Statistiques", detail: "Répartition de la nomenclature", icon: ChartColumn },
        { to: "/compte", titre: s ? "Mon compte" : "Connexion ou inscription", detail: s ? `Connecté : ${s.profil?.pseudo ?? s.user.email}` : "Pour signaler une erreur et suivre la réponse", icon: CircleUserRound },
        { to: "/contact", titre: "Contact", detail: "Question ou demande sur vos données", icon: Mail },
      ]} />
      <div className="grid items-start gap-4 lg:grid-cols-2"><HorsLigne /><Installer /></div>
    </div>
  );
}
