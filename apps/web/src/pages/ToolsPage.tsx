import { ChevronDown, FileText } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, NavLink, useParams } from "react-router-dom";
import { ARevoir, Article, Cartouche, Etat, Liens, Retour } from "@/components/commun";
import { CarteGrise } from "@/components/carte-grise";
import { MentionsPermis } from "@/components/mentions-permis";
import { Champ } from "@/components/formulaire";
import { CategoriesVehicules, ControleTechnique } from "@/components/vehicules";
import { icone } from "@/data/icones";
import { SOURCES, type Outil } from "@/data/outils";
import { ACTION, PEINE, calculAlcool, calculVitesse, finGardeAVue, finPrescription, finRecours, plusJours, type Conducteur, type Mesure, type Radar, type Recours } from "@/lib/calculs";
import { AMENDE_MAX } from "@/lib/amendes";
import { dateFr, getTextesParCle } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { alinea, AVEC_TELEPHONE, codesDe, TELEPHONE } from "@/lib/route";

const OUTILS: Record<Outil, { titre: string; detail: string; ecran: () => ReactNode }> = {
  vitesse: { titre: "Excès de vitesse", detail: "Marge du radar, code NATINF, points et rétention", ecran: () => <Vitesse /> },
  alcoolemie: { titre: "Alcoolémie", detail: "Marge de l'éthylomètre, seuils et code NATINF", ecran: () => <Alcool /> },
  retention: { titre: "Rétention du permis", detail: "Quand le permis est retenu, par qui, et la suite", ecran: () => <Retention /> },
  controleTechnique: { titre: "Contrôle technique", detail: "Véhicules concernés, délais, résultat et codes NATINF", ecran: () => <ControleTechnique /> },
  categories: { titre: "Motos et scooters", detail: "Catégories en photos, avec trois-roues, voiturettes et quads", ecran: () => <CategoriesVehicules /> },
  carteGrise: { titre: "Carte grise", detail: "Chaque case expliquée, abréviations, titres provisoires et délais", ecran: () => <CarteGrise /> },
  mentionsPermis: { titre: "Mentions du permis", detail: "Chaque code au dos du permis, de 01 à 109, validité et infractions", ecran: () => <MentionsPermis /> },
  amendes: { titre: "Amendes", detail: "Montants par classe de contravention", ecran: () => <Amendes /> },
  prescription: { titre: "Prescription", detail: "Dernier jour pour poursuivre ou exécuter la peine", ecran: () => <Prescriptions /> },
  delais: { titre: "Délais de procédure", detail: "Garde à vue, recours, amende forfaitaire, détention", ecran: () => <Delais /> },
  enquete: { titre: "Actes d'enquête", detail: "Perquisition, véhicule, identité", ecran: () => <Enquete /> },
};

export const LIENS_OUTILS = Object.entries(OUTILS).map(([id, x]) => ({ to: `/outils/${id}`, titre: x.titre, detail: x.detail, icon: icone(id) }));

export function ToolsPage() {
  const { outil } = useParams();
  const { data: base } = useBase();
  const o = OUTILS[outil as Outil];
  if (!o) return (
    <div className="space-y-6">
      <h1>Outils</h1>
      <Liens colonnes items={LIENS_OUTILS} />
    </div>
  );
  return (
    <div className="grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="Outils" className="hidden lg:block">
        <ul className="sticky top-28 space-y-1">
          {Object.entries(OUTILS).map(([id, x]) => { const Icon = icone(id); return (
            <li key={id}><NavLink to={`/outils/${id}`} className="flex h-11 items-center gap-3 rounded-full px-4 text-[0.9375rem] font-medium text-muted-foreground hover:bg-muted hover:text-foreground aria-[current=page]:bg-muted aria-[current=page]:text-foreground"><Icon className="size-5" strokeWidth={1.75} />{x.titre}</NavLink></li>
          ); })}
        </ul>
      </nav>
      <div className="min-w-0 space-y-8">
        <div className="space-y-2"><div className="lg:hidden"><Retour to="/outils">Outils</Retour></div><h1>{o.titre}</h1></div>
        {base && <ARevoir alertes={base.alertes(`outil:${outil}`)} />}
        {o.ecran()}
        <Sources key={outil} outil={outil as Outil} />
      </div>
    </div>
  );
}

