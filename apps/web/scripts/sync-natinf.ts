/** Récupère la dernière liste NATINF officielle (data.gouv.fr) et l'écrit en JSON statique. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { telechargerTout } from "./telecharger.ts";
import type { NatinfFile, Row, Change } from "../src/lib/types.ts";

const DATASET = "https://www.data.gouv.fr/api/1/datasets/liste-des-infractions-en-vigueur-de-la-nomenclature-natinf/";
const DIR = new URL("../public/data/", import.meta.url);
const OUT = new URL("natinf.json", DIR);
const CHANGES = new URL("changements.json", DIR);

interface Resource { id: string; title: string; format: string; type: string; url: string; last_modified: string }

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell === "") quoted = true;
    else if (c === ";") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Selon les trimestres, le fichier est publié en UTF-8, en Windows-1252 ou en CP850 (DOS). */
function decodeCsv(buf: Buffer): string {
  const utf8 = buf.toString("utf8");
  if (!utf8.includes("\ufffd")) return utf8.replace(/^\ufeff/, "");
  if (!/;D\x82lit;/.test(buf.toString("latin1"))) return new TextDecoder("windows-1252").decode(buf);
  const cp850 =
    "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜø£Ø×ƒáíóúñÑªº¿®¬½¼¡«»░▒▓│┤ÁÂÀ©╣║╗╝¢¥┐└┴┬├─┼ãÃ╚╔╩╦╠═╬¤ðÐÊËÈıÍÎÏ┘┌█▄¦Ì▀ÓßÔÒõÕµþÞÚÛÙýÝ¯´\u00ad±‗¾¶§÷¸°¨·¹³²■\u00a0";
  return buf.toString("latin1").replace(/[\x80-\xff]/g, (c) => cp850[c.charCodeAt(0) - 128]);
}

async function load(r: Resource): Promise<Row[]> {
  const buf = await telechargerTout(r.url);
  const text = decodeCsv(buf);
  const [head, ...lines] = parseCsv(text);
  const col = (re: RegExp) => {
    const i = head.findIndex((h) => re.test(h));
    if (i < 0) throw new Error(`Colonne ${re} introuvable. En-têtes : ${head.join(" | ")}`);
    return i;
  };
  const [cn, ct, cq, cd, cr] = [col(/num.ro/i), col(/^nature/i), col(/^qualification/i), col(/^d.finie/i), col(/^r.prim.e/i)];
  const rows = lines.filter((l) => Number(l[cn])).map((l): Row => {
    const t = l[ct].toLowerCase();
    const classe = Number(t.match(/classe (\d)/)?.[1] ?? 0);
    const nature = t.startsWith("contrav") ? "contravention" : t.startsWith("d") ? "delit" : t.startsWith("crime") ? "crime" : "autre";
    return [Number(l[cn]), nature, classe, l[cq].trim(), (l[cd] ?? "").trim(), (l[cr] ?? "").trim()];
  });
  if (rows.length < 15000) throw new Error(`Seulement ${rows.length} lignes : import refusé`);
  return rows;
}

function diff(before: Row[], after: Row[]): Change[] {
  const old = new Map(before.map((r) => [r[0], r]));
  const out: Change[] = [];
  for (const r of after) {
    const p = old.get(r[0]);
    if (!p) out.push({ n: r[0], type: "ajout", q: r[3] });
    else if (p.slice(1).join("|") !== r.slice(1).join("|")) {
      const champs = ["nature", "classe", "qualification", "définition", "répression"].filter((_, i) => p[i + 1] !== r[i + 1]);
      out.push({ n: r[0], type: "modification", q: r[3], champs });
    }
    old.delete(r[0]);
  }
  for (const p of old.values()) out.push({ n: p[0], type: "suppression", q: p[3] });
  return out;
}

const ds = JSON.parse((await telechargerTout(DATASET)).toString("utf8")) as { resources: Resource[] };
const csvs = ds.resources
  .filter((r) => r.format === "csv" && r.type === "main" && /natinf/i.test(r.title))
  .sort((a, b) => b.last_modified.localeCompare(a.last_modified));
const latest = csvs[0];
if (!latest) throw new Error("Aucun fichier NATINF sur data.gouv.fr");

mkdirSync(DIR, { recursive: true });
const prev = existsSync(OUT) ? (JSON.parse(readFileSync(OUT, "utf8")) as NatinfFile) : null;
const version = `${latest.id}@${latest.last_modified}`;
if (prev?.version === version) {
  console.log(`Déjà à jour : ${latest.title}`);
} else {
  const rows = await load(latest);
  const before = prev?.rows ?? (csvs[1] ? await load(csvs[1]) : rows);
  const changes = diff(before, rows);
  const file: NatinfFile = { version, titre: latest.title, publieLe: latest.last_modified.slice(0, 10), rows };
  writeFileSync(OUT, JSON.stringify(file));
  writeFileSync(CHANGES, JSON.stringify({ publieLe: file.publieLe, changes }));
  console.log(`${latest.title} : ${rows.length} infractions, ${changes.length} changements`);
}
