import { jsPDF } from "jspdf";
import { SANS_CIRCONSTANCES, texteDuChef } from "./prevention";
import { dateFr, libelleNature, type Infraction } from "./data";

const L = 18, W = 174, BAS = 278;

function nouveau(titre: string) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 22;
  const texte = (s: string, taille = 10, gras = false, gris = false) => {
    doc.setFont("helvetica", gras ? "bold" : "normal").setFontSize(taille).setTextColor(gris ? 95 : 25);
    for (const ligne of doc.splitTextToSize(s, W) as string[]) {
      if (y > BAS) { doc.addPage(); y = 20; }
      doc.text(ligne, L, y);
      y += taille * 0.48;
    }
  };
  const espace = (mm: number) => { y += mm; };
  const reserve = (mm: number) => { if (y + mm > BAS) { doc.addPage(); y = 20; } };
  const fin = (nom: string) => {
    const pages = doc.getNumberOfPages();
    for (let p = 1; p <= pages; p++) {
      doc.setPage(p).setFont("helvetica", "normal").setFontSize(8).setTextColor(95);
      doc.text(`Édité le ${dateFr(new Date().toISOString())}. Information non officielle, seul Légifrance fait foi. Page ${p}/${pages}`, L, 290);
    }
    doc.save(nom);
  };
  texte(titre, 16, true);
  espace(3);
  return { texte, espace, reserve, fin };
}

export function pdfMemento(id: string, titre: string, items: Infraction[], publieLe: string) {
  const d = nouveau(titre);
  d.texte(`Liste NATINF du ministère de la Justice publiée le ${dateFr(publieLe)}`, 9, false, true);
  d.espace(5);
  for (const i of items) {
    d.reserve(26);
    d.texte(`${i.natinf}   ${libelleNature(i.nature, i.classe)}`, 11, true);
    d.texte(i.qualification, 9.5);
    d.texte(`Définie par ${i.definition}`, 8, false, true);
    d.texte(`Réprimée par ${i.repression}`, 8, false, true);
    d.espace(4);
  }
  d.fin(`memento-${id}.pdf`);
}

export function pdfInfraction(i: Infraction) {
  const d = nouveau(`NATINF ${i.natinf}`);
  d.texte(libelleNature(i.nature, i.classe), 11, true);
  d.texte(i.qualification, 11);
  for (const [t, v] of [["Définie par", i.definition], ["Réprimée par", i.repression], ["Chef de prévention", texteDuChef(i, SANS_CIRCONSTANCES)]]) {
    d.espace(5); d.texte(t, 11, true); d.texte(v);
  }
  d.fin(`natinf-${i.natinf}.pdf`);
}
