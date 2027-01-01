import { useState } from "react";
import { Plus } from "lucide-react";
import { ChoisirInfractions } from "@/components/choisir";
import { Etat } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { Champ, Segments } from "@/components/formulaire";
import { useAutomatiques } from "@/components/nouveautes";
import { Vide } from "@/components/tableau";
import { Button } from "@/components/ui/button";
import { jourLocal } from "@/lib/carnet";
import { enregistrerNouveaute, lireNouveautes, supprimerNouveaute } from "@/lib/compte";
import { dateFr, type Base } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { composer, lienValide, PAR_RUBRIQUE, RUBRIQUES, type LigneNouveaute, type Rubrique } from "@/lib/nouveautes";

export function NouveautesAdmin() {
  const { data, ...etat } = useAsync(lireNouveautes, []);
  const { data: base, ...etatBase } = useBase();
  const autos = useAutomatiques(), jour = jourLocal();
  const [edite, setEdite] = useState<LigneNouveaute | "neuve" | null>(null), [erreur, setErreur] = useState(""), [occupe, setOccupe] = useState(false);
  if (!base) return <Etat {...etatBase} />;
  if (data === undefined || !autos) return <Etat {...etat} />;
  if (data === null) return (
    <div className="panneau space-y-2 p-5">
      <h2>Une étape dans Supabase</h2>
      <p>Pour gérer l'encart ici, collez le fichier <code>supabase/nouveautes.sql</code> dans SQL Editor, puis Run. En attendant, les visiteurs voient les nouveautés automatiques.</p>
    </div>
  );
  if (edite) return <Editeur ligne={edite === "neuve" ? null : edite} base={base} onFin={(change) => { setEdite(null); if (change) etat.reload(); }} />;
  const masques = new Set(data.filter((l) => l.masque).map((l) => l.id)), visibles = new Set(composer(autos, data, jour).flatMap(([, l]) => l.map((x) => x.id)));
  const perso = data.filter((l) => l.id.startsWith("perso-")).sort((a, b) => b.le.localeCompare(a.le));
  const statut = (x: { id: string; le: string; fin?: string | null }) => visibles.has(x.id) ? "Affichée" : masques.has(x.id) ? "Masquée" : x.id.startsWith("perso-") && x.le > jour ? `Prévue le ${dateFr(x.le)}` : x.fin && x.fin < jour ? `Terminée le ${dateFr(x.fin)}` : "Remplacée par une plus récente";
  const basculer = async (x: LigneNouveaute) => {
    setOccupe(true); setErreur("");
    try {
      if (x.id.startsWith("perso-")) await enregistrerNouveaute({ ...x, masque: !x.masque });
      else if (masques.has(x.id)) await supprimerNouveaute(x.id);
      else await enregistrerNouveaute({ ...x, detail: "", natinfs: [], masque: true });
      etat.reload();
    } catch (e) { setErreur((e as Error).message); }
    setOccupe(false);
  };
  const ligne = (x: LigneNouveaute) => (
    <li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5">
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-medium">{x.titre}</p>
        <p className="text-sm text-muted-foreground">{RUBRIQUES[x.rubrique]}, {dateFr(x.le)}. <span className={visibles.has(x.id) ? "font-medium text-ok" : ""}>{statut(x)}</span></p>
      </div>
      <div className="flex gap-2">
        {x.id.startsWith("perso-") && <Button size="sm" variant="outline" aria-label={`Modifier ${x.titre}`} onClick={() => setEdite(x)}>Modifier</Button>}
        <Button size="sm" variant="outline" disabled={occupe || etat.loading} aria-label={`${masques.has(x.id) ? "Afficher" : "Masquer"} ${x.titre}`} onClick={() => basculer(x)}>{masques.has(x.id) ? "Afficher" : "Masquer"}</Button>
      </div>
    </li>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-prose text-sm text-muted-foreground">L'accueil montre {PAR_RUBRIQUE} nouveautés par rubrique : vos annonces d'abord, puis les plus récentes. Une rubrique vide ne s'affiche pas.</p>
        <Button size="sm" onClick={() => setEdite("neuve")}><Plus className="size-4" />Nouvelle annonce</Button>
      </div>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
      <section className="panneau px-5 py-4 sm:px-6">
        <h2>Vos annonces</h2>
        {perso.length ? <ul className="divide-y divide-border">{perso.map(ligne)}</ul> : <Vide>Aucune annonce. Écrivez la première.</Vide>}
      </section>
      <section className="panneau px-5 py-4 sm:px-6">
        <h2>Nouveautés automatiques</h2>
        <p className="mt-1 text-sm text-muted-foreground">Tirées des outils de l'app, des nouvelles lois et de la liste NATINF</p>
        <ul className="divide-y divide-border">{[...autos].sort((a, b) => Object.keys(RUBRIQUES).indexOf(a.rubrique) - Object.keys(RUBRIQUES).indexOf(b.rubrique) || b.le.localeCompare(a.le)).map((x) => ligne({ ...x, masque: masques.has(x.id) }))}</ul>
      </section>
    </div>
  );
}