function Sources({ outil }: { outil: Outil }) {
  const { data } = useAsync(() => getTextesParCle(SOURCES[outil]), [outil]);
  return (
    <section className="space-y-3">
      <h2>Textes appliqués</h2>
      <p className="text-sm text-muted-foreground">Aide au calcul, comparée aux articles ci-dessous. Non relue par un juriste : vérifiez le texte avant toute décision.</p>
      {data && <div className="panneau divide-y divide-border overflow-hidden">{data.map((a) => <Article key={a.key} a={a} />)}</div>}
    </section>
  );
}

function Choix<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[] }) {
  return <Champ label={label}><select className="champ" value={value} onChange={(e) => onChange(e.target.value as T)}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Champ>;
}
const Lignes = ({ items }: { items: (readonly [string, ReactNode] | false)[] }) => (
  <dl className="divide-y divide-border text-sm">
    {items.filter((x) => x !== false).map(([k, v]) => <div key={k} className="grid gap-x-4 gap-y-1 px-4 py-3.5 sm:px-5 sm:grid-cols-[12rem_1fr]"><dt className="text-muted-foreground">{k}</dt><dd className="max-w-prose">{v}</dd></div>)}
  </dl>
);
const Resultat = ({ children }: { children: ReactNode }) => <section aria-live="polite" className="panneau divide-y divide-border overflow-hidden">{children}</section>;
const Note = ({ children }: { children: ReactNode }) => <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{children}</p>;

const DEPASSE = " border-erreur font-semibold text-erreur";

/** Valeur retenue en grand : rouge si le seuil est dépassé, vert sinon, avec la nature de l'infraction en toutes lettres. */
function Verdict({ nom, valeur, depasse, detail, classe }: { nom: string; valeur: string; depasse: boolean; detail: string; classe: number }) {
  return (
    <div className={`space-y-3 p-5 sm:p-6 ${depasse ? "bg-erreur/8" : "bg-ok/8"}`}>
      <p className="text-sm font-medium text-muted-foreground">{nom}</p>
      <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <strong className={`text-4xl font-bold tracking-tight tabular-nums sm:text-5xl ${depasse ? "text-erreur" : "text-ok"}`}>{valeur}</strong>
        <span className={`font-semibold ${depasse ? "text-erreur" : "text-ok"}`}>{detail}</span>
      </p>
      {depasse && <p className="etiquette" data-teinte={classe === 0 ? "delit" : classe === 5 ? "c5" : "c14"}>{classe ? `Infraction contraventionnelle, ${classe}${classe === 1 ? "re" : "e"} classe` : "Infraction délictuelle"}</p>}
    </div>
  );
}

function CodeRetenu({ natinf }: { natinf: number }) {
  const { data: base, ...etat } = useBase();
  if (!base) return <div className="px-4"><Etat {...etat} /></div>;
  const f = base.get(natinf);
  if (!f) return <p className="px-4 py-3 text-sm">Le code {natinf} ne figure plus dans la liste officielle. Ne pas l'utiliser.</p>;
  return (
    <Link to={`/infraction/${natinf}`} className="block space-y-4 p-4 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:p-5">
      <Cartouche n={natinf} nature={f.nature} classe={f.classe} grand />
      <span className="libelle block">{f.qualification}</span>
    </Link>
  );
}

