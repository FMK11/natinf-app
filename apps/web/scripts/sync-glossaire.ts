/**
 * Glossaire : définitions de Service-Public (DILA, licence ouverte) relues une fois par mois et recopiées telles quelles,
 * et passages de loi relus à chaque passage dans public/data/textes. `--force` relit Service-Public sans attendre le mois suivant.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import { TERMES } from "../src/data/glossaire.ts";
import { passage, type Abreviations, type GlossaireFile } from "../src/lib/glossaire.ts";
import type { Texte } from "../src/lib/types.ts";
import { telechargerTout } from "./telecharger.ts";

const DATA = new URL("../public/data/", import.meta.url), FICHIER = new URL("glossaire.json", DATA);
const ZIP = "https://lecomarquage.service-public.gouv.fr/vdd/3.4/part/zip/vosdroits-latest.zip";
/** Rubriques de Service-Public utiles sur le terrain. */
const SUJETS = /<dc:subject>[^<]*(Justice|Transports)/;
/** Abréviations de liste de pays ou accords de mots : pas des définitions. */
const ECARTES = /^\[|^USA|^Europée?n|^Minorée?s?$|^Majorée?s?$|^Espace économique européen|outre-mer/i;
const MIN = 400;
/** Liste NATINF : le glossaire des abréviations y est joint comme documentation (licence ouverte). */
const NATINF = "https://www.data.gouv.fr/api/1/datasets/liste-des-infractions-en-vigueur-de-la-nomenclature-natinf/";

export function abreviations(b: Buffer): Abreviations["lignes"] {
  let t = b.toString("utf8");
  if (t.includes("\ufffd")) t = new TextDecoder("windows-1252").decode(b);
  let groupe = "";
  const lignes = t.replace(/^\ufeff/, "").split(/\r?\n/).slice(2).map((l) => l.split(";").map((c) => c.replace(/^"|"$/g, "").trim())).filter((c) => c[0] && c[1])
    .map(([a, l, g]): [string, string, string] => [a, l, groupe = g || groupe]);
  if (lignes.length < 60 || !lignes.some(([a, l]) => a === "C.PENAL" && l === "code pénal")) throw new Error(`Glossaire NATINF illisible : ${lignes.length} abréviations`);
  return lignes;
}
async function lireAbreviations(): Promise<Abreviations> {
  const { resources } = JSON.parse((await telechargerTout(NATINF)).toString("utf8")) as { resources: { title: string; format: string; url: string; last_modified: string }[] };
  const r = resources.filter((x) => x.format === "csv" && /glossaire/i.test(x.title)).sort((a, b) => b.last_modified.localeCompare(a.last_modified))[0];
  if (!r) throw new Error("Glossaire NATINF absent de data.gouv.fr");
  return { titre: r.title, lignes: abreviations(await telechargerTout(r.url)) };
}

/** Lit les fichiers d'une archive ZIP, sans dépendance. */
export function* dezipper(b: Buffer): Generator<[string, () => Buffer]> {
  let fin = b.length - 22;
  while (fin >= 0 && b.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) throw new Error("Archive ZIP illisible");
  let p = b.readUInt32LE(fin + 16);
  for (let n = b.readUInt16LE(fin + 10); n > 0; n--) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error("Archive ZIP abîmée");
    const methode = b.readUInt16LE(p + 10), taille = b.readUInt32LE(p + 20), lNom = b.readUInt16LE(p + 28), local = b.readUInt32LE(p + 42);
    const nom = b.toString("utf8", p + 46, p + 46 + lNom);
    yield [nom, () => {
      const d = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28), brut = b.subarray(d, d + taille);
      if (methode === 0) return brut;
      if (methode === 8) return inflateRawSync(brut, { maxOutputLength: 20_000_000 });
      throw new Error(`${nom} : compression ${methode} inconnue`);
    }];
    p += 46 + lNom + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
}

const NOMMEES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const texteNu = (x: string) => x.replace(/<\/(Paragraphe|Item|Titre)>/g, "\n").replace(/<[^>]+>/g, "")
  .replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : NOMMEES[n] ?? m)
  .split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n");

export function definitions(xml: string): GlossaireFile["sp"] {
  return [...xml.matchAll(/<Definition ID="(R\d+)"[^>]*><Titre>([\s\S]*?)<\/Titre>[\s\S]*?<Texte>([\s\S]*?)<\/Texte>/g)].map((m) => [texteNu(m[2]), m[1], texteNu(m[3])]);
}

async function main() {
  const aujourdhui = new Date().toISOString().slice(0, 10), ancien = existsSync(FICHIER) ? (JSON.parse(readFileSync(FICHIER, "utf8")) as GlossaireFile) : null;
  const textes: Record<string, Texte> = {};
  for (const f of readdirSync(new URL("textes/", DATA))) if (/^\d+\.json$/.test(f)) Object.assign(textes, JSON.parse(readFileSync(new URL(`textes/${f}`, DATA), "utf8")));
  const loi: GlossaireFile["loi"] = {};
  for (const t of TERMES) { const p = passage(t, textes); if (p) loi[t.terme] = p; else if (t.cle) console.warn(`Passage introuvable, loi non affichée : ${t.terme} (${t.cle})`); }
  const out: GlossaireFile = { controleLe: ancien?.controleLe ?? "", sp: ancien?.sp ?? [], nouveaux: ancien?.nouveaux ?? [], loi, abr: ancien?.abr };

  let erreur: unknown;
  const duMois = process.argv.includes("--force") || out.controleLe.slice(0, 7) !== aujourdhui.slice(0, 7);
  if (duMois || !out.abr) try { out.abr = await lireAbreviations(); console.log(`Glossaire NATINF : ${out.abr.lignes.length} abréviations (${out.abr.titre})`); } catch (e) { erreur = e; }
  if (duMois) {
    try {
      const vues = new Map<string, GlossaireFile["sp"][number]>();
      for (const [nom, lire] of dezipper(await telechargerTout(ZIP))) {
        if (!/(^|\/)[FN]\d+\.xml$/.test(nom)) continue;
        const xml = lire().toString("utf8");
        if (SUJETS.test(xml)) for (const d of definitions(xml)) if (d[0] && d[2] && !ECARTES.test(d[0])) vues.set(d[1], d);
      }
      const sp = [...vues.values()].sort((a, b) => a[0].localeCompare(b[0], "fr") || a[1].localeCompare(b[1]));
      // Archive tronquée ou format changé : refuser plutôt que vider le glossaire
      if (sp.length < MIN) throw new Error(`${sp.length} définitions lues, ${MIN} attendues`);
      const avant = new Set(ancien?.sp.map((d) => d[1]));
      out.sp = sp; out.controleLe = aujourdhui;
      out.nouveaux = ancien?.sp.length ? sp.filter((d) => !avant.has(d[1])).map((d) => d[1]) : [];
      console.log(`Service-Public : ${sp.length} définitions, ${out.nouveaux.length} nouvelles`);
    } catch (e) { erreur = e; }
  } else console.log(`Service-Public déjà relu ce mois-ci, le ${out.controleLe}`);
  if (!out.sp.length) throw erreur;
  writeFileSync(FICHIER, JSON.stringify(out));
  if (erreur) throw erreur; // les anciennes définitions restent, nouvel essai la nuit suivante
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
