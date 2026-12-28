/**
 * Textes de loi officiels : open data LEGI de la DILA (la base de Légifrance), sans clé d'API.
 * Première exécution : archive complète (1,2 Go lus en flux). Ensuite : archives quotidiennes seulement.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { telecharger, telechargerTout } from "./telecharger.ts";
import { createGunzip } from "node:zlib";
import { Readable } from "node:stream";
import { CODES, estLoi, normNum, parseRefs, sigleTexte, shardOf, SHARDS } from "../src/lib/articles.ts";
import type { Ancien, NatinfFile, Texte } from "../src/lib/types.ts";
import { ARRETES, ARTICLES_OUTILS } from "../src/data/outils.ts";

const BASE = "https://echanges.dila.gouv.fr/OPENDATA/LEGI/";
const DIR = new URL("../public/data/textes/", import.meta.url);
const STATE = new URL("etat.json", DIR);
/** Versions passées, pour lire un article à la date des faits. Au-delà de 10 ans, l'app renvoie à Légifrance. */
const ANCIENS = new URL("../public/data/textes-anciens/", import.meta.url);
const ANS = 10;

const natinf = JSON.parse(readFileSync(new URL("../public/data/natinf.json", import.meta.url), "utf8")) as NatinfFile;
const wanted = new Set<string>(ARTICLES_OUTILS);
for (const r of natinf.rows) for (const a of [...parseRefs(r[4]), ...parseRefs(r[5])]) if (a.code || estLoi(a.key)) wanted.add(a.key);
const lois = new Set([...wanted].filter(estLoi).map((k) => k.split(":")[0]));

const byTitle = new Map(Object.entries(CODES).map(([k, v]) => [v.toLowerCase(), k]));
const store = new Map<string, Texte>();
const anciens = new Map<string, Map<string, Ancien>>();
const seenTitles = new Set<string>();
const today = new Date().toISOString().slice(0, 10);
const seuil = `${Number(today.slice(0, 4)) - ANS}${today.slice(4)}`;

const tag = (x: string, t: string) => x.match(new RegExp(`<${t}>([^<]*)</${t}>`))?.[1] ?? "";
const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s: string) =>
  s.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (m, d, h, n) =>
    d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : ENT[n] ?? m);

