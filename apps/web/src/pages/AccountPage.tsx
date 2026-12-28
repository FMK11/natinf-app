import { Link, useSearchParams } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { LayoutDashboard, MessageSquareText, UserRound } from "lucide-react";
import { Cartouche, Etat } from "@/components/commun";
import { Champ, Formulaire, Segments, val } from "@/components/formulaire";
import { Carte, Espace, Indicateur, Indicateurs, Vide } from "@/components/tableau";
import { demander } from "@/components/dialogue";
import { Button } from "@/components/ui/button";
import { COMPTES_ACTIFS, RESPONSABLE, connecter, deconnecter, enregistrerProfil, envoyerSuggestion, inscrire, mesDonnees, mesSuggestions, supprimerCompte, type Profil, type Suggestion } from "@/lib/compte";
import { dateFr } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { getUserLists } from "@/lib/lists";
import { useSession } from "@/lib/session";

const METIERS = ["Gendarmerie ou police nationale", "Police municipale ou ASVP", "Garde champêtre ou environnement", "Magistrat ou greffier", "Avocat", "Douanes", "Contrôle des transports", "Autre"];
const TYPES = { erreur: "Erreur sur une fiche", amelioration: "Idée d'amélioration", evolution: "Évolution d'un texte", autre: "Autre" };
export const STATUTS = { pending: "En attente", approved: "Retenue", rejected: "Non retenue" };

async function telechargerDonnees(user: Parameters<typeof mesDonnees>[0]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(await mesDonnees(user), null, 2)], { type: "application/json" }));
  a.download = "mes-donnees-natinf.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function AccountPage() {
  const s = useSession();
  if (!COMPTES_ACTIFS) return <div className="space-y-3"><h1>Compte et suggestions</h1><p className="max-w-prose text-sm leading-relaxed">Les comptes ne sont pas encore activés sur cette version. Le reste de l'app fonctionne normalement.</p></div>;
  if (s.error || (s.loading && s.data === undefined)) return <Etat {...s} />;
  if (!s.data) return <Connexion onOk={s.reload} />;
  return <MonEspace {...s.data} reload={s.reload} />;
}

function MonEspace({ user, profil, admin, reload }: { user: User; profil: Profil | null; admin: boolean; reload: () => void }) {
  const [params] = useSearchParams();
  const liste = useAsync(async () => (profil ? mesSuggestions(user.id) : []), [user.id, Boolean(profil)]);
  const formulaireProfil = <FormulaireProfil user={user} profil={profil} reload={reload} />;
  const detail = <p className="flex items-center gap-2 break-all text-sm text-muted-foreground"><span className="size-2 shrink-0 rounded-full bg-ok" />Connecté avec {user.email}</p>;
  const actions = <>
    {admin && <Button size="sm" asChild><Link to="/admin">Administration</Link></Button>}
    <Button size="sm" variant="outline" onClick={async () => { await deconnecter(); reload(); }}>Se déconnecter</Button>
  </>;
  // Première connexion : le profil d'abord, sans menu
  if (!profil) return <div className="mx-auto max-w-2xl space-y-6"><header className="space-y-2"><h1>Compléter le profil</h1>{detail}</header>{formulaireProfil}{actions}</div>;
  const vues = [{ id: "ensemble", label: "Vue d'ensemble", icon: LayoutDashboard }, { id: "suggestions", label: "Suggestions", icon: MessageSquareText }, { id: "profil", label: "Profil et données", icon: UserRound }];
  // Lien « Signaler » d'une fiche : ouvrir directement le formulaire
  if (params.has("natinf") && !params.has("vue")) vues.unshift(vues.splice(1, 1)[0]);
  return (
    <Espace titre={profil.pseudo} detail={detail} actions={actions} vues={vues}>
      {(vue) => vue === "suggestions" ? <Suggestions liste={liste} /> : vue === "profil" ? (
        <div className="max-w-2xl space-y-6">
          {formulaireProfil}
          <section className="panneau space-y-4 p-5 sm:p-6">
            <h2>Mes données</h2>
            <p className="text-sm text-muted-foreground">La suppression efface votre compte, votre profil et vos suggestions. Elle est définitive.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => telechargerDonnees(user).catch((e: Error) => demander({ titre: "Téléchargement impossible", texte: e.message }))}>Télécharger mes données</Button>
              <Button variant="danger" onClick={async () => {
                if (!(await demander({ titre: "Supprimer votre compte ?", texte: "Le compte, le profil et les suggestions seront effacés définitivement.", action: "Supprimer", danger: true }))) return;
                try { await supprimerCompte(); reload(); } catch (e) { demander({ titre: "Suppression impossible", texte: (e as Error).message }); }
              }}>Supprimer mon compte</Button>
            </div>
          </section>
        </div>
      ) : <Ensemble liste={liste} />}
    </Espace>
  );
}