const LIMITES = [10, 15, 20, 25, 30, 40, 45, 50, 60, 70, 80, 90, 100, 110, 120, 130];
/** Classe : minorée (R49-9), forfaitaire (R49), majorée (R49-7) */
const FORFAIT: Record<number, [number | null, number, number]> = { 1: [null, 11, 33], 2: [22, 35, 75], 3: [45, 68, 180], 4: [90, 135, 375], 5: [150, 200, 450] };
const amende = (c: number) => `Forfaitaire ${FORFAIT[c][1]} €, minorée ${FORFAIT[c][0]} €, majorée ${FORFAIT[c][2]} €. ${AMENDE_MAX[c]} € au plus devant le tribunal`;

function Vitesse() {
  const [radar, setRadar] = useState<Radar>("fixe");
  const [limite, setLimite] = useState("80");
  const [saisie, setSaisie] = useState("");
  const v = Number(saisie), r = saisie && v <= 400 ? calculVitesse(v, Number(limite), radar) : null;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Choix label="Appareil" value={radar} onChange={setRadar} options={[["fixe", "À poste fixe"], ["mouvement", "Dans un véhicule en mouvement"], ["deduite", "Marge déjà déduite"]]} />
        <Choix label="Vitesse autorisée (km/h)" value={limite} onChange={setLimite} options={LIMITES.map((l) => [String(l), String(l)] as const)} />
        <Champ label={radar === "deduite" ? "Vitesse retenue (km/h)" : "Vitesse mesurée (km/h)"}><input className={`champ tabular-nums${r && r.exces > 0 ? DEPASSE : ""}`} inputMode="numeric" maxLength={3} value={saisie} onChange={(e) => setSaisie(e.target.value.replace(/\D/g, ""))} /></Champ>
      </div>
      <Resultat>
        {!r ? <p className="px-5 py-8 text-center text-muted-foreground">{saisie ? "Vitesse improbable, vérifiez la saisie" : "Entrez une vitesse"}</p> : <>
          <Verdict nom="Vitesse retenue" valeur={`${r.retenue} km/h`} depasse={r.exces > 0} detail={r.exces > 0 ? `${r.exces} km/h de trop` : "Aucun excès retenu"} classe={r.classe} />
          {r.natinf && <CodeRetenu natinf={r.natinf} />}
          <Lignes items={[
            ["Vitesse autorisée", `${limite} km/h`],
            r.natinf !== null && ["Points", r.points ? `${r.points} point${r.points > 1 ? "s" : ""} en moins` : "Aucun retrait"],
            r.classe > 0 && ["Amende", amende(r.classe)],
            r.delit && ["Peine", "3 mois d'emprisonnement et 3 750 € d'amende. Amende forfaitaire possible : 300 €, minorée 250 €, majorée 600 €"],
            r.suspension && ["Permis", r.delit ? "Suspension de 3 ans au plus, ou annulation avec interdiction de le repasser pendant 3 ans au plus" : "Suspension de 3 ans au plus, peine complémentaire"],
            r.delit && ["Véhicule", "Confiscation possible si le conducteur en est propriétaire. Obligatoire en récidive, sauf décision motivée"],
            r.retention && ["Rétention du permis", "Oui, si le véhicule est intercepté et la vitesse établie par un appareil homologué. Le préfet peut suspendre le permis dans les 72 heures"],
          ]} />
        </>}
      </Resultat>
      <Note>La vitesse retenue est arrondie à l'entier inférieur, en faveur du conducteur. Choisissez la vitesse autorisée pour ce véhicule et ce conducteur (remorque, permis probatoire, pluie).</Note>
    </>
  );
}

