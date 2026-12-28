/**
 * Formulaires officiels de notification des droits (garde à vue, retenue, audition libre), en plus de 30 langues.
 * Source : ministère de la Justice, Licence Ouverte 2.0. Contrôlé chaque nuit : un formulaire est repris si son adresse
 * ou son contenu a changé, et l'app affiche la nouvelle version dès sa prochaine ouverture.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";

const PAGE = "https://www.justice.gouv.fr/documentation/ressources/formulaires-notification-droits";
const DOSSIER = new URL("../public/data/droits/", import.meta.url), INDEX = new URL("index.json", DOSSIER);
interface Doc { fichier: string; du: string; source: string; /** Empreinte donnée par le serveur */ v?: string; /** Dernière modification du fichier officiel */ maj?: string }
interface Langue { nom: string; ici: string; code: string; docs: Record<string, Doc> }
interface Index { source: string; controleLe: string; langues: Langue[] }

/** Nom français, code et nom que la personne reconnaîtra. */
const LANGUES: Record<string, [string, string]> = {
  français: ["fr", "Français"], albanais: ["sq", "Shqip"], allemand: ["de", "Deutsch"], amharique: ["am", "አማርኛ"], anglais: ["en", "English"], arabe: ["ar", "العربية"], arménien: ["hy", "Հայերեն"],
  bosniaque: ["bs", "Bosanski"], bulgare: ["bg", "Български"], "chinois simplifié": ["zh-Hans", "简体中文"], cantonais: ["yue", "廣東話"], croate: ["hr", "Hrvatski"], espagnol: ["es", "Español"], géorgien: ["ka", "ქართული"],
  hongrois: ["hu", "Magyar"], italien: ["it", "Italiano"], kunama: ["kun", "Kunama"], mandarin: ["zh-Hant", "國語"], mongol: ["mn", "Монгол"], néerlandais: ["nl", "Nederlands"], oromo: ["om", "Afaan Oromoo"], ourdou: ["ur", "اردو"],
  "peul FF": ["ff", "Fulfulde"], "peul FU": ["fuc", "Pulaar"], polonais: ["pl", "Polski"], portugais: ["pt", "Português"], romani: ["rom", "Romani"], roumain: ["ro", "Română"], russe: ["ru", "Русский"], serbe: ["sr", "Srpski"],
  singhalais: ["si", "සිංහල"], slovaque: ["sk", "Slovenčina"], tamoul: ["ta", "தமிழ்"], tchèque: ["cs", "Čeština"], tigrigna: ["ti", "ትግርኛ"], turc: ["tr", "Türkçe"], ukrainien: ["uk", "Українська"],
};
export function modele(titre: string): string | null {
  const t = titre.toLowerCase();
  if (/audition libre/.test(t)) return "libre";
  if (/retenue/.test(t)) return "retenue";
  if (/plus de 16 ans/.test(t)) return "mineur16";
  if (/plus de 13 ans/.test(t)) return "mineur";
  if (/706-73-1/.test(t)) return "organisee2";
  if (/cop?r?pore|in cor/.test(t)) return "incorpore";
  if (/stup[ée]fiants/.test(t)) return "stups";
  if (/terrorisme/.test(t)) return "terrorisme";
  if (/criminalit[ée]/.test(t)) return "organisee";
  return /droit commun/.test(t) ? "commun" : null;
}
const decoder = (s: string) => s.replace(/<[^>]+>/g, " ").replace(/&#0?39;|&rsquo;|&#x27;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&([a-z])(acute|grave|circ|cedil|uml);/gi, (_, l: string, a: string) => (l + { acute: "\u0301", grave: "\u0300", circ: "\u0302", cedil: "\u0327", uml: "\u0308" }[a.toLowerCase()]!).normalize("NFC")).replace(/\s+/g, " ").trim();

export function lirePage(html: string) {
  const trouves: { langue: string; type: string; source: string; du: string }[] = [], ignores: string[] = [];
  for (const m of html.matchAll(/<a[^>]*href="([^"]+\.pdf)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const source = new URL(decoder(m[1]), PAGE).href, titre = decoder(m[2]);
    if (new URL(source).hostname !== "www.justice.gouv.fr") continue;
    const t = /formulaire (.*) en (?:langue )?(.+?)(?:\s*PDF\b.*)?$/i.exec(titre), type = t && modele(t[1]);
    if (!t || !type) { ignores.push(titre); continue; }
    trouves.push({ langue: t[2].trim(), type, source, du: /\/(20\d\d-\d\d)\//.exec(source)?.[1] ?? "" });
  }
  return { trouves, ignores };
}

const jour = (r: Response) => { const d = Date.parse(r.headers.get("last-modified") ?? ""); return Number.isNaN(d) ? undefined : new Date(d).toISOString().slice(0, 10); };

async function principal() {
  const lire = async (u: string, h: Record<string, string> = {}) => { const r = await fetch(u, { headers: { "User-Agent": "Mozilla/5.0", ...h }, signal: AbortSignal.timeout(60_000) }); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
  const { trouves, ignores } = lirePage(await (await lire(PAGE)).text());
  const ancien: Index | null = existsSync(INDEX) ? (JSON.parse(await readFile(INDEX, "utf8")) as Index) : null;
  const avant = ancien?.langues.reduce((s, l) => s + Object.keys(l.docs).length, 0) ?? 0;
  // Une page vidée ou refondue ne doit jamais effacer les formulaires déjà en place
  if (trouves.length < Math.max(100, avant * 0.8)) throw new Error(`Seulement ${trouves.length} formulaires lus`);
  await mkdir(DOSSIER, { recursive: true });
  const connus = new Map(ancien?.langues.flatMap((l) => Object.values(l.docs).map((d) => [d.source, d] as const)) ?? []);
  const langues = new Map<string, Langue>(), file: (() => Promise<void>)[] = [];
  let neufs = 0;
  for (const x of trouves) {
    const [code, ici] = LANGUES[x.langue] ?? [x.langue.normalize("NFD").replace(/[^a-zA-Z]/g, "").toLowerCase(), x.langue];
    const l = langues.get(code) ?? { nom: x.langue.charAt(0).toUpperCase() + x.langue.slice(1), ici, code, docs: {} };
    langues.set(code, l);
    if (l.docs[x.type] && l.docs[x.type].du >= x.du) continue;
    const fichier = `${code}-${x.type}.pdf`;
    const doc: Doc = { fichier, du: x.du, source: x.source }, connu = connus.get(x.source);
    l.docs[x.type] = doc;
    file.push(async () => {
      if (connu?.fichier === fichier && existsSync(new URL(fichier, DOSSIER))) {
        // Un octet suffit pour lire l'empreinte. Un serveur muet ne retire jamais un formulaire en place.
        const r = await lire(x.source, { Range: "bytes=0-0" }).catch(() => null), v = r?.headers.get("etag") ?? undefined;
        await r?.body?.cancel();
        if (!r || !v || !connu.v || v === connu.v) { doc.v = connu.v ?? v; doc.maj = connu.maj ?? (r ? jour(r) : undefined); return; }
      }
      const r = await lire(x.source), o = new Uint8Array(await r.arrayBuffer());
      doc.v = r.headers.get("etag") ?? undefined; doc.maj = jour(r);
      if (String.fromCharCode(...o.subarray(0, 5)) !== "%PDF-") throw new Error(`Pas un PDF : ${x.source}`);
      await writeFile(new URL(fichier, DOSSIER), o); neufs++;
    });
  }
  await Promise.all(Array.from({ length: 6 }, async () => { for (let f = file.shift(); f; f = file.shift()) await f(); }));
  const liste = [...langues.values()].sort((a, b) => (a.code === "fr" ? -1 : b.code === "fr" ? 1 : a.nom.localeCompare(b.nom, "fr")));
  const gardes = new Set(liste.flatMap((l) => Object.values(l.docs).map((d) => d.fichier)));
  for (const f of await readdir(DOSSIER)) if (f.endsWith(".pdf") && !gardes.has(f)) await rm(new URL(f, DOSSIER));
  await writeFile(INDEX, JSON.stringify({ source: PAGE, controleLe: new Date().toISOString().slice(0, 10), langues: liste } satisfies Index));
  console.log(`${gardes.size} formulaires, ${liste.length} langues, ${neufs} téléchargés${ignores.length ? `, ignorés : ${ignores.join(" ; ")}` : ""}`);
}
if (process.argv[1]?.endsWith("sync-droits.ts")) await principal();
