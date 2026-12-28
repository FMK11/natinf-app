/**
 * Garde-fou juridique.
 *   node scripts/veille.ts            compare les sources officielles à la dernière version validée
 *   node scripts/veille.ts --valider  enregistre la version actuelle comme relue par un humain
 * N'échoue pas en cas d'écart : écrit public/data/veille.json (lu par l'app) et veille.md (ticket GitHub).
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { shardOf, SHARDS } from "../src/lib/articles.ts";
import { codesSuivis } from "../src/data/contenus.ts";
import { REGLES, sources } from "../src/data/regles.ts";
import { ARTICLES_OUTILS, PREPARES, SOURCES, SOURCES_GAV, SOURCES_MESURES, SOURCES_ROUTE } from "../src/data/outils.ts";
import type { Alerte, NatinfFile, Texte, VeilleFile } from "../src/lib/types.ts";

const url = (p: string) => new URL(`../${p}`, import.meta.url);
const read = <T>(p: string): T => JSON.parse(readFileSync(url(p), "utf8")) as T;
const REF = "src/data/references.json";
interface Ref { verifieLe: string; natinf: Record<string, string>; articles: Record<string, string> }

const today = new Date().toISOString().slice(0, 10);
/** Un changement déjà voté est signalé 60 jours avant. */
const bientot = new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10);
const natinf = read<NatinfFile>("public/data/natinf.json");
const rows = new Map(natinf.rows.map((r) => [r[0], r]));
const suivis = codesSuivis();
const etat = existsSync(url("public/data/textes/etat.json")) ? read<{ dernier: string }>("public/data/textes/etat.json") : null;
const texte = (key: string) => read<Record<string, Texte>>(`public/data/textes/${shardOf(key)}.json`)[key];
const signature = (n: number) => { const r = rows.get(n); return r ? r.slice(1).join(" | ") : ""; };
const empreinte = (key: string) => {
  const t = texte(key);
  return t ? createHash("sha256").update(t.texte.replace(/\s+/g, " ")).digest("hex").slice(0, 16) : "";
};

if (process.argv.includes("--valider")) {
  const absents = [...suivis.keys()].filter((n) => !rows.has(n));
  if (absents.length) throw new Error(`Codes absents de la liste officielle, à corriger d'abord : ${absents.join(", ")}`);
  const ref: Ref = {
    verifieLe: today,
    natinf: Object.fromEntries([...suivis.keys()].sort((a, b) => a - b).map((n) => [n, signature(n)])),
    articles: Object.fromEntries(ARTICLES_OUTILS.map((k) => [k, empreinte(k)])),
  };
  writeFileSync(url(REF), JSON.stringify(ref, null, 1) + "\n");
  console.log(`Référence validée le ${today} : ${suivis.size} codes, ${ARTICLES_OUTILS.length} articles`);
  const vides = ARTICLES_OUTILS.filter((k) => !ref.articles[k]);
  if (vides.length) console.warn("Sans texte officiel :", vides.join(", "));
}

const ref = read<Ref>(REF);
const alertes: Alerte[] = [];
const outilsDe = (key: string) =>
  Object.entries({ ...SOURCES, mesures: SOURCES_MESURES, route: SOURCES_ROUTE, gav: SOURCES_GAV }).filter(([, l]) => (l as readonly string[]).includes(key)).map(([o]) => `outil:${o}`)
    .concat(Object.keys(REGLES).filter((id) => sources(id).includes(key)).map((id) => `memento:${id}`));

for (const [n, usages] of suivis) {
  const now = signature(n), old = ref.natinf[n];
  const message = !now ? "Code absent de la liste officielle" : old === undefined ? "Code ajouté dans l'app, jamais relu" : now !== old ? "Libellé, classe ou articles modifiés" : "";
  if (message) alertes.push({ type: "natinf", ref: String(n), message, usages });
}
if (etat) for (const key of ARTICLES_OUTILS) {
  const now = empreinte(key), old = ref.articles[key], t = texte(key);
  const pret = PREPARES[key];
  if (pret && t && (now === old ? t.next === pret.des && today < pret.des : createHash("sha256").update(t.texte.replace(/\s+/g, "")).digest("hex").slice(0, 16) === pret.empreinte)) continue;
  const change = [t?.next, t?.fin].filter((x): x is string => Boolean(x)).sort()[0];
  const message = !now && old ? "Article abrogé ou introuvable" : now !== (old ?? "") ? "Texte modifié depuis la dernière relecture" : change && change <= bientot ? (change <= today ? "Version affichée expirée" : `Changement prévu le ${change}`) : "";
  if (message) alertes.push({ type: "article", ref: key, message, usages: outilsDe(key) });
}

const d = etat?.dernier;
// Panne d'une source : notée avec sa date de début. Le robot la relit chaque heure et réessaie jusqu'au retour du réseau.
const avant = existsSync(url("public/data/veille.json")) ? read<VeilleFile>("public/data/veille.json") : null;
const enPanne = (process.argv.find((a) => a.startsWith("--pannes="))?.slice(9) ?? "").split(",").filter(Boolean);
const pannes = enPanne.map((source) => ({ source, depuis: avant?.pannes?.find((p) => p.source === source)?.depuis ?? today }));
const longues = pannes.filter((p) => Date.parse(today) - Date.parse(p.depuis) >= 2 * 864e5);
const out: VeilleFile = {
  pannes,
  controleLe: pannes.length && avant ? avant.controleLe : today, natinfPublieLe: natinf.publieLe, verifieLe: ref.verifieLe, alertes,
  textesAu: d ? `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}` : null,
};
// Articles changés depuis 120 jours ou dont une nouvelle version est votée : l'app y cherche les alertes des listes, sans relire tous les textes.
const depuis = new Date(Date.now() - 120 * 864e5).toISOString().slice(0, 10), recents: Record<string, string> = {};
for (let i = 0; i < SHARDS; i++) for (const [k, t] of Object.entries(read<Record<string, Texte>>(`public/data/textes/${i}.json`))) {
  const d = t.next ?? (t.debut >= depuis ? t.debut : undefined);
  if (d) recents[k] = d;
}
writeFileSync(url("public/data/recents.json"), JSON.stringify(recents));
writeFileSync(url("public/data/veille.json"), JSON.stringify(out));
writeFileSync(url("veille.md"), longues.map((p) => `Source « ${p.source} » injoignable depuis le ${p.depuis}. Le robot réessaie chaque heure, l'app garde la dernière version valide.\n\n`).join("") + (alertes.length
  ? `La veille a trouvé ${alertes.length} écart(s) avec les sources officielles. Les contenus concernés sont marqués « à revérifier » dans l'app.\n\n` +
    alertes.map((a) => `- **${a.type === "natinf" ? "NATINF " : ""}${a.ref}** : ${a.message} (${a.usages.join(", ")})`).join("\n") +
    "\n\nAprès relecture sur Légifrance : corriger si besoin, lancer `pnpm veille:valider`, puis publier.\n"
  : ""));
if (pannes.length) console.log(`Panne notée : ${pannes.map((p) => `${p.source} depuis le ${p.depuis}`).join(", ")}`);
console.log(alertes.length ? alertes.map((a) => `${a.ref} : ${a.message}`).join("\n") : "Aucun écart");
