import type { Groupe, Regle } from "@/data/regles";
import { jsPDF } from "jspdf";
import texteUrl from "@/fonts/pdf-texte.ttf?url";
import grasUrl from "@/fonts/pdf-gras.ttf?url";
import titreUrl from "@/fonts/pdf-titre.ttf?url";
import { amendeContravention } from "./amendes";
import { reference } from "./articles";
import { dateFr, getTextes, getTextesParCle, libelleNature, sigle, teinte, type Infraction, type Teinte } from "./data";
import { jourLocal, type Astreinte, type Dossier } from "./carnet";
import type { Fabrique } from "./exports";
import type { Resume } from "./resume";
import { AVERTISSEMENT, droitsPour, duree, echeance, enHeures, MOTIFS, REGIMES, totaux, type GardeAVue } from "./gav";
import { jourDe, type Journee } from "./journee";
import { mesures } from "./mesures";
import type { Redaction } from "./natinfo";
import type { Peine } from "./peines";
import { controles, forfaitaire, type Controle } from "./route";
import { chefDePrevention, SANS_CIRCONSTANCES, type Circonstances } from "./prevention";

/* Mêmes couleurs que l'app en thème clair : lisible à l'impression, y compris en noir et blanc. */
const MARINE = "#0b1428", CYAN = "#38bdf8", ACCENT = "#0369a1", ENCRE = "#0f172a", GRIS = "#475569", FILET = "#c3cedb", FOND = "#f1f5f9";
const GRAVITE: Record<Teinte, [string, string]> = { c14: ["#047857", "#d9f1e8"], c5: ["#92400e", "#fbecd2"], delit: ["#b43a08", "#fde6d8"], crime: ["#b91c1c", "#fbdfdf"], autre: ["#475569", "#e6ebf1"] };
const L = 18, W = 174, HAUT = 34, BAS = 276;
type Style = "texte" | "gras" | "titre";

let polices: Promise<[string, string][]> | undefined;
const chargerPolices = () => polices ??= Promise.all(([["texte", texteUrl], ["gras", grasUrl], ["titre", titreUrl]] as const).map(async ([nom, url]): Promise<[string, string]> => {
  const o = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let s = ""; for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode(...o.subarray(i, i + 8192));
  return [nom, btoa(s)];
})).catch((e) => { polices = undefined; throw e; });

/** Signes absents des polices embarquées. */
const propre = (s: string) => s.replace(/[\u202f\u2009]/g, "\u00a0").replace(/≤/g, "au plus").replace(/≥/g, "au moins").replace(/[^\u0000-\u024f\u2013\u2014\u2018-\u201d\u2022\u2026\u20ac\n]/g, "");

