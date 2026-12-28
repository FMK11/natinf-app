import { useEffect, useRef, useState } from "react";
import { createStore, del, entries, get, set } from "idb-keyval";
import { droitVide, REGIMES, type Action, type Droit, type GardeAVue, type Prolongation, type RegimeId } from "./gav";
import { statut, type Journee } from "./journee";
import { modifie } from "./modifs";

/** Dossiers, astreintes et notes : gardés dans le navigateur de cet appareil, jamais envoyés. Un enregistrement par élément. */
const magasin = createStore("natinf-carnet", "carnet");

/** Fiche d'intervention rangée dans un dossier. `gav` vient des dossiers d'avant la 4.2, remplacé par le module Garde à vue. */
export interface Fiche { id: string; titre: string; debut: string; fin: string; lieu: string; faits: string; observations: string; natinfs: number[]; gav: string }
/** Dossier d'intervention : une journée d'astreinte et ses fiches. */
export interface Dossier extends Journee { id: string; titre: string; service: string; fiches: Fiche[]; maj: number }
export interface Intervention { id: string; debut: string; fin: string; lieu: string; objet: string; texte: string; natinfs: number[] }
export interface Astreinte extends Journee { id: string; service: string; interventions: Intervention[]; maj: number }
export interface Note { id: string; texte: string; maj: number }
interface Genres { dossier: Dossier; astreinte: Astreinte; note: Note; gav: GardeAVue }
export type Genre = keyof Genres;

export const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const jourLocal = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

