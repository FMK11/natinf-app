import type { LigneNouveaute } from "./nouveautes";
import type { Memento } from "@/data/contenus";
import type { SupabaseClient, User } from "@supabase/supabase-js";

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
/** Sans ces deux variables, l'app fonctionne entièrement mais sans comptes. */
export const COMPTES_ACTIFS = Boolean(URL_ && KEY);

/** Exigé par le RGPD : sans responsable ni contact affichés, l'inscription reste fermée. */
const NOM = (import.meta.env.VITE_RESPONSABLE_NOM as string | undefined)?.trim(), CONTACT = (import.meta.env.VITE_RESPONSABLE_CONTACT as string | undefined)?.trim();
export const RESPONSABLE = NOM && CONTACT ? { nom: NOM, contact: CONTACT } : null;

let client: Promise<SupabaseClient> | null = null;
const sb = () => (client ??= import("@supabase/supabase-js").then((m) => m.createClient(URL_!, KEY!)));

export interface Profil { pseudo: string; profession: string; nom: string | null; prenom: string | null }
export type Statut = "pending" | "approved" | "rejected";
export interface Suggestion {
  id: number; natinf: number | null; type: string; message: string; status: Statut; reponse: string | null; created_at: string;
  profils?: { pseudo: string; profession: string } | null;
}
export interface Tableau { comptes: number; suggestions: number; en_attente: number; consultations: number; top: { natinf: number; total: number }[]; comptes_recents?: number; consultations_avant?: number; jours?: { jour: string; total: number }[] }

const MESSAGES: [RegExp, string][] = [
  [/invalid login/i, "Adresse ou mot de passe incorrect"],
  [/already registered/i, "Un compte existe déjà avec cette adresse"],
  [/not confirmed/i, "Adresse non confirmée : ouvrez le lien reçu par e-mail"],
  [/password should be/i, "Mot de passe trop court"],
  [/row-level security/i, "Modification refusée : compte administrateur requis"],
  [/profils_pseudo_key|duplicate key/i, "Ce pseudo est déjà pris"],
  [/Trop de demandes/i, "Vous avez déjà plusieurs demandes en attente"],
  [/deblocages/i, "Déblocage pas encore activé : l'administrateur doit coller deblocages.sql dans Supabase"],
  [/trop de messages/i, "Trop de messages reçus, réessayez dans une heure"],
  [/messages_email_check/i, "Adresse e-mail incorrecte"],
  [/messages_message_check/i, "Message trop court ou trop long"],
  [/rate limit/i, "Trop de tentatives, réessayez dans quelques minutes"],
  [/fetch/i, "Connexion impossible, vérifiez le réseau"],
];
function check<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(MESSAGES.find(([re]) => re.test(r.error!.message))?.[1] ?? r.error.message);
  return r.data;
}