function Editeur({ ligne, base, onFin }: { ligne: LigneNouveaute | null; base: Base; onFin: (change: boolean) => void }) {
  const [x, setX] = useState<LigneNouveaute>(() => ligne ?? { id: `perso-${Date.now().toString(36)}`, rubrique: "informations", titre: "", detail: "", lien: "", natinfs: [], le: jourLocal(), fin: null, masque: false });
  const [depart] = useState(x), [erreur, setErreur] = useState(""), [occupe, setOccupe] = useState(false);
  const mettre = (p: Partial<LigneNouveaute>) => setX((v) => ({ ...v, ...p })), change = JSON.stringify(x) !== JSON.stringify(depart);
  const agir = async (f: () => Promise<void>) => {
    setOccupe(true); setErreur("");
    try { await f(); onFin(true); } catch (e) { setErreur((e as Error).message); setOccupe(false); }
  };
  const enregistrer = () => {
    const lien = x.lien.trim();
    if (x.titre.trim().length < 2) return setErreur("Donnez un titre d'au moins 2 caractères");
    if (!lienValide(lien)) return setErreur("Le lien commence par https:// ou par / pour une page de l'app, par exemple /outils/carteGrise");
    if (!x.le) return setErreur("Choisissez la date de début");
    if (x.fin && x.fin < x.le) return setErreur("La date de fin doit suivre la date de début");
    void agir(() => enregistrerNouveaute({ ...x, titre: x.titre.trim(), detail: x.detail.trim(), lien, fin: x.fin || null }));
  };
  const annuler = async () => { if (!change || (await demander({ titre: "Quitter sans enregistrer ?", texte: "Vos modifications seront perdues.", action: "Quitter", danger: true }))) onFin(false); };
  const supprimer = async () => { if (await demander({ titre: `Supprimer « ${depart.titre} » ?`, texte: "L'annonce disparaîtra de l'accueil. Cette suppression est définitive.", action: "Supprimer", danger: true })) void agir(() => supprimerNouveaute(x.id)); };
  return (
    <div className="space-y-4">
      <h2>{ligne ? "Modifier l'annonce" : "Nouvelle annonce"}</h2>
      <div className="panneau space-y-5 p-5">
        <Segments label="Rubrique" value={x.rubrique} onChange={(rubrique: Rubrique) => mettre({ rubrique })} options={[["informations", "Informations"], ["outils", "Outils"], ["legislation", "Législation"], ["natinf", "NATINF"]]} />
        <Champ label="Titre"><input className="champ" value={x.titre} maxLength={120} onChange={(e) => mettre({ titre: e.target.value })} /></Champ>
        <Champ label="Texte (facultatif)"><textarea className="champ min-h-24 py-3" value={x.detail} maxLength={300} onChange={(e) => mettre({ detail: e.target.value })} /></Champ>
        <Champ label="Lien (facultatif)" aide="Adresse https://, ou page de l'app comme /outils/carteGrise"><input className="champ" value={x.lien} maxLength={300} inputMode="url" autoCapitalize="none" onChange={(e) => mettre({ lien: e.target.value })} /></Champ>
        <div className="grid gap-5 sm:grid-cols-2">
          <Champ label="Afficher à partir du"><input className="champ" type="date" value={x.le} onChange={(e) => mettre({ le: e.target.value })} /></Champ>
          <Champ label="Jusqu'au (facultatif)" aide="Vide : jusqu'à deux annonces plus récentes"><input className="champ" type="date" value={x.fin ?? ""} min={x.le} onChange={(e) => mettre({ fin: e.target.value || null })} /></Champ>
        </div>
      </div>
      <section className="panneau p-5"><ChoisirInfractions base={base} codes={x.natinfs} onChange={(natinfs) => mettre({ natinfs: [...natinfs].sort((a, b) => a - b) })} label="Infractions liées (facultatif, 3 affichées)" max={3} /></section>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={occupe || !change} onClick={enregistrer}>{occupe ? "Enregistrement" : "Publier"}</Button>
        <Button variant="outline" disabled={occupe} onClick={annuler}>Annuler</Button>
        {ligne && <Button variant="danger" className="sm:ml-auto" disabled={occupe} onClick={supprimer}>Supprimer</Button>}
      </div>
    </div>
  );
}