const t = (v: unknown, max = 8000) => (typeof v === "string" ? v.slice(0, max) : "");
const nombre = (v: unknown, defaut = 0) => (typeof v === "number" && Number.isFinite(v) ? v : defaut);
const codes = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is number => Number.isInteger(x) && x > 0) : []);
type Brut = Record<string, unknown>;
const tableau = (v: unknown): Brut[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const choix = <T extends string>(v: unknown, permis: readonly T[], defaut: T) => (permis.includes(v as T) ? (v as T) : defaut);
const journee = (x: Brut): Journee => ({ date: t(x.date, 10), debut: t(x.debut, 5), close: nombre(x.close), rouvert: nombre(x.rouvert) });

/**
 * Remet chaque élément à la forme actuelle, qu'il vienne d'une ancienne version de l'app ou d'une sauvegarde : seuls les champs
 * connus sont repris, au bon type. Un dossier d'avant la 4.2 décrivait une seule intervention : elle devient sa première fiche.
 */
export const NORMALISER: { [G in Genre]: (x: Brut) => Genres[G] } = {
  dossier: (x) => {
    const fiche = (f: Brut): Fiche => ({ id: t(f.id, 40) || nouvelId(), titre: t(f.titre, 80), debut: t(f.debut, 5), fin: t(f.fin, 5), lieu: t(f.lieu, 160), faits: t(f.faits), observations: t(f.observations), natinfs: codes(f.natinfs), gav: t(f.gav, 16) });
    const fiches = Array.isArray(x.fiches) ? tableau(x.fiches).map(fiche) : [fiche({ ...x, debut: x.heure, id: `${t(x.id, 36)}-1` })];
    return { id: t(x.id, 40), titre: t(x.titre, 80), service: t(x.service, 80), ...journee(x), fiches, maj: nombre(x.maj, Date.now()) };
  },
  astreinte: (x) => ({ id: t(x.id, 40), service: t(x.service, 80), ...journee(x), maj: nombre(x.maj, Date.now()),
    interventions: tableau(x.interventions).map((i): Intervention => ({ id: t(i.id, 40), debut: t(i.debut, 5), fin: t(i.fin, 5), lieu: t(i.lieu, 160), objet: t(i.objet, 80), texte: t(i.texte), natinfs: codes(i.natinfs) })) }),
  note: (x) => ({ id: t(x.id, 6), texte: t(x.texte, 4000), maj: nombre(x.maj, Date.now()) }),
  gav: (x) => ({
    id: t(x.id, 40), rang: nombre(x.rang, 1), procedure: t(x.procedure, 16), debut: t(x.debut, 16), notification: t(x.notification, 16), deja: Math.max(0, nombre(x.deja)),
    regime: choix(x.regime, Object.keys(REGIMES) as RegimeId[], "commun"), natinfs: codes(x.natinfs), motifs: Array.isArray(x.motifs) ? x.motifs.filter((m): m is number => Number.isInteger(m)) : [],
    droits: Object.fromEntries(Object.entries((x.droits ?? {}) as Brut).filter(([, d]) => d && typeof d === "object").map(([k, d]) => { const v = d as Brut; return [k, { ...droitVide(), notifie: v.notifie === true, demande: choix(v.demande, ["", "oui", "non"] as const, ""), heure: t(v.heure, 16), suite: t(v.suite, 200) } satisfies Droit]; })),
    langue: t(x.langue, 12), interprete: t(x.interprete, 80), emargement: choix(x.emargement, ["", "signe", "refus"] as const, ""),
    prolongations: tableau(x.prolongations).map((p): Prolongation => ({ id: t(p.id, 40), heures: Math.min(48, Math.max(1, nombre(p.heures, 24))), le: t(p.le, 16), autorite: t(p.autorite, 80) })),
    actions: tableau(x.actions).map((a): Action => ({ id: t(a.id, 40), quoi: t(a.quoi, 60), debut: t(a.debut, 16), fin: t(a.fin, 16), note: t(a.note, 300) })),
    observations: t(x.observations), lancee: nombre(x.lancee), fin: t(x.fin, 16), issue: t(x.issue, 60), maj: nombre(x.maj, Date.now()),
  }),
};
const normaliser = <G extends Genre>(genre: G, x: Genres[G]) => NORMALISER[genre](x as unknown as Brut) as Genres[G];

export const lire = async <G extends Genre>(genre: G, id: string) => { const x = await get<Genres[G]>(`${genre}:${id}`, magasin); return x && normaliser(genre, x); };
export async function lister<G extends Genre>(genre: G): Promise<Genres[G][]> {
  return (await entries<string, Genres[G]>(magasin)).filter(([k]) => k.startsWith(`${genre}:`)).map(([, v]) => normaliser(genre, v)).sort((a, b) => b.maj - a.maj);
}
export async function enregistrer<G extends Genre>(genre: G, v: Genres[G]) {
  await set(`${genre}:${v.id}`, v, magasin);
  modifie();
}
export const effacer = async (genre: Genre, id: string) => { await del(`${genre}:${id}`, magasin); modifie(); };

const maintenant = () => new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
/** Date et heure locales, au format des champs `datetime-local`. */
export const instant = (d = new Date()) => `${jourLocal(d)}T${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
export const nouvelleFiche = (natinfs: number[] = []): Fiche => ({ id: nouvelId(), titre: "", debut: maintenant(), fin: "", lieu: "", faits: "", observations: "", natinfs, gav: "" });
export const nouveauDossier = (date = jourLocal(), debut = "08:00", natinfs: number[] = []): Dossier => ({ id: nouvelId(), titre: "", service: "", date, debut, close: 0, rouvert: 0, fiches: [nouvelleFiche(natinfs)], maj: Date.now() });
export const nouvelleAstreinte = (date: string, debut: string): Astreinte => ({ id: nouvelId(), date, debut, service: "", close: 0, rouvert: 0, interventions: [nouvelleIntervention()], maj: Date.now() });
export async function nouvelleGav(natinfs: number[] = []): Promise<GardeAVue> {
  // Deux personnes dans une même affaire se distinguent par leur rang, jamais par leur nom
  const rang = Math.max(0, ...(await lister("gav")).filter((g) => !g.fin || Date.now() - g.maj < 7 * 86_400_000).map((g) => g.rang)) + 1;
  return { id: nouvelId(), rang, procedure: "", debut: instant(), notification: "", deja: 0, regime: "commun", natinfs, motifs: [], droits: {}, langue: "", interprete: "", emargement: "", prolongations: [], actions: [], observations: "", lancee: 0, fin: "", issue: "", maj: Date.now() };
}
export const nouvelleIntervention = (): Intervention => ({ id: nouvelId(), debut: maintenant(), fin: "", lieu: "", objet: "", texte: "", natinfs: [] });

/** Édition enregistrée d'elle-même : une demi-seconde après la frappe, et tout de suite si l'on quitte l'écran. */
export function useFiche<G extends Genre>(genre: G, id: string | undefined) {
  type V = Genres[G];
  const [v, setV] = useState<V | null | undefined>();
  const [etat, setEtat] = useState<"" | "ok" | "ko">("");
  const attente = useRef<V | null>(null), minuteur = useRef(0);
  const ecrire = async () => {
    clearTimeout(minuteur.current);
    const x = attente.current;
    if (!x) return;
    attente.current = null;
    try { await enregistrer(genre, x); setEtat("ok"); } catch { attente.current = x; setEtat("ko"); }
  };
  useEffect(() => {
    let on = true;
    if (id) void lire(genre, id).then((x) => on && setV(x ?? null), () => on && setV(null));
    const sortir = () => void ecrire();
    addEventListener("pagehide", sortir); document.addEventListener("visibilitychange", sortir);
    return () => { on = false; removeEventListener("pagehide", sortir); document.removeEventListener("visibilitychange", sortir); sortir(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genre, id]);
  const changer = (p: Partial<V> | ((v: V) => Partial<V>)) => setV((a) => {
    if (!a) return a;
    const plus = typeof p === "function" ? p(a) : p;
    // Une journée verrouillée n'accepte plus que la réouverture accordée par l'administrateur
    if ("close" in a && statut(a) === "verrouillee" && !("rouvert" in plus)) return a;
    const x = { ...a, ...plus, maj: Date.now() } as V;
    attente.current = x; setEtat("");
    clearTimeout(minuteur.current); minuteur.current = window.setTimeout(ecrire, 500);
    return x;
  });
  const oublier = async () => { clearTimeout(minuteur.current); attente.current = null; await effacer(genre, id!); };
  return { v, changer, etat, oublier };
}