export async function session(): Promise<{ user: User; profil: Profil | null; admin: boolean } | null> {
  // Visiteur sans session enregistrée : inutile de charger la bibliothèque des comptes
  if (!COMPTES_ACTIFS || !localStorage.getItem(`sb-${new URL(URL_!).hostname.split(".")[0]}-auth-token`)) return null;
  const c = await sb();
  const user = (await c.auth.getSession()).data.session?.user;
  if (!user) return null;
  const [profil, admin] = await Promise.all([
    c.from("profils").select("pseudo,profession,nom,prenom").eq("user_id", user.id).maybeSingle().then(check),
    c.from("admins").select("user_id").eq("user_id", user.id).maybeSingle().then(check),
  ]);
  // Dernier passage, au jour près : sert à effacer les comptes inactifs depuis 2 ans
  if (profil) void c.from("profils").update({ vu_le: new Date().toISOString().slice(0, 10) }).eq("user_id", user.id).then(() => undefined);
  return { user, profil: profil as Profil | null, admin: Boolean(admin) };
}
/** Renvoie false si l'adresse doit d'abord être confirmée. */
export async function inscrire(email: string, password: string) {
  return Boolean(check(await (await sb()).auth.signUp({ email, password })).session);
}
export async function connecter(email: string, password: string) {
  const { error } = await (await sb()).auth.signInWithPassword({ email, password });
  check({ data: null, error });
}
export async function deconnecter() { await (await sb()).auth.signOut(); }
export async function enregistrerProfil(userId: string, p: Profil) {
  check(await (await sb()).from("profils").upsert({ user_id: userId, ...p }));
}
export async function supprimerCompte() {
  const c = await sb();
  check(await c.rpc("supprimer_mon_compte"));
  await c.auth.signOut({ scope: "local" });
}
/** Droit d'accès et portabilité : tout ce que l'app enregistre sur l'utilisateur. */
export async function mesDonnees(user: User) {
  const profil = check(await (await sb()).from("profils").select("*").eq("user_id", user.id).maybeSingle());
  const c = await sb(), deblocages = (await c.from("deblocages").select("jour,motif,status,jusqua,created_at").eq("user_id", user.id)).data ?? [];
  return { deblocages, compte: { id: user.id, email: user.email, cree_le: user.created_at, derniere_connexion: user.last_sign_in_at }, profil, suggestions: await mesSuggestions(user.id) };
}
export async function envoyerSuggestion(s: { natinf: number | null; type: string; message: string }) {
  check(await (await sb()).from("suggestions").insert(s));
}
export async function mesSuggestions(userId: string) {
  return check(await (await sb()).from("suggestions").select("*").eq("user_id", userId).order("created_at", { ascending: false })) as Suggestion[];
}
export async function toutesSuggestions() {
  return check(await (await sb()).from("suggestions").select("*,profils(pseudo,profession)").order("created_at", { ascending: false }).limit(200)) as Suggestion[];
}
export async function moderer(id: number, status: Statut, reponse: string | null) {
  const rows = check(await (await sb()).from("suggestions").update({ status, reponse }).eq("id", id).select("id"));
  if (!rows?.length) throw new Error("Modification refusée : compte administrateur requis");
}
/** Demande de déblocage d'une journée close : seuls le jour, le motif et la décision passent par le serveur, jamais les notes. */
export interface Deblocage { id: number; cle: string; genre: "dossier" | "astreinte"; jour: string; motif: string; status: Statut; jusqua: string | null; created_at: string; profils?: { pseudo: string; profession: string } | null }
export async function demanderDeblocage(cle: string, genre: string, jour: string, motif: string) {
  check(await (await sb()).rpc("demander_deblocage", { p_cle: cle, p_genre: genre, p_jour: jour, p_motif: motif }));
}
export async function monDeblocage(cle: string) {
  return (check(await (await sb()).from("deblocages").select("*").eq("cle", cle).order("created_at", { ascending: false }).limit(1)) as Deblocage[])[0] ?? null;
}
/** Tant que deblocages.sql n'est pas collé, la rubrique de l'administrateur reste vide. */
export async function deblocagesRecus(): Promise<Deblocage[] | null> {
  const r = await (await sb()).from("deblocages").select("*,profils(pseudo,profession)").order("created_at", { ascending: false }).limit(200);
  if (r.error && /deblocages/.test(r.error.message)) return null;
  return check(r) as Deblocage[];
}
export async function trancherDeblocage(id: number, status: Statut) {
  const rows = check(await (await sb()).from("deblocages").update({ status }).eq("id", id).select("id"));
  if (!rows?.length) throw new Error("Modification refusée : compte administrateur requis");
}
/** Avant le passage de mementos.sql dans Supabase, seule la période de 30 jours existe. */
export async function tableau(jours: number): Promise<Tableau & { fixe?: boolean }> {
  const c = await sb(), r = await c.rpc("tableau_periode", { p_jours: jours });
  if (r.error?.code === "PGRST202") return { ...(check(await c.rpc("tableau_admin")) as Tableau), fixe: true };
  return check(r) as Tableau;
}