function Alcool() {
  const [mesure, setMesure] = useState<Mesure>("air");
  const [conducteur, setConducteur] = useState<Conducteur>("general");
  const [marge, setMarge] = useState<"non" | "oui">("non");
  const [saisie, setSaisie] = useState("");
  const v = Number(saisie.replace(",", ".")), unite = mesure === "air" ? "mg/L" : "g/L";
  const ok = saisie !== "" && Number.isFinite(v), improbable = v > (mesure === "air" ? 3 : 6);
  const r = ok && !improbable ? calculAlcool(v, mesure, conducteur, marge === "oui") : null;
  const fr = (n: number) => n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Choix label="Mesure" value={mesure} onChange={(m) => { setMesure(m); setSaisie(""); }} options={[["air", "Air expiré, éthylomètre"], ["sang", "Analyse de sang"]]} />
        <Choix label="Conducteur" value={conducteur} onChange={setConducteur} options={[["general", "Cas général"], ["probatoire", "Permis probatoire"], ["eleve", "Élève en apprentissage"], ["accompagnateur", "Accompagnateur d'un élève"], ["transport", "Transport en commun"], ["ead", "Soumis à l'éthylotest anti-démarrage"]]} />
        <Champ label={`Taux mesuré (${unite})`}><input className={`champ tabular-nums${r?.natinf ? DEPASSE : ""}`} inputMode="decimal" value={saisie} onChange={(e) => /^\d{0,2}([.,]\d{0,3})?$/.test(e.target.value) && setSaisie(e.target.value)} /></Champ>
        {mesure === "air" && <Choix label="Marge d'erreur" value={marge} onChange={setMarge} options={[["non", "À déduire"], ["oui", "Déjà déduite"]]} />}
      </div>
      <Resultat>
        {!r ? <p className="px-5 py-8 text-center text-muted-foreground">{ok && improbable ? `Taux improbable, vérifiez l'unité (${unite})` : "Entrez un taux"}</p> : <>
          <Verdict nom="Taux retenu" valeur={`${fr(r.retenu)} ${unite}`} depasse={r.natinf !== null} detail={r.natinf !== null ? "Taux dépassé" : "Sous le seuil"} classe={r.delit ? 0 : 4} />
          {r.delit && <p className="flex items-start gap-3 bg-erreur/8 p-5 font-semibold text-erreur sm:px-6"><FileText className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />Procédure papier obligatoire, pas de PVe</p>}
          {r.natinf && <CodeRetenu natinf={r.natinf} />}
          <Lignes items={[
            ["Seuils pour ce conducteur", `Contravention dès ${fr(r.seuil)} ${unite}, délit dès ${fr(r.seuilDelit)} ${unite}`],
            r.points > 0 && ["Points", conducteur === "eleve" ? `${r.points} points prévus par le texte, sans effet si l'élève n'a aucun permis` : `${r.points} points en moins`],
            r.natinf !== null && !r.delit && ["Amende", amende(4)],
            r.natinf !== null && !r.delit && ["Suspension", "Peine complémentaire de 3 ans au plus"],
            r.delit && ["Peine", "3 ans d'emprisonnement et 9 000 € d'amende"],
            r.delit && ["Permis", "Suspension ou annulation, 5 ans au plus"],
            r.retention && ["Rétention du permis", "Oui. Une fois le taux établi, le préfet doit suspendre le permis dans les 72 heures, ou 120 heures si des vérifications ont été faites"],
          ]} />
        </>}
      </Resultat>
      <Note>Marge de l'éthylomètre : 0,032 mg/L sous 0,400 mg/L, 8 % de 0,400 à 2,000 mg/L, 30 % au-delà. Certains appareils ont une marge de 15 % entre 1 et 2 mg/L, sans effet sur le code retenu. L'ivresse manifeste et la récidive relèvent d'autres codes.</Note>
    </>
  );
}