function FormulaireProfil({ user, profil, reload }: { user: User; profil: Profil | null; reload: () => void }) {
  return (
    <section className="panneau space-y-5 p-5 sm:p-6">
      <h2>Profil</h2>
      <Formulaire envoi="Enregistrer le profil" action={async (f) => {
        const p: Profil = { pseudo: val(f, "pseudo"), profession: val(f, "profession"), nom: val(f, "nom") || null, prenom: val(f, "prenom") || null };
        await enregistrerProfil(user.id, p); reload(); return "Profil enregistré";
      }}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Champ label="Pseudo"><input className="champ" name="pseudo" required minLength={2} maxLength={40} defaultValue={profil?.pseudo} /></Champ>
          <Champ label="Métier"><select className="champ" name="profession" defaultValue={profil?.profession}>{METIERS.map((m) => <option key={m}>{m}</option>)}</select></Champ>
          <Champ label="Nom (facultatif)"><input className="champ" name="nom" maxLength={80} autoComplete="family-name" defaultValue={profil?.nom ?? ""} /></Champ>
          <Champ label="Prénom (facultatif)"><input className="champ" name="prenom" maxLength={80} autoComplete="given-name" defaultValue={profil?.prenom ?? ""} /></Champ>
        </div>
        <p className="text-sm text-muted-foreground">Visible de vous et des administrateurs seulement</p>
      </Formulaire>
    </section>
  );
}

type Liste = ReturnType<typeof useAsync<Suggestion[]>>;

function Ensemble({ liste }: { liste: Liste }) {
  const { data: base } = useBase();
  const listes = useAsync(getUserLists, []).data ?? [];
  if (!liste.data) return <Etat {...liste} />;
  const favoris = listes.find((l) => l.id === "favoris")?.natinfs ?? [];
  const attente = liste.data.filter((x) => x.status === "pending").length, reponses = liste.data.filter((x) => x.reponse).length;
  return (
    <div className="space-y-4">
      <Indicateurs>
        <Indicateur titre="Suggestions envoyées" valeur={liste.data.length} to="?vue=suggestions" />
        <Indicateur titre="En attente" valeur={attente} to="?vue=suggestions" />
        <Indicateur titre="Réponses reçues" valeur={reponses} to="?vue=suggestions" />
        <Indicateur titre="Favoris" valeur={favoris.length} note="Sur cet appareil" to="/listes/favoris" />
      </Indicateurs>
      <div className="grid gap-4 xl:grid-cols-2">
        <Carte titre="Dernières suggestions" lien={<Link className="lien text-sm" to="?vue=suggestions">Nouvelle suggestion</Link>}>
          {liste.data.length ? <ul className="divide-y divide-border">{liste.data.slice(0, 4).map((x) => <Suivi key={x.id} x={x} court />)}</ul> : <Vide>Signalez une erreur ou proposez une idée, vous suivrez la réponse ici</Vide>}
        </Carte>
        <Carte titre="Mes favoris" lien={<Link className="lien text-sm" to="/listes">Toutes mes listes</Link>}>
          {favoris.length ? <ul className="space-y-1">{favoris.slice(0, 5).map((n) => { const f = base?.get(n); return f && <li key={n}><Link to={`/infraction/${n}`} className="-mx-2 flex items-center gap-3 rounded-lg p-2 hover:bg-muted"><Cartouche n={n} nature={f.nature} classe={f.classe} /><span className="libelle min-w-0 flex-1 truncate">{f.qualification}</span></Link></li>; })}</ul> : <Vide>Touchez l'étoile d'une fiche pour la retrouver ici</Vide>}
        </Carte>
      </div>
    </div>
  );
}

