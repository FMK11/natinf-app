import assert from "node:assert/strict";
import { test } from "node:test";
import { agenda, droitsPour, duree, echeance, etapeSuivante, etatGav, formaterProcedure, maximum, procedureValide, rappelDu, REGIMES, totaux, type GardeAVue } from "../src/lib/gav.ts";
import { debutDe, finDe, jourDe, statut } from "../src/lib/journee.ts";
import { lirePage } from "../scripts/sync-droits.ts";

const H = 3_600_000;
const g = (p: Partial<GardeAVue> = {}): GardeAVue => ({ id: "a", rang: 1, procedure: "", debut: "2026-12-28T10:00", notification: "", deja: 0, regime: "commun", natinfs: [], motifs: [], droits: {}, langue: "", interprete: "", emargement: "", prolongations: [], actions: [], observations: "", lancee: 1, fin: "", issue: "", maj: 0, ...p });
const p = (heures: number) => ({ id: String(Math.random()), heures, le: "", autorite: "" });
const t0 = new Date("2026-12-28T10:00").getTime();

test("durée maximale de chaque régime", () => {
  assert.deepEqual((["commun", "organisee", "stups", "incorpore", "organisee2", "terrorisme", "mineur", "mineur16", "retenue"] as const).map(maximum), [48, 96, 96, 120, 72, 144, 48, 96, 24]);
});
test("une prolongation s'ajoute au temps restant", () => {
  const a = t0 + 20 * H;
  assert.equal(etatGav(g(), a).reste, 4 * H);
  assert.equal(etatGav(g({ prolongations: [p(24)] }), a).reste, 28 * H);
  assert.equal(etatGav(g({ prolongations: [p(12)] }), a).reste, 16 * H);
});
test("temps déjà passé pour les mêmes faits", () => assert.equal(echeance(g({ deja: 90 })), t0 + 22.5 * H));
test("étapes : 48 heures d'un coup remplacent deux prolongations", () => {
  assert.equal(etapeSuivante(g({ prolongations: [p(24)] })), undefined);
  const o = { regime: "organisee" as const };
  assert.deepEqual(etapeSuivante(g({ ...o, prolongations: [p(24)] }))?.heures, [24, 48]);
  assert.equal(etapeSuivante(g({ ...o, prolongations: [p(24), p(48)] })), undefined);
  assert.deepEqual(etapeSuivante(g({ ...o, prolongations: [p(24), p(24)] }))?.heures, [24]);
  assert.ok(etapeSuivante(g({ regime: "terrorisme", prolongations: [p(24), p(48), p(24)] })));
});
test("vert, puis rouge à trois heures de la fin", () => {
  assert.equal(etatGav(g(), t0 + 20 * H).niveau, "ok");
  assert.equal(etatGav(g(), t0 + 21 * H).niveau, "bientot");
  assert.equal(etatGav(g(), t0 + 24 * H).niveau, "depasse");
});
test("rappels : une fois par seuil, relancés après une prolongation", () => {
  assert.equal(rappelDu(g(), undefined, t0 + 20 * H), null);
  const r = rappelDu(g(), undefined, t0 + 21.5 * H)!;
  assert.equal(r.seuil, 180);
  assert.equal(rappelDu(g(), r.cle, t0 + 22 * H), null);
  assert.equal(rappelDu(g(), r.cle, t0 + 23.2 * H)!.seuil, 60);
  assert.equal(rappelDu(g(), undefined, t0 + 25 * H)!.seuil, 0);
  assert.equal(rappelDu(g({ prolongations: [p(24)] }), r.cle, t0 + 46 * H)!.seuil, 180);
  assert.equal(rappelDu(g({ fin: "2026-12-29T09:00" }), undefined, t0 + 23 * H), null);
  assert.equal(rappelDu(g({ lancee: 0 }), undefined, t0 + 23 * H), null);
});
test("numéro de procédure", () => {
  assert.equal(formaterProcedure("12345 678902026"), "12345-67890-2026");
  assert.equal(formaterProcedure("123456"), "12345-6");
  assert.ok(procedureValide("12345-67890-2026")); assert.ok(!procedureValide("12345-67890-26"));
});
test("droits selon le régime", () => {
  assert.ok(!droitsPour("commun").some((d) => d.id === "representants"));
  assert.ok(droitsPour("mineur").some((d) => d.id === "representants"));
  assert.ok(!droitsPour("retenue").some((d) => d.id === "communiquer"));
});
test("durées des auditions et agenda sans détail de l'affaire", () => {
  assert.deepEqual(totaux(g({ actions: [{ id: "1", quoi: "Audition", debut: "2026-12-28T11:00", fin: "2026-12-28T12:30", note: "" }] })), ["Auditions : 1 h 30"]);
  const x = agenda(g({ procedure: "12345-67890-2026", observations: "secret" }));
  assert.ok(!/12345|secret/.test(x)); assert.equal(x.match(/BEGIN:VALARM/g)!.length, 3);
});
test("journée d'astreinte : 24 heures, clôture, 72 heures, réouverture", () => {
  const j = { date: "2026-12-28", debut: "08:00", close: 0, rouvert: 0 };
  assert.equal(finDe(j) - debutDe(j), 24 * H);
  assert.equal(statut(j, 1e15), "ouverte");
  assert.equal(statut({ ...j, close: 1000 }, 1000 + 72 * H), "close");
  assert.equal(statut({ ...j, close: 1000 }, 1001 + 72 * H), "verrouillee");
  assert.equal(statut({ ...j, close: 1000, rouvert: 1000 + 200 * H }, 1000 + 100 * H), "close");
  assert.equal(jourDe(j, "02:30"), "2026-12-29"); assert.equal(jourDe(j, "08:00"), "2026-12-28");
  assert.equal(jourDe({ date: "2026-12-31", debut: "08:00" }, "01:00"), "2027-01-01");
});
test("lecture de la page des formulaires", () => {
  const a = (n: string, t: string) => `<a href="/sites/default/files/2026-12/${n}.pdf"><span>${t}</span></a>`;
  const { trouves } = lirePage(a("x", "Télécharger le formulaire GAV - Majeur - Trafic de stup&eacute;fiants en peul FF PDF - 1 Ko") + a("y", "Télécharger le formulaire GAV - Mineur de plus de 16 ans - 706-73 CPP en fran&ccedil;ais PDF - 1 Ko") + '<a href="https://ailleurs.test/z.pdf">Télécharger le formulaire GAV - Majeur - Droit commun en turc PDF</a>');
  assert.deepEqual(trouves.map((x) => [x.langue, x.type, x.du]), [["peul FF", "stups", "2026-12"], ["français", "mineur16", "2026-12"]]);
});

test("toute garde à vue part de 24 heures, la retenue de 12, sans prolongation d'office", () => {
  for (const [k, r] of Object.entries(REGIMES)) assert.equal(duree({ regime: k as keyof typeof REGIMES, prolongations: [] }), k === "retenue" ? 12 : 24, r.nom);
});
