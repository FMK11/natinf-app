/**
 * Relit chaque nuit les sommaires de codes.droit.org et de dictionnaire-juridique.com.
 * Seuls les titres, dates et adresses sont gardés : les PDF et les définitions restent sur leur site.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { telechargerTout } from "./telecharger.ts";
import type { CodesFile, DicoFile } from "../src/lib/types.ts";

const DATA = new URL("../public/data/", import.meta.url);
const today = new Date().toISOString().slice(0, 10);
const NOMMEES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", ecirc: "ê", euml: "ë", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", ouml: "ö", ucirc: "û", ugrave: "ù", uuml: "ü", icirc: "î", iuml: "ï", oelig: "œ", aelig: "æ", rsquo: "'", laquo: "«", raquo: "»", ndash: "-", hellip: "..." };
const decoder = (s: string) => s.replace(/&(?:#(\d+)|(\w+));/g, (m, d, n: string) =>
  d ? String.fromCodePoint(+d) : NOMMEES[n] ?? (NOMMEES[n.toLowerCase()]?.toUpperCase() ?? m)).replace(/\s+/g, " ").trim();
const page = async (url: string) => (await telechargerTout(url)).toString("utf8");

/** Site refondu ou page tronquée : refuser plutôt que publier une liste vide. */
function ecrire(nom: string, n: number, min: number, contenu: unknown) {
  if (n < min) throw new Error(`${nom} : ${n} entrées lues, ${min} attendues. L'ancienne liste est gardée.`);
  writeFileSync(new URL(nom, DATA), JSON.stringify(contenu));
  console.log(`${nom} : ${n} entrées`);
}

async function codes() {
  const html = await page("https://codes.droit.org/");
  const out: CodesFile["codes"] = [];
  for (const m of html.matchAll(/<dl [^>]*data-weight='(\d+)'[^>]*>([\s\S]*?)<\/dl>/g)) {
    const nom = decoder(/<dt class='nom'>([^<]+)/.exec(m[2])?.[1] ?? ""), date = /\((\d{4}-\d\d-\d\d)\)/.exec(m[2])?.[1], pdf = /href="(PDF\/[^"]+\.pdf)"/.exec(m[2])?.[1];
    if (nom && date && pdf) out.push({ nom, modifieLe: date, octets: Number(m[1]), url: new URL(encodeURI(decoder(pdf)), "https://codes.droit.org/").href });
  }
  out.sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  ecrire("codes.json", out.length, 60, { controleLe: today, codes: out } satisfies CodesFile);
}

async function dictionnaire() {
  const [html, plan] = await Promise.all([page("https://www.dictionnaire-juridique.com/"), page("https://www.dictionnaire-juridique.com/sitemap.xml")]);
  // Le site donne la même date à toutes ses pages : elle vaut pour l'ensemble, pas pour une définition.
  const majLe = [...plan.matchAll(/<lastmod>(\d{4}-\d\d-\d\d)/g)].map((m) => m[1]).sort().at(-1) ?? "";
  const ancien = existsSync(new URL("dictionnaire.json", DATA)) ? (JSON.parse(readFileSync(new URL("dictionnaire.json", DATA), "utf8")) as DicoFile) : null;
  const avant = new Set(ancien?.termes.map((t) => t[1]));
  const vus = new Map<string, DicoFile["termes"][number]>();
  for (const m of html.matchAll(/<li><a href="\/definition\/([a-z0-9-]+)\.php">([^<]+)<\/a><\/li>/g)) {
    const terme = decoder(m[2]);
    vus.set(`${terme}|${m[1]}`, [terme, m[1]]);
  }
  const termes = [...vus.values()].sort((a, b) => a[0].localeCompare(b[0], "fr"));
  const nouveaux = ancien ? [...new Set(termes.filter((t) => !avant.has(t[1])).map((t) => t[1]))] : [];
  ecrire("dictionnaire.json", termes.length, 1000, { controleLe: today, majLe, termes, nouveaux: nouveaux.length ? nouveaux : ancien?.nouveaux ?? [] } satisfies DicoFile);
}

const bilan = await Promise.allSettled([codes(), dictionnaire()]);
for (const b of bilan) if (b.status === "rejected") { console.error(String(b.reason)); process.exitCode = 1; }