async function nouveau(sousTitre: string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  for (const [nom, donnees] of await chargerPolices()) { doc.addFileToVFS(`${nom}.ttf`, donnees); doc.addFont(`${nom}.ttf`, nom, "normal"); }
  let y = HAUT;
  const plume = (style: Style, taille: number, couleur = ENCRE) => doc.setFont(style, "normal").setFontSize(taille).setTextColor(couleur);

  /** Balance du logo, dessinée en vecteurs dans un carré de `c` mm. */
  const logo = (x: number, y0: number, c: number) => {
    const k = c / 64, p = (a: number, b: number) => [x + a * k, y0 + b * k] as const;
    const trait = (a: number, b: number, a2: number, b2: number) => { const [x1, y1] = p(a, b), [x2, y2] = p(a2, b2); doc.line(x1, y1, x2, y2); };
    doc.setDrawColor(CYAN).setFillColor(CYAN).setLineWidth(3 * k).setLineCap("round");
    trait(32, 9, 32, 33); trait(14, 15, 50, 15);
    for (const a of [14, 50]) {
      trait(a, 15, a - 5.5, 27); trait(a, 15, a + 5.5, 27);
      const [cx, cy] = p(a, 27.4); doc.triangle(cx - 6.5 * k, cy, cx + 6.5 * k, cy, cx, cy + 6 * k, "F");
    }
    const [ex, ey] = p(32, 38); doc.ellipse(ex, ey, 11.5 * k, 4.5 * k, "S");
    trait(20.5, 38, 20.5, 53); trait(43.5, 38, 43.5, 53);
    for (const b of [45.5, 53]) { const [x1, y1] = p(20.5, b); doc.lines([[5 * k, 6 * k, 18 * k, 6 * k, 23 * k, 0]], x1, y1); }
  };
  const entete = () => {
    doc.setFillColor(MARINE).rect(0, 0, 210, 22, "F");
    doc.setFillColor(CYAN).rect(0, 22, 210, 0.8, "F");
    logo(L, 4.5, 13);
    plume("titre", 17, "#f8fafc"); doc.text("NAT-INF", L + 17, 13.6);
    plume("texte", 9, "#cbd5e1"); doc.text(sousTitre, 210 - L, 13.2, { align: "right" });
    y = HAUT;
  };
  const page = () => { doc.addPage(); entete(); };
  const reserve = (mm: number) => { if (y + mm > BAS) page(); };
  const texte = (s: string, taille = 10, style: Style = "texte", couleur = ENCRE, x = L, largeur = W) => {
    plume(style, taille, couleur);
    for (const ligne of doc.splitTextToSize(propre(s), largeur) as string[]) {
      if (y > BAS) { page(); plume(style, taille, couleur); }
      doc.text(ligne, x, y);
      y += taille * 0.49;
    }
  };
  const espace = (mm: number) => { y += mm; };
  const section = (titre: string) => { espace(6); reserve(18); texte(titre, 13, "titre", MARINE); doc.setDrawColor(FILET).setLineWidth(0.25).line(L, y - 2.6, L + W, y - 2.6); espace(3.2); };
  /** Plaque sigle et numéro, puis nature en toutes lettres. */
  const plaque = (i: Infraction, h: number) => {
    const [fort, pale] = GRAVITE[teinte(i.nature, i.classe)], t = h * 1.75, s = sigle(i.nature, i.classe);
    plume("gras", t);
    const a = doc.getTextWidth(s) + h * 0.8, b = doc.getTextWidth(String(i.natinf)) + h * 0.9, base = y + h * 0.71;
    doc.setFillColor(pale).roundedRect(L, y, a + b, h, h * 0.24, h * 0.24, "F");
    doc.setDrawColor(fort).setLineWidth(0.35).roundedRect(L, y, a + b, h, h * 0.24, h * 0.24, "S").line(L + a, y, L + a, y + h);
    doc.setTextColor(fort).text(s, L + a / 2, base, { align: "center" });
    doc.setTextColor(ACCENT).text(String(i.natinf), L + a + b / 2, base, { align: "center" });
    plume("gras", Math.max(9, t * 0.45), fort); doc.text(libelleNature(i.nature, i.classe), L + a + b + 5, y + h * 0.62);
    y += h;
  };
  /** Bloc teinté : la hauteur est mesurée avant de peindre le fond. */
  const encadre = (dessiner: () => void, hauteur: number) => { reserve(hauteur); doc.setFillColor(FOND).setDrawColor(FILET).setLineWidth(0.25).roundedRect(L, y, W, hauteur, 3, 3, "FD"); dessiner(); };
  const lignes = (s: string, taille: number, largeur: number, style: Style = "texte") => { plume(style, taille); return (doc.splitTextToSize(propre(s), largeur) as string[]).length * taille * 0.49; };
  const fin = (nom: string): Fabrique => {
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p); doc.setDrawColor(FILET).setLineWidth(0.25).line(L, 283, L + W, 283);
      plume("texte", 8, GRIS);
      doc.text(`Édité le ${dateFr(new Date().toISOString())}. Information non officielle, seul Légifrance fait foi. Sources : page Sources de NAT-INF.`, L, 288.5);
      doc.text(`${p} / ${pages}`, L + W, 288.5, { align: "right" });
    }
    return { nom, blob: doc.output("blob") };
  };
  entete();
  return { doc, texte, espace, reserve, section, plaque, encadre, lignes, fin, ou: () => y, aller: (v: number) => { y = v; } };
}

export async function pdfMemento(id: string, titre: string, items: Infraction[], publieLe: string, regles: Regle[] = [], groupes: Groupe[] | null = null) {
  const d = await nouveau("Mémento");
  d.texte(titre, 20, "titre", MARINE);
  d.espace(1);
  d.texte(`Liste NATINF du ministère de la Justice publiée le ${dateFr(publieLe)}`, 9, "texte", GRIS);
  d.espace(5);
  if (regles.length) {
    d.section("Ce que dit la loi");
    for (const r of regles) {
      d.reserve(26);
      d.texte(`${r.valeur}. ${r.titre}`, 10, "gras");
      d.texte(`« ${r.citation} » (${reference(r.article)})`, 8.5);
      if (r.note) d.texte(r.note, 8.5, "texte", GRIS);
      d.espace(3);
    }
  }
  const tetes = new Map(groupes?.map((g) => [g.natinfs[0], g.titre]));
  for (const i of items) {
    const tete = tetes.get(i.natinf);
    if (tete) { d.reserve(52); d.section(tete); }
    d.reserve(34);
    d.plaque(i, 7.5);
    d.espace(5);
    d.texte(i.qualification, 9.5);
    d.espace(0.8);
    d.texte(`Définie par ${i.definition}`, 8, "texte", GRIS);
    d.texte(`Réprimée par ${i.repression}`, 8, "texte", GRIS);
    d.espace(6);
  }
  return d.fin(`memento-${id}.pdf`);
}