function Amendes() {
  return (
    <>
      <div className="panneau overflow-x-auto">
        <table className="w-full text-xs min-[400px]:text-[13px] sm:text-sm tabular-nums">
          <thead><tr className="border-b border-border text-muted-foreground"><th className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-left font-medium">Classe</th><th className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right font-medium">Minorée</th><th className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right font-medium">Forfaitaire</th><th className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right font-medium">Majorée</th><th className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right font-medium">Maximum</th></tr></thead>
          <tbody className="divide-y divide-border">{Object.entries(FORFAIT).map(([c, [min, f, m]]) => <tr key={c}><td className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4">{c}{c === "1" ? "re" : "e"}</td><td className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right">{min ? `${min} €` : "sans"}</td><td className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right">{f} €</td><td className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right">{m} €</td><td className="whitespace-nowrap px-1.5 py-3 first:pl-4 last:pr-4 text-right">{AMENDE_MAX[Number(c)].toLocaleString("fr-FR")} €</td></tr>)}</tbody>
        </table>
      </div>
      <Note>Montants pour une personne physique. L'amende forfaitaire ne vaut que pour les contraventions listées par décret. La minorée concerne le code de la route, hors stationnement et arrêt, si le paiement a lieu dans les 15 jours. Piéton, code de la route : 4 €, majorée 7 €. En 5e classe, la récidive peut porter le maximum à 3 000 € quand le règlement le prévoit.</Note>
    </>
  );
}

function Prescriptions() {
  const [objet, setObjet] = useState<"action" | "peine">("action");
  const [id, setId] = useState("delit");
  const [date, setDate] = useState("");
  const liste = objet === "action" ? ACTION : PEINE, p = liste.find((x) => x.id === id) ?? liste[0];
  const fin = date ? finPrescription(p, date) : null;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Choix label="Objet" value={objet} onChange={(o) => { setObjet(o); setId("delit"); }} options={[["action", "Poursuites (action publique)"], ["peine", "Exécution de la peine"]]} />
        <Choix label="Infraction" value={p.id} onChange={setId} options={liste.map((x) => [x.id, x.label] as const)} />
        {p.ans !== null && <Champ label={objet === "peine" ? "Condamnation définitive le" : p.majorite ? "Naissance de la victime mineure" : "Faits commis le"}><input type="date" className="champ" value={date} onChange={(e) => setDate(e.target.value)} /></Champ>}
      </div>
      <Resultat><Lignes items={[
        ["Délai", p.ans === null ? "Imprescriptible" : `${p.ans} an${p.ans > 1 ? "s" : ""}${p.majorite ? " à compter de la majorité de la victime" : ""}`],
        fin !== null && ["Dernier jour", <strong className="font-semibold">{dateFr(fin)}</strong>],
      ]} /></Resultat>
      <Note>{objet === "action"
        ? "Date théorique, sans interruption ni suspension. Chaque acte d'enquête, de poursuite ou d'instruction et chaque jugement fait repartir un délai entier (art. 9-2). Infraction occulte ou dissimulée : le délai part de sa découverte, sans dépasser 12 ans après les faits pour un délit et 30 ans pour un crime (art. 9-1). Non calculés : infractions continues, prolongation en cas de nouvelle victime mineure, non-dénonciation de l'article 434-3, délais de lois spéciales comme la presse. Les délits d'apologie et de provocation au terrorisme (421-2-5 à 421-2-5-2) suivent le cas général."
        : "Date théorique : un acte d'exécution ou une suspension peut la repousser."}</Note>
    </>
  );
}

const heureFr = (d: Date) => d.toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