function toText(xml: string): string {
  const html = xml.match(/<BLOC_TEXTUEL>\s*<CONTENU>([\s\S]*?)<\/CONTENU>/)?.[1] ?? "";
  return decode(
    html.replace(/\s+/g, " ").replace(/<br\s*\/?>|<\/(?:p|div|tr|li|h\d)>/gi, "\n").replace(/<\/t[dh]>/gi, " | ").replace(/<[^>]+>/g, ""),
  ).replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function onArticle(xml: string) {
  const arrete = Object.entries(ARRETES).find(([id]) => xml.includes(`cid="${id}"`))?.[1];
  const title = decode(xml.match(/<TITRE_TXT[^>]*>([^<]*)</)?.[1] ?? "").replace(/\.$/, "").trim().toLowerCase();
  const loi = arrete || byTitle.has(title) ? null : sigleTexte(title);
  const code = arrete ?? byTitle.get(title) ?? (loi && lois.has(loi) ? loi : null);
  if (!code) return;
  seenTitles.add(title);
  const key = `${code}:${normNum(tag(xml, "NUM"))}`;
  if (!wanted.has(key)) return;
  const id = tag(xml, "ID"), etat = tag(xml, "ETAT"), debut = tag(xml, "DATE_DEBUT"), fin = tag(xml, "DATE_FIN");
  const cur = store.get(key);
  // Une version « mort-née » n'a jamais été en vigueur. Un même identifiant relu remplace le précédent.
  if (!/MORT_NE|ANNULE/.test(etat) && debut < fin && fin <= today && fin > seuil) {
    if (!anciens.has(key)) anciens.set(key, new Map());
    anciens.get(key)!.set(id, { id, debut, fin, texte: toText(xml) });
  } else anciens.get(key)?.delete(id);
  // Un article en vigueur dont l'abrogation est déjà votée est à l'état ABROGE_DIFF : les dates font foi.
  if (/^(VIGUEUR|ABROGE_DIFF|MODIFIE|ABROGE)/.test(etat) && debut <= today && (!fin || fin > today)) {
    if (!cur?.texte || debut >= cur.debut)
      store.set(key, { id, debut, texte: toText(xml), ...(fin && fin < "2900" ? { fin } : {}), ...(cur?.next && cur.next > today ? { next: cur.next } : {}) });
  } else if (etat.startsWith("VIGUEUR") && debut > today && debut < "2900") {
    store.set(key, { ...(cur ?? { id: "", debut: "", texte: "" }), next: debut });
  } else if (cur?.id === id) store.delete(key);
}

/** Lecture d'une archive tar.gz en flux, sans rien écrire sur le disque. */
async function readArchive(name: string) {
  const gz = createGunzip();
  const src = Readable.from(telecharger(BASE + name));
  src.on("error", (e) => gz.destroy(e));
  src.pipe(gz);
  let buf = Buffer.alloc(0), longName = "", count = 0;
  let cur: { keep: "article" | "name" | null; size: number; left: number; parts: Buffer[] } | null = null;
  for await (const chunk of gz as AsyncIterable<Buffer>) {
    buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
    let p = 0;
    for (;;) {
      if (cur) {
        const n = Math.min(cur.left, buf.length - p);
        if (cur.keep && n) cur.parts.push(Buffer.from(buf.subarray(p, p + n)));
        p += n; cur.left -= n;
        if (cur.left) break;
        const body: Buffer | null = cur.keep ? Buffer.concat(cur.parts).subarray(0, cur.size) : null;
        if (cur.keep === "name") longName = body!.toString("utf8").replace(/\0.*$/s, "");
        else if (body) { onArticle(body.toString("utf8")); count++; }
        cur = null;
      }
      if (buf.length - p < 512) break;
      const h = buf.subarray(p, p + 512); p += 512;
      if (h[0] === 0) continue;
      const str = (a: number, b: number) => h.toString("utf8", a, b).replace(/\0.*$/s, "");
      const size = parseInt(str(124, 136).trim() || "0", 8), type = String.fromCharCode(h[156]);
      const path = longName || (str(345, 500) ? `${str(345, 500)}/${str(0, 100)}` : str(0, 100));
      if (type !== "L") longName = "";
      const suivi = /\/(?:code|TNC)_en_vigueur\//.test(path) || Object.keys(ARRETES).some((id) => path.includes(id));
      const keep = type === "L" ? "name" : suivi && /\/article\/.*LEGIARTI\d+\.xml$/.test(path) ? "article" : null;
      cur = { keep, size, left: Math.ceil(size / 512) * 512, parts: [] };
    }
    buf = buf.subarray(p);
  }
  console.log(`${name} : ${count} articles lus, ${store.size} retenus`);
}

const listing = (await telechargerTout(BASE)).toString("utf8");
const names = [...new Set([...listing.matchAll(/href="([^"]+\.tar\.gz)"/g)].map((m) => m[1]))];
const stamp = (n: string) => n.match(/(\d{8}-\d{6})/)![1];
const full = names.filter((n) => /global/.test(n)).sort().at(-1);
const daily = names.filter((n) => /^LEGI_/.test(n)).sort();
if (!full) throw new Error("Archive LEGI complète introuvable");

mkdirSync(DIR, { recursive: true });
const state = existsSync(STATE) ? (JSON.parse(readFileSync(STATE, "utf8")) as { dernier: string; cites: string[]; anciens?: number }) : null;
// Trou dans les archives quotidiennes, ou nouveaux articles cités : on repart de l'archive complète.
const missing = state ? [...wanted].filter((k) => !new Set(state.cites).has(k)) : [];
const incremental = state && state.anciens === ANS && !missing.length && daily.length > 0 && stamp(daily[0]) <= state.dernier;
let from = stamp(full);
if (incremental) {
  for (const f of readdirSync(DIR)) if (/^\d+\.json$/.test(f))
    for (const [k, v] of Object.entries(JSON.parse(readFileSync(new URL(f, DIR), "utf8")) as Record<string, Texte>)) store.set(k, v);
  for (const f of existsSync(ANCIENS) ? readdirSync(ANCIENS) : [])
    for (const [k, v] of Object.entries(JSON.parse(readFileSync(new URL(f, ANCIENS), "utf8")) as Record<string, Ancien[]>)) anciens.set(k, new Map(v.map((a) => [a.id, a])));
  from = state.dernier;
} else await readArchive(full);

const todo = daily.filter((n) => stamp(n) > from);
for (const n of todo) await readArchive(n);

const shards: Record<string, Texte>[] = Array.from({ length: SHARDS }, () => ({}));
for (const k of [...store.keys()].sort()) if (wanted.has(k) && store.get(k)!.texte) shards[shardOf(k)][k] = store.get(k)!;
shards.forEach((s, i) => writeFileSync(new URL(`${i}.json`, DIR), JSON.stringify(s)));
mkdirSync(ANCIENS, { recursive: true });
const passes: Record<string, Ancien[]>[] = Array.from({ length: SHARDS }, () => ({}));
for (const k of [...anciens.keys()].sort()) {
  const v = [...anciens.get(k)!.values()].filter((a) => a.fin > seuil && a.texte).sort((a, b) => (a.debut < b.debut ? 1 : -1));
  if (wanted.has(k) && v.length) passes[shardOf(k)][k] = v;
}
passes.forEach((s, i) => writeFileSync(new URL(`${i}.json`, ANCIENS), JSON.stringify(s)));
const dernier = todo.length ? stamp(todo.at(-1)!) : from;
writeFileSync(STATE, JSON.stringify({ dernier, cites: [...wanted].sort(), anciens: ANS }));

const absent = Object.values(CODES).filter((c) => !incremental && !seenTitles.has(c.toLowerCase()));
if (absent.length) console.warn("Codes non trouvés dans LEGI :", absent.join(", "));
console.log(`${shards.reduce((n, s) => n + Object.keys(s).length, 0)} textes sur ${wanted.size} articles cités, à jour au ${dernier}`);
