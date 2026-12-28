import { jsPDF } from "jspdf";
import texteUrl from "@/fonts/pdf-texte.ttf?url";
import grasUrl from "@/fonts/pdf-gras.ttf?url";
import titreUrl from "@/fonts/pdf-titre.ttf?url";
import { AMENDE_MAX, dateFr, libelleNature, sigle, teinte, type Infraction, type Teinte } from "./data";
import type { Astreinte, Dossier } from "./carnet";
import type { Fabrique } from "./exports";
import type { Resume } from "./resume";
import { finGardeAVue } from "./calculs";
import { mesures } from "./mesures";
import type { Redaction } from "./natinfo";
import type { Peine } from "./peines";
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

export async function pdfMemento(id: string, titre: string, items: Infraction[], publieLe: string) {
  const d = await nouveau("Mémento");
  d.texte(titre, 20, "titre", MARINE);
  d.espace(1);
  d.texte(`Liste NATINF du ministère de la Justice publiée le ${dateFr(publieLe)}`, 9, "texte", GRIS);
  d.espace(5);
  for (const i of items) {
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

  const chiffres = i.nature === "contravention" && AMENDE_MAX[i.classe] ? [`${AMENDE_MAX[i.classe].toLocaleString("fr-FR")} €`, "d'amende au maximum"]
    : peine ? [[peine.duree, peine.amende].filter(Boolean).join("  +  "), [peine.duree && peine.prison!.replace(/^.*?(d'emp|de r|de d)/, "$1").replace(/ à perpétuité/, ""), peine.amende && "d'amende"].filter(Boolean).join(" et ")] : null;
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

  const m = mesures(i, peine, {});
  if (m.length) {
    d.section("Mesures possibles");
    for (const x of m) {
      const h = Math.max(6, d.lignes(x.detail, 9, 104)); d.reserve(h);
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
const enFichier = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export async function pdfDossier(x: Dossier, resumes: Resume[]) {
  const d = await nouveau("Dossier d'intervention");
  d.texte(x.titre || "Intervention", 20, "titre", MARINE);
  d.espace(1);
  d.texte([x.date && dateFr(x.date), x.heure && `à ${x.heure}`, x.lieu].filter(Boolean).join(", "), 10, "texte", GRIS);
  if (x.faits) { d.section("Faits"); d.texte(x.faits, 10.5); }
  if (x.gav) {
    const debut = new Date(x.gav);
    d.section("Garde à vue");
    d.texte(`Début : ${heure(debut)}`, 10); d.texte(`24 heures : ${heure(finGardeAVue(debut, 24))}`, 10); d.texte(`48 heures, si prolongation : ${heure(finGardeAVue(debut, 48))}`, 10);
  }
  if (resumes.length) d.section(`Infractions (${resumes.length})`);
  for (const r of resumes) {
    d.reserve(40);
    d.plaque(r.i, 7.5); d.espace(5);
    d.texte(r.i.qualification, 9.5, "gras"); d.espace(1);
    d.texte(`Peine : ${r.peine}`, 9.5);
    if (r.prescription) d.texte(`Prescription, cas général : ${dateFr(r.prescription)}`, 9.5);
    if (r.mesures.length) d.texte(`Mesures : ${r.mesures.map((m) => `${m.nom} (${m.mot.toLowerCase()})`).join(", ")}`, 9.5);
    d.espace(0.8);
    d.texte(`Définie par ${r.i.definition}`, 8, "texte", GRIS); d.texte(`Réprimée par ${r.i.repression}`, 8, "texte", GRIS);
    d.espace(6);
  }
  if (x.observations) { d.section("Observations"); d.texte(x.observations, 10.5); }
  return d.fin(`dossier-${[x.date, enFichier(x.titre)].filter(Boolean).join("-") || "intervention"}.pdf`);
}

export async function pdfAstreinte(a: Astreinte, trouver: (n: number) => Infraction | undefined) {
  const d = await nouveau("Notes d'astreinte");
  d.texte(`Astreinte du ${new Date(a.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}`, 20, "titre", MARINE);
  d.espace(1);
  d.texte([a.service, `${a.interventions.length} intervention${a.interventions.length > 1 ? "s" : ""}`].filter(Boolean).join(", "), 10, "texte", GRIS);
  a.interventions.forEach((x, k) => {
    d.section(`${k + 1}. ${x.objet || "Intervention"}`);
    const quand = x.debut && x.fin ? `De ${x.debut} à ${x.fin}` : x.debut && `À ${x.debut}`;
    if (quand || x.lieu) { d.texte([quand, x.lieu].filter(Boolean).join(", "), 9.5, "gras", GRIS); d.espace(1); }
    if (x.texte) d.texte(x.texte, 10.5);
    for (const n of x.natinfs) { const f = trouver(n); if (f) { d.espace(1); d.texte(`NATINF ${n} : ${f.qualification}`, 9, "texte", ACCENT); } }
  });
  return d.fin(`astreinte-${a.date}.pdf`);
}
