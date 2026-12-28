import { useEffect, useRef, useState } from "react";
import { createStore, del, entries, get, set } from "idb-keyval";
import { modifie } from "./modifs";

/** Dossiers, astreintes et notes : gardés dans le navigateur de cet appareil, jamais envoyés. Un enregistrement par élément. */
const magasin = createStore("natinf-carnet", "carnet");

export interface Dossier { id: string; titre: string; date: string; heure: string; lieu: string; faits: string; observations: string; natinfs: number[]; gav: string; maj: number }
export interface Intervention { id: string; debut: string; fin: string; lieu: string; objet: string; texte: string; natinfs: number[] }
export interface Astreinte { id: string; date: string; service: string; interventions: Intervention[]; maj: number }
export interface Note { id: string; texte: string; maj: number }
interface Genres { dossier: Dossier; astreinte: Astreinte; note: Note }
export type Genre = keyof Genres;

export const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
export const jourLocal = (d = new Date()) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export const lire = <G extends Genre>(genre: G, id: string) => get<Genres[G]>(`${genre}:${id}`, magasin);
export async function lister<G extends Genre>(genre: G): Promise<Genres[G][]> {
  return (await entries<string, Genres[G]>(magasin)).filter(([k]) => k.startsWith(`${genre}:`)).map(([, v]) => v).sort((a, b) => b.maj - a.maj);
}
export async function enregistrer<G extends Genre>(genre: G, v: Genres[G]) {
  await set(`${genre}:${v.id}`, v, magasin);
  modifie();
}
export const effacer = async (genre: Genre, id: string) => { await del(`${genre}:${id}`, magasin); modifie(); };

export const nouveauDossier = (natinfs: number[] = []): Dossier => ({ id: nouvelId(), titre: "", date: jourLocal(), heure: "", lieu: "", faits: "", observations: "", natinfs, gav: "", maj: Date.now() });
export const nouvelleIntervention = (): Intervention => ({ id: nouvelId(), debut: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }), fin: "", lieu: "", objet: "", texte: "", natinfs: [] });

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
    const x = { ...a, ...(typeof p === "function" ? p(a) : p), maj: Date.now() } as V;
    attente.current = x; setEtat("");
    clearTimeout(minuteur.current); minuteur.current = window.setTimeout(ecrire, 500);
    return x;
  });
  const oublier = async () => { clearTimeout(minuteur.current); attente.current = null; await effacer(genre, id!); };
  return { v, changer, etat, oublier };
}