export async function pdfInfraction(i: Infraction, c: Circonstances = SANS_CIRCONSTANCES, r?: Redaction, peine?: Peine, jour?: string) {
  const d = await nouveau("Fiche NATINF");
  d.plaque(i, 15);
  d.espace(9);
  d.texte(i.qualification, 12.5, "gras");
  if (jour) { d.espace(1); d.texte(`Peine et textes à la date des faits : ${dateFr(jour)}`, 9, "texte", GRIS); }

  const chiffres = i.nature === "contravention" && amendeContravention(i).max ? [`${amendeContravention(i).max!.toLocaleString("fr-FR")} €`, "d'amende au maximum"]
    : peine ? [[peine.duree, peine.amende].filter(Boolean).join("  +  "), [peine.duree && peine.prison!.replace(/^.*?(d'emp|de p|de r|de d)/, "$1").replace(/ à perpétuité/, ""), peine.amende && "d'amende"].filter(Boolean).join(" et ")] : null;
  if (chiffres) {
    d.espace(3);
    const y0 = d.ou();
    d.encadre(() => { d.aller(y0 + 9.5); d.texte(chiffres[0], 20, "gras", ACCENT, L + 6, W - 12); d.aller(y0 + 15.5); d.texte(chiffres[1], 9, "texte", GRIS, L + 6, W - 12); }, 19.5);
    d.aller(y0 + 19.5 + 3);
  }

  d.section("Chef de prévention");
  d.texte(chefDePrevention(i, c, r?.chefs).slice(0, -1).map((p) => p.texte).join("") + ".", 10.5);

  d.section("Textes");
  d.texte("Définie par", 9, "gras", GRIS); d.texte(i.definition || "Non précisé dans la liste officielle", 9.5); d.espace(2);
  d.texte("Réprimée par", 9, "gras", GRIS); d.texte(i.repression || "Non précisé dans la liste officielle", 9.5);

  const [lus, utiles] = await Promise.all([getTextes(`${i.definition} ${i.repression}`), getTextesParCle(["C.P.P:706-55", "C.ROUTE:R121-6", "C.ROUTE:L232-3", "C.P.P:706-73"])]);
  const t = [...lus, utiles[2]].map((a) => ({ key: a.key, texte: a.texte?.texte ?? "" })), points = Number(r?.controles.find(([nom]) => /points/i.test(nom))?.[1]) || undefined;
  const afd = forfaitaire(i, t), officiel = (x: Controle) => ({ ...x, detail: [x.detail, x.citation && `« ${x.citation.replace(/\s*[.;]$/, "")} »`].filter(Boolean).join(". ") });
  for (const [titre, m] of [["Mesures possibles", [...mesures(i, peine, { adn: utiles[0]?.texte?.texte, sansInterception: utiles[1]?.texte?.texte, organisee: utiles[3]?.texte?.texte, repression: t }), ...(afd ? [officiel(afd)] : [])]], ["Contrôles routiers", controles(i, t, points).map(officiel)]] as const) {
    if (!m.length) continue;
    d.section(titre);
    for (const x of m) {
      const h = Math.max(6, d.lignes(x.nom, 9.5, 42), d.lignes(x.detail, 9, 104)); d.reserve(h);
      const y0 = d.ou();
      d.texte(x.nom, 9.5, "gras", ENCRE, L, 42); d.aller(y0);
      d.texte(x.mot, 9.5, "gras", x.statut === "possible" || x.statut === "oui" ? GRAVITE.c14[0] : x.statut === "non" ? GRIS : GRAVITE.c5[0], L + 44, 24); d.aller(y0);
      d.texte(x.detail, 9, "texte", GRIS, L + 70, 104); d.aller(y0 + h + 1.5);
    }
  }
  if (r?.complementaires.length) {
    d.section("Peines complémentaires");
    for (const p of r.complementaires) { d.reserve(d.lignes(p, 9, W - 5)); const y0 = d.ou(); d.texte("•", 9, "gras", ACCENT); d.aller(y0); d.texte(p, 9, "texte", ENCRE, L + 5, W - 5); d.espace(1); }
  }
  return d.fin(`natinf-${i.natinf}.pdf`);
}

const heure = (d: Date) => d.toLocaleString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

const jourPdf = (iso: string) => (iso ? new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : "sans date");
const suiviJournee = (x: Journee) => [x.debut && `De ${x.debut} à ${x.debut} le lendemain`, x.close ? `journée close le ${heure(new Date(x.close))}` : "journée non close"].filter(Boolean).join(", ");

/** Un seul PDF pour la journée : toutes les fiches d'intervention à la suite. */
export async function pdfDossier(x: Dossier, resumes: Resume[][]) {
  const d = await nouveau("Dossier d'intervention"), aujourdhui = jourLocal();
  d.texte(`Fiche Astreinte - ${jourPdf(x.date)} - Exportée le ${jourPdf(aujourdhui)}`, 15.5, "titre", MARINE);
  d.espace(1.5);
  d.texte([x.titre, x.service, `${x.fiches.length} intervention${x.fiches.length > 1 ? "s" : ""}`].filter(Boolean).join(", "), 10, "gras", ENCRE);
  d.texte(suiviJournee(x), 9.5, "texte", GRIS);
  const bloc = (titre: string, contenu: string) => { if (!contenu) return; d.espace(2); d.reserve(14); d.texte(titre, 9, "gras", GRIS); d.texte(contenu, 10.5); };
  x.fiches.forEach((f, k) => {
    d.section(`${k + 1}. ${f.titre || "Intervention"}`);
    const quand = f.debut && f.fin ? `de ${f.debut} à ${f.fin}` : f.debut && `à ${f.debut}`;
    d.texte([dateFr(jourDe(x, f.debut)), quand, f.lieu].filter(Boolean).join(", "), 9.5, "gras", GRIS);
    bloc("Faits", f.faits);
    if (resumes[k]?.length) { d.espace(3); d.texte("Infractions", 9, "gras", GRIS); d.espace(1); }
    for (const r of resumes[k] ?? []) {
      d.reserve(36);
      d.plaque(r.i, 7.5); d.espace(5);
      d.texte(r.i.qualification, 9.5, "gras"); d.espace(1);
      d.texte(`Peine : ${r.peine}`, 9.5);
      if (r.prescription) d.texte(`Prescription, cas général : ${dateFr(r.prescription)}`, 9.5);
      if (r.mesures.length) d.texte(`Mesures : ${r.mesures.map((m) => `${m.nom} (${m.mot.toLowerCase()})`).join(", ")}`, 9.5);
      d.espace(0.8);
      d.texte(`Définie par ${r.i.definition}`, 8, "texte", GRIS); d.texte(`Réprimée par ${r.i.repression}`, 8, "texte", GRIS);
      d.espace(4);
    }
    bloc("Observations", f.observations);
    if (f.gav) bloc("Début de garde à vue", heure(new Date(f.gav)));
  });
  return d.fin(`Fiche Astreinte - ${x.date || "sans date"} - ${aujourdhui}.pdf`);
}

/** Fiche de garde à vue, toujours en français, même si les droits ont été lus dans une autre langue. */
export async function pdfGav(g: GardeAVue, trouver: (n: number) => Infraction | undefined, langue: string) {
  const d = await nouveau("Garde à vue"), r = REGIMES[g.regime], h = (x: string) => (x ? heure(new Date(x)) : "non renseigné");
  const complet = (t: number) => new Date(t).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" });
  const retenue = g.regime === "retenue", nom = retenue ? "Retenue" : "Garde à vue";
  const ligne = (a: string, b: string, l = 58) => { if (!b) return; const haut = Math.max(5.4, d.lignes(b, 10, W - l), d.lignes(a, 9, l - 4)); d.reserve(haut); const y0 = d.ou(); d.texte(a, 9, "gras", GRIS, L, l - 4); d.aller(y0); d.texte(b, 10, "texte", ENCRE, L + l, W - l); d.aller(y0 + haut + 0.8); };
  d.texte(`Fiche ${nom} - Personne ${g.rang}`, 20, "titre", MARINE);
  d.espace(1);
  d.texte(g.procedure ? `Procédure ${g.procedure}` : "Procédure non renseignée", 10.5, "gras");
  d.texte("Fiche anonyme : l'identité figure seulement dans la procédure", 9, "texte", GRIS);
  d.section("Mesure");
  ligne("Régime", `${r.nom}, ${r.articles}`); ligne("Début", g.debut ? complet(new Date(g.debut).getTime()) : h("")); if (g.notification) ligne("Notification des droits", h(g.notification));
  if (g.deja) ligne("Temps déjà passé, mêmes faits", enHeures(g.deja * 60_000));
  ligne("Durée autorisée", g.prolongations.length ? `${duree(g)} heures, dont ${duree(g) - r.base} de prolongation` : `${r.base} heures, sans prolongation`); if (g.debut) ligne("Échéance", complet(echeance(g)));
  if (g.motifs.length) ligne("Motifs (art. 62-2)", g.motifs.map((m) => MOTIFS[m]).filter(Boolean).join(", "));
  ligne("Fin de la mesure", g.fin ? [complet(new Date(g.fin).getTime()), g.issue].filter(Boolean).join(", ") : "Mesure en cours à l'export");
  if (g.natinfs.length) {
    d.section(g.natinfs.length > 1 ? "Infractions visées" : "Infraction visée");
    for (const n of g.natinfs) { const f = trouver(n); if (f) { d.reserve(20); d.plaque(f, 7.5); d.espace(5); d.texte(f.qualification, 9.5); d.espace(4); } }
  }
  d.section("Droits");
  if (langue) ligne("Langue de lecture", langue); if (g.interprete) ligne("Interprète", g.interprete);
  for (const m of droitsPour(g.regime)) {
    const x = g.droits[m.id]; if (m.pour === "etranger" && !x) continue;
    ligne(m.nom, [x?.notifie ? "Notifié" : "Non coché", m.info ? "" : x?.demande === "oui" ? `demandé${x.heure ? ` le ${h(x.heure)}` : ""}` : x?.demande === "non" ? "non demandé" : "réponse non renseignée", x?.suite].filter(Boolean).join(", "), 84);
  }
  if (g.emargement) ligne("Émargement", g.emargement === "signe" ? "Signé" : "Refus de signer", 84);
  if (g.prolongations.length) { d.section("Prolongations"); g.prolongations.forEach((p, k) => ligne(`${k + 1}. ${p.heures} heures`, [p.autorite, p.le && `décision du ${h(p.le)}`].filter(Boolean).join(", "))); }
  if (g.actions.length) {
    d.section("Déroulement");
    for (const a of [...g.actions].sort((p, q) => p.debut.localeCompare(q.debut))) ligne(a.debut ? `${h(a.debut)}${a.fin ? ` à ${a.fin.slice(0, 10) === a.debut.slice(0, 10) ? a.fin.slice(11) : h(a.fin)}` : ""}` : "Heure non renseignée", [a.quoi, a.note].filter(Boolean).join(" : "));
    const t = totaux(g); if (t.length) { d.espace(1); d.texte(`Durées cumulées. ${t.join(", ")}`, 9.5, "gras"); }
  }
  if (g.observations) { d.section("Observations"); d.texte(g.observations, 10.5); }
  d.section("Avertissement");
  for (const p of AVERTISSEMENT) { d.texte(p, 8.5, "texte", GRIS); d.espace(1.5); }
  return d.fin(`${retenue ? "retenue" : "garde-a-vue"}-${[g.procedure || g.debut.slice(0, 10), `personne-${g.rang}`].join("-").toLowerCase()}.pdf`);
}

export async function pdfAstreinte(a: Astreinte, trouver: (n: number) => Infraction | undefined) {
  const d = await nouveau("Notes d'astreinte");
  d.texte(`Astreinte du ${new Date(a.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`, 20, "titre", MARINE);
  d.espace(1);
  d.texte([a.service, `${a.interventions.length} intervention${a.interventions.length > 1 ? "s" : ""}`].filter(Boolean).join(", "), 10, "texte", GRIS);
  d.texte(suiviJournee(a), 9.5, "texte", GRIS);
  a.interventions.forEach((x, k) => {
    d.section(`${k + 1}. ${x.objet || "Intervention"}`);
    const quand = x.debut && x.fin ? `De ${x.debut} à ${x.fin}` : x.debut && `À ${x.debut}`;
    if (quand || x.lieu) { d.texte([jourDe(a, x.debut) !== a.date && dateFr(jourDe(a, x.debut)), quand, x.lieu].filter(Boolean).join(", "), 9.5, "gras", GRIS); d.espace(1); }
    if (x.texte) d.texte(x.texte, 10.5);
    for (const n of x.natinfs) { const f = trouver(n); if (f) { d.espace(1); d.texte(`NATINF ${n} : ${f.qualification}`, 9, "texte", ACCENT); } }
  });
  return d.fin(`astreinte-${a.date}.pdf`);
}