function Delais() {
  const [debut, setDebut] = useState("");
  const [recours, setRecours] = useState<Recours>("appel");
  const [jour, setJour] = useState("");
  const [avis, setAvis] = useState("");
  const d = debut ? new Date(debut) : null;
  const h = (n: number) => (d ? heureFr(finGardeAVue(d, n)) : `${n} heures`);
  return (
    <>
      <section className="space-y-4">
        <h2>Garde à vue</h2>
        <Champ label="Début de la privation de liberté" aide="Heure de l'interpellation si elle précède le placement"><input type="datetime-local" className="champ" value={debut} onChange={(e) => setDebut(e.target.value)} /></Champ>
        <Resultat><Lignes items={[
          ["Fin sans prolongation", h(24)],
          ["Après prolongation", <>{h(48)}<br />Crime, ou délit puni d'au moins 1 an. Autorisation écrite et motivée du procureur</>],
          ["Criminalité organisée", <>{h(72)}, puis {h(96)}<br />Infractions de l'article 706-73 seulement. Décision du juge des libertés ou du juge d'instruction, qui peut aussi accorder les 48 heures en une fois</>],
        ]} /></Resultat>
        <Note>Une garde à vue antérieure pour les mêmes faits se déduit. Mineurs et terrorisme : autres règles, non calculées.</Note>
      </section>
      <section className="space-y-4">
        <h2>Recours</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Choix label="Voie de recours" value={recours} onChange={setRecours} options={[["appel", "Appel, 10 jours"], ["pourvoi", "Pourvoi en cassation, 10 jours francs"], ["opposition", "Opposition, 10 jours, métropole"], ["oppositionHors", "Opposition, 1 mois, hors métropole"]]} />
          <Champ label={recours.startsWith("opposition") ? "Signification à personne le" : "Décision prononcée le"}><input type="date" className="champ" value={jour} onChange={(e) => setJour(e.target.value)} /></Champ>
        </div>
        {jour && <Resultat><Lignes items={[["Dernier jour", <strong className="font-semibold">{dateFr(finRecours(jour, recours))}</strong>]]} /></Resultat>}
        <Note>Décision contradictoire prononcée en présence de la partie ou après avis de la date ; sinon le délai part de la signification. Après l'appel d'une partie, les autres ont 5 jours de plus (art. 500). Report au jour ouvrable suivant inclus, sans les jours fériés propres à l'Alsace-Moselle et à l'outre-mer.</Note>
      </section>
      <section className="space-y-4">
        <h2>Amende forfaitaire</h2>
        <Champ label="Date d'envoi de l'avis, ou de constatation si l'avis a été remis"><input type="date" className="champ" value={avis} onChange={(e) => setAvis(e.target.value)} /></Champ>
        <Resultat><Lignes items={[
          ["Payer le montant minoré", avis ? `15 jours, jusqu'au ${dateFr(plusJours(avis, 15))}` : "15 jours"],
          ["Payer ou contester", avis ? `45 jours, jusqu'au ${dateFr(plusJours(avis, 45))}` : "45 jours"],
          ["Contester une amende majorée", avis ? `30 jours après l'envoi de l'avis de majoration, jusqu'au ${dateFr(plusJours(avis, 30))} si la date saisie est celle de cet avis` : "30 jours après l'envoi de l'avis de majoration"],
          ["Avis majoré jamais reçu", "Réclamation recevable tant que la peine n'est pas prescrite, si rien ne prouve que la personne a connu l'amende. Code de la route : 3 mois si l'avis est parti en recommandé à l'adresse de la carte grise (art. 530)"],
        ]} /></Resultat>
      </section>
      <section className="space-y-4">
        <h2>Détention provisoire</h2>
        <Resultat><Lignes items={[
          ["Délit", "4 mois si la peine encourue ne dépasse pas 5 ans et sans condamnation antérieure à plus d'un an ferme. Sinon, prolongations de 4 mois, 1 an au total, 2 ans si un fait a été commis à l'étranger"],
          ["Crime", "1 an, puis prolongations de 6 mois. Au plus 2 ans si la peine encourue est inférieure à 20 ans, 3 ans sinon. 3 et 4 ans si un fait a été commis à l'étranger, 4 ans dans les autres cas listés par l'article 145-2"],
          ["Dernier recours", "La chambre de l'instruction peut ajouter 4 mois à titre exceptionnel : en matière criminelle, ou pour un délit dont la durée est portée à 2 ans"],
        ]} /></Resultat>
      </section>
    </>
  );
}

const ACTES: Record<string, { label: string; lignes: [string, string][] }> = {
  perquisition: { label: "Perquisition d'un domicile", lignes: [
    ["Flagrance", "Sans l'accord de l'occupant, en sa présence, celle de son représentant ou de deux témoins (art. 56 et 57). Durée de l'enquête : 8 jours, prolongeables de 8 jours par le procureur si la peine encourue est d'au moins 5 ans (art. 53)"],
    ["Préliminaire", "Accord écrit de la main de l'occupant. À défaut, décision écrite et motivée du juge des libertés, pour un crime, un délit puni d'au moins 3 ans ou la recherche de biens confiscables (art. 76)"],
    ["Instruction", "Dans tout lieu utile à la manifestation de la vérité (art. 94). Chez un tiers : en sa présence, ou celle de deux parents, alliés ou témoins (art. 96)"],
    ["Horaires", "Début entre 6 h et 21 h, à peine de nullité, sauf réclamation de l'intérieur ou exception légale (art. 59). En flagrance pour la criminalité organisée, le juge des libertés peut autoriser d'autres heures (art. 706-89)"],
    ["Lieux protégés", "Avocat, médecin, notaire, presse, juridiction : règles particulières des articles 56-1 à 56-5"],
  ] },
  vehicule: { label: "Visite d'un véhicule", lignes: [
    ["Crime ou délit flagrant", "Possible s'il existe des raisons plausibles de soupçonner le conducteur ou un passager (art. 78-2-3)"],
    ["Sur réquisitions", "Réquisitions écrites du procureur, 24 heures au plus, renouvelables, pour les infractions listées : terrorisme, armes, explosifs, vol, recel, trafic de stupéfiants (art. 78-2-2)"],
    ["Prévention", "Atteinte grave à la sécurité : accord du conducteur, ou instructions du procureur. Immobilisation de 30 minutes au plus dans l'attente (art. 78-2-4)"],
    ["Présence", "Conducteur présent si le véhicule circulait. À l'arrêt : conducteur, propriétaire ou personne requise, sauf risque grave (art. 78-2-2)"],
    ["Véhicule habité", "Aménagé et utilisé comme résidence : règles de la perquisition (art. 78-2-2)"],
  ] },
  identite: { label: "Contrôle d'identité", lignes: [
    ["Motif individuel", "Raisons plausibles de soupçonner une infraction, sa préparation, un renseignement utile à l'enquête, la violation d'une obligation judiciaire ou une recherche (art. 78-2)"],
    ["Sur réquisitions", "Réquisitions écrites du procureur, pour les infractions, lieux et durées qu'il fixe (art. 78-2)"],
    ["Prévention", "Toute personne, quel que soit son comportement, pour prévenir une atteinte à l'ordre public (art. 78-2)"],
    ["Vérification", "Si l'identité n'est pas justifiée : présentation immédiate à un officier de police judiciaire. Rétention de 4 heures au plus depuis le contrôle, 8 heures à Mayotte et en Guyane (art. 78-3)"],
    ["Mineur", "Procureur informé dès le début de la rétention, assistance du représentant légal sauf impossibilité (art. 78-3)"],
  ] },
};

/** Cas de l'article L. 224-1, I. `adjoint` : III du même article. `doit` : suspension que le préfet est tenu de prononcer (L. 224-2, I A). */
const CAS_RETENTION: { id: string; label: string; n: string; adjoint?: boolean; doit?: boolean; verif?: boolean }[] = [
  { id: "telephone", label: "Téléphone et autre infraction", n: "7°", adjoint: true },
  { id: "vitesse", label: "Excès de 40 km/h ou plus", n: "5°", adjoint: true },
  { id: "alcool", label: "Alcool", n: "1°", doit: true, verif: true },
  { id: "ivresse", label: "Ivresse manifeste ou refus de souffler", n: "2°", doit: true, verif: true },
  { id: "depistage", label: "Stupéfiants, dépistage positif", n: "3°", doit: true, verif: true },
  { id: "stupefiants", label: "Stupéfiants soupçonnés ou refus", n: "4°", doit: true, verif: true },
  { id: "psychoactives", label: "Substances psychoactives détournées", n: "4° bis", doit: true },
  { id: "accident", label: "Accident corporel ou mortel", n: "6°" },
  { id: "refus", label: "Refus d'obtempérer", n: "8°" },
  { id: "rodeo", label: "Rodéo motorisé", n: "9°" },
];

function Retention() {
  const [id, setId] = useState("telephone"), c = CAS_RETENTION.find((x) => x.id === id)!;
  const { data: base } = useBase();
  const { data } = useAsync(() => getTextesParCle(["C.ROUTE:L224-1", "C.ROUTE:L224-2"]), []);
  const [loi, prefet] = (data ?? []).map((a) => a.texte?.texte ?? ""), cas = loi && alinea(loi, c.n), duree = prefet && alinea(prefet, "II");
  return (
    <>
      <Choix label="Situation" value={id} onChange={setId} options={CAS_RETENTION.map((x) => [x.id, x.label] as const)} />
      <Resultat>
        <div className="space-y-3 bg-erreur/8 p-5 sm:p-6">
          <p className="text-3xl font-bold tracking-tight text-erreur sm:text-4xl">Rétention obligatoire</p>
          {cas && <p className="max-w-prose leading-relaxed"><q>{cas.replace(/\s*[;.]$/, "")}</q> <span className="whitespace-nowrap text-sm text-muted-foreground">(art. L. 224-1, I, {c.n})</span></p>}
        </div>
        <Lignes items={[
          ["Qui retient", c.adjoint ? "Officier et agent de police judiciaire. Agent de police judiciaire adjoint habilité" : "Officier et agent de police judiciaire"],
          ["Préfet", `${c.doit ? "Doit suspendre le permis si l'infraction est établie" : "Peut suspendre le permis"}, dans les 72 heures de la rétention${c.verif ? ", ou 120 heures si des vérifications d'alcool ou de stupéfiants ont été faites" : ""}`],
          !!duree && ["Durée", <q>{duree}</q>],
          ["Sans décision", "Le permis est remis à la disposition de l'intéressé"],
        ]} />
      </Resultat>
      {id === "telephone" && base && (
        <section className="space-y-3">
          <h2>Infractions à relever avec le téléphone</h2>
          <Note>Le téléphone tenu en main (<Link to={`/infraction/${TELEPHONE}`} className="font-semibold text-accent underline underline-offset-4">{TELEPHONE}</Link>) ne suffit pas seul. Le véhicule doit être intercepté et l'une de ces infractions établie en même temps.</Note>
          <div className="panneau divide-y divide-border overflow-hidden">
            {AVEC_TELEPHONE.map(([nom, articles]) => { const codes = codesDe(base.rows, articles); return (
              <details key={nom} className="group">
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 px-5 py-3 font-semibold hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6 [&::-webkit-details-marker]:hidden">
                  <span className="flex-1">{nom}</span><span className="text-sm font-normal tabular-nums text-muted-foreground">{codes.length}</span>
                  <ChevronDown aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <ul className="divide-y divide-border border-t border-border">
                  {codes.map((r) => (
                    <li key={r[0]}><Link to={`/infraction/${r[0]}`} className="flex flex-col gap-2 px-5 py-3.5 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:flex-row sm:gap-5 sm:px-6"><span className="shrink-0"><Cartouche n={r[0]} nature={r[1]} classe={r[2]} /></span><span className="libelle">{r[3]}</span></Link></li>
                  ))}
                </ul>
              </details>
            ); })}
          </div>
        </section>
      )}
    </>
  );
}

function Enquete() {
  const [acte, setActe] = useState("perquisition");
  return (
    <>
      <Choix label="Acte" value={acte} onChange={setActe} options={Object.entries(ACTES).map(([id, a]) => [id, a.label] as const)} />
      <Resultat><Lignes items={ACTES[acte].lignes} /></Resultat>
      <Note>Résumé des articles du code de procédure pénale ci-dessous.</Note>
    </>
  );
}
