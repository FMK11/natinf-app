import { useState } from "react";
import { BookMarked, ChartColumn, Check, CircleUserRound, Compass, Download, FileText, HardDrive, History, Mail, Scale, Share2, ShieldCheck } from "lucide-react";
import { Liens } from "@/components/commun";
import { CarteMaj } from "@/components/maj";
import { Button } from "@/components/ui/button";
import { dateFr, telechargerTextes } from "@/lib/data";
import { useSession } from "@/lib/session";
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
        <Button variant="outline" onClick={envoyer}>{etat ? <Check className="size-4" /> : <Share2 className="size-4" />}{etat || "Partager le lien"}</Button>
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
  const s = useSession().data;
  return (
    <div className="space-y-8">
      <h1>Plus</h1>
      <Liens colonnes items={[
        { to: "/nouvelles-lois", titre: "Nouvelles lois", detail: "Ce qui a changé depuis juin 2025 et ce qui arrive", icon: Scale },
        { to: "/parcourir", titre: "Parcourir", detail: "Par métier, thème ou catégorie", icon: Compass },
        { to: "/codes", titre: "Codes en PDF", detail: "Code pénal, de la route, de procédure pénale et 75 autres", icon: FileText },
        { to: "/dictionnaire", titre: "Dictionnaire juridique", detail: "Définitions des termes de droit", icon: BookMarked },
        { to: "/stockage", titre: "Espace de stockage", detail: "Voir et supprimer ce que l'app garde", icon: HardDrive },
        { to: "/changements", titre: "Derniers changements", detail: "Infractions créées, modifiées, supprimées", icon: History },
        { to: "/sources", titre: "Sources et veille", detail: "Dates de contrôle et points à revérifier", icon: ShieldCheck },
        { to: "/stats", titre: "Statistiques", detail: "Répartition de la nomenclature", icon: ChartColumn },
        { to: "/compte", titre: s ? "Mon compte" : "Connexion ou inscription", detail: s ? `Connecté : ${s.profil?.pseudo ?? s.user.email}` : "Pour signaler une erreur et suivre la réponse", icon: CircleUserRound },
        { to: "/contact", titre: "Contact", detail: "Question ou demande sur vos données", icon: Mail },
      ]} />
      <div className="grid items-start gap-4 lg:grid-cols-2"><Partage /><CarteMaj /><HorsLigne /></div>
    </div>
  );
}