const TEINTES = { pending: "bg-alerte", approved: "bg-ok", rejected: "bg-(--champ)" };
const Suivi = ({ x, court }: { x: Suggestion; court?: boolean }) => (
  <li className="space-y-1 py-3 first:pt-0 last:pb-0">
    <p className="flex items-center justify-between gap-4 text-sm"><span className="flex items-center gap-2 font-medium"><span className={`size-2 rounded-full ${TEINTES[x.status]}`} />{STATUTS[x.status]}</span><span className="text-muted-foreground">{dateFr(x.created_at)}</span></p>
    <p className={court ? "truncate text-sm text-muted-foreground" : "whitespace-pre-line break-words"}>{x.natinf && `NATINF ${x.natinf} : `}{x.message}</p>
    {!court && x.reponse && <p className="rounded-xl bg-muted px-4 py-3 text-[0.9375rem]"><strong className="font-semibold">Réponse :</strong> {x.reponse}</p>}
  </li>
);

function Connexion({ onOk }: { onOk: () => void }) {
  const [params, setParams] = useSearchParams();
  const creer = params.has("creer");
  return (
    <div className="dark scene text-foreground rounded-[2rem] p-4 sm:p-14"><div className="verre relative mx-auto max-w-md space-y-7 rounded-[1.75rem] p-5 sm:p-8">
      <div className="space-y-2">
        <h1>{creer ? "Créer un compte" : "Se connecter"}</h1>
        <p className="text-muted-foreground">Un compte sert à signaler une erreur et à suivre la réponse. Tout le reste marche sans.</p>
      </div>
      <Segments label="Connexion ou inscription" value={creer ? "creer" : "entrer"} onChange={(v) => setParams(v === "creer" ? { creer: "1" } : {}, { replace: true })} options={[["entrer", "Se connecter"], ["creer", "Créer un compte"]]} />
      {creer && !RESPONSABLE ? <p role="status" className="text-sm">La création de compte n'est pas encore ouverte.</p> : <Formulaire large key={String(creer)} envoi={creer ? "Créer le compte" : "Se connecter"} action={async (f) => {
        if (creer && !(await inscrire(val(f, "email"), String(f.get("mdp"))))) return "Compte créé. Ouvrez le lien reçu par e-mail pour l'activer.";
        if (!creer) await connecter(val(f, "email"), String(f.get("mdp")));
        onOk(); return "";
      }}>
        <Champ label="Adresse e-mail"><input className="champ" type="email" name="email" required autoComplete="email" /></Champ>
        <Champ label={creer ? "Mot de passe (10 caractères minimum)" : "Mot de passe"}><input className="champ" type="password" name="mdp" required minLength={creer ? 10 : undefined} autoComplete={creer ? "new-password" : "current-password"} /></Champ>
        {creer && <p className="text-sm text-muted-foreground">E-mail et mot de passe servent à gérer votre compte et vos suggestions. <Link className="lien" to="/confidentialite">Durée, accès et droits</Link></p>}
      </Formulaire>}
      {!creer && <p className="text-sm text-muted-foreground">Mot de passe oublié ? <Link className="lien" to="/contact">Écrivez-nous</Link></p>}
    </div></div>
  );
}

function Suggestions({ liste }: { liste: Liste }) {
  const [params] = useSearchParams();
  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Carte titre="Envoyer une suggestion">
        <Formulaire key={liste.data?.length} envoi="Envoyer" action={async (f) => {
          await envoyerSuggestion({ type: val(f, "type"), message: val(f, "message"), natinf: Number(val(f, "natinf")) || null });
          liste.reload(); return "Suggestion envoyée";
        }}>
          <Champ label="Type"><select className="champ" name="type">{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Champ>
          <Champ label="Code NATINF (facultatif)"><input className="champ" name="natinf" inputMode="numeric" pattern="\d{1,6}" title="Un numéro NATINF" defaultValue={params.get("natinf") ?? ""} /></Champ>
          <Champ label="Message" aide="N'indiquez aucun nom ni élément de procédure en cours."><textarea className="champ h-auto py-3" name="message" rows={4} required minLength={5} maxLength={2000} /></Champ>
        </Formulaire>
      </Carte>
      <Carte titre="Suivi">
        {!liste.data ? <Etat {...liste} /> : liste.data.length ? <ul className="divide-y divide-border">{liste.data.map((x) => <Suivi key={x.id} x={x} />)}</ul> : <Vide>Aucune suggestion envoyée</Vide>}
      </Carte>
    </div>
  );
}