interface LigneMemento { id: string; titre: string; sous_titre: string; natinfs: number[] }
/** Deux tables de même forme : mementos.sql et listes.sql. */
export type Selection = "mementos" | "listes";
/** Lecture publique, sans charger la bibliothèque des comptes. `null` : pas de base, ou table pas encore créée. */
export async function lireSelections(table: Selection): Promise<Memento[] | null> {
  if (!COMPTES_ACTIFS) return null;
  const r = await fetch(`${URL_}/rest/v1/${table}?select=id,titre,sous_titre,natinfs&order=ordre,titre`, { headers: { apikey: KEY! } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("Sélections indisponibles");
  return ((await r.json()) as LigneMemento[]).map((m) => ({ id: m.id, title: m.titre, subtitle: m.sous_titre, natinfs: m.natinfs }));
}
const REFUS = "Modification refusée : compte administrateur requis";
export async function enregistrerSelection(table: Selection, m: Memento, ordre: number, nouveau: boolean) {
  const t = (await sb()).from(table), champs = { titre: m.title, sous_titre: m.subtitle, natinfs: m.natinfs, ordre };
  const rows = check(await (nouveau ? t.insert({ id: m.id, ...champs }).select("id") : t.update(champs).eq("id", m.id).select("id")));
  if (!rows?.length) throw new Error(REFUS);
}
export async function ordonnerSelections(table: Selection, ids: string[]) {
  const c = await sb();
  for (const r of await Promise.all(ids.map((id, ordre) => c.from(table).update({ ordre }).eq("id", id).select("id")))) if (!check(r)?.length) throw new Error(REFUS);
}
export async function supprimerSelection(table: Selection, id: string) {
  if (!check(await (await sb()).from(table).delete().eq("id", id).select("id"))?.length) throw new Error(REFUS);
}
const CHAMPS_NOUVEAUTE = "id,rubrique,titre,detail,lien,natinfs,le,fin,masque";
/** Encart de l'accueil : annonces de l'administrateur et nouveautés masquées. `null` : table pas encore créée (nouveautes.sql). */
export async function lireNouveautes(): Promise<LigneNouveaute[] | null> {
  if (!COMPTES_ACTIFS) return null;
  const r = await fetch(`${URL_}/rest/v1/nouveautes?select=${CHAMPS_NOUVEAUTE}`, { headers: { apikey: KEY! } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("Nouveautés indisponibles");
  return (await r.json()) as LigneNouveaute[];
}
export async function enregistrerNouveaute({ id, rubrique, titre, detail, lien, natinfs, le, fin, masque }: LigneNouveaute) {
  if (!check(await (await sb()).from("nouveautes").upsert({ id, rubrique, titre, detail, lien, natinfs, le, fin: fin ?? null, masque }).select("id"))?.length) throw new Error(REFUS);
}
export async function supprimerNouveaute(id: string) {
  if (!check(await (await sb()).from("nouveautes").delete().eq("id", id).select("id"))?.length) throw new Error(REFUS);
}
export interface Message { id: number; email: string; message: string; created_at: string; reponse?: string | null; repondu_le?: string | null }
export async function envoyerMessage(email: string, message: string) {
  const { error } = await (await sb()).rpc("envoyer_message", { p_email: email, p_message: message });
  check({ data: null, error });
}
export async function messagesRecus() {
  return check(await (await sb()).from("messages").select("*").order("created_at", { ascending: false }).limit(200)) as Message[];
}
/** Nombre de messages sans réponse. Ne bloque jamais l'affichage de la session. */
export async function messagesATraiter() {
  return (await (await sb()).from("messages").select("id", { count: "exact", head: true }).is("repondu_le", null)).count ?? 0;
}
/** L'e-mail part de la fonction Supabase « repondre », qui revérifie le compte administrateur. */
export async function repondreMessage(id: number, reponse: string) {
  const { error } = await (await sb()).functions.invoke("repondre", { body: { id, reponse } });
  if (!error) return;
  const corps = await (error.context as Response | undefined)?.json?.().catch(() => null);
  throw new Error(corps?.erreur ?? "Envoi impossible : réseau coupé, ou fonction « repondre » pas encore installée dans Supabase");
}
export async function effacerMessage(id: number) {
  const rows = check(await (await sb()).from("messages").delete().eq("id", id).select("id"));
  if (!rows?.length) throw new Error("Suppression refusée : compte administrateur requis");
}
/** Compteur anonyme : ni compte, ni appareil, ni texte de recherche. */
export function compterConsultation(natinf: number) {
  if (COMPTES_ACTIFS && navigator.onLine) void sb().then((c) => c.rpc("compter_consultation", { n: natinf })).catch(() => undefined);
}
