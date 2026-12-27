import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Etat } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { COMPTES_ACTIFS, RESPONSABLE, connecter, deconnecter, enregistrerProfil, envoyerSuggestion, inscrire, mesDonnees, mesSuggestions, session, supprimerCompte, type Profil } from "@/lib/compte";
import { dateFr } from "@/lib/data";
import { useAsync } from "@/lib/hooks";

const METIERS = ["Gendarmerie ou police nationale", "Police municipale ou ASVP", "Garde champêtre ou environnement", "Magistrat ou greffier", "Avocat", "Douanes", "Contrôle des transports", "Autre"];
const TYPES = { erreur: "Erreur sur une fiche", amelioration: "Idée d'amélioration", evolution: "Évolution d'un texte", autre: "Autre" };
export const STATUTS = { pending: "En attente", approved: "Retenue", rejected: "Non retenue" };

const Champ = ({ label, children }: { label: string; children: ReactNode }) => <label className="block space-y-1 text-sm font-medium"><span>{label}</span>{children}</label>;

/** Formulaire avec état d'envoi, message de réussite et message d'erreur. */
function Formulaire({ action, envoi, children }: { action: (f: FormData) => Promise<string>; envoi: string; children: ReactNode }) {
  const [etat, setEtat] = useState<{ occupe?: boolean; ok?: string; ko?: string }>({});
  const soumettre = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setEtat({ occupe: true });
    try { setEtat({ ok: await action(new FormData(form)) }); } catch (x) { setEtat({ ko: (x as Error).message }); }
  };
  return (
    <form onSubmit={soumettre} className="space-y-4">
      {children}
      <Button type="submit" disabled={etat.occupe}>{etat.occupe ? "Envoi en cours" : envoi}</Button>
      {etat.ok && <p role="status" className="text-sm">{etat.ok}</p>}
      {etat.ko && <p role="alert" className="text-sm text-crime">{etat.ko}</p>}
    </form>
  );
}
const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function telechargerDonnees(user: Parameters<typeof mesDonnees>[0]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(await mesDonnees(user), null, 2)], { type: "application/json" }));
  a.download = "mes-donnees-natinf.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function AccountPage() {
  const s = useAsync(session, []);
  if (!COMPTES_ACTIFS) return <div className="space-y-3"><h1>Compte et suggestions</h1><p className="max-w-prose text-sm leading-relaxed">Les comptes ne sont pas encore activés sur cette version. Le reste de l'app fonctionne normalement.</p></div>;
  if (s.error || (s.loading && s.data === undefined)) return <Etat {...s} />;
  if (!s.data) return <Connexion onOk={s.reload} />;
  const { user, profil, admin } = s.data;
  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1>{profil?.pseudo ?? "Compléter le profil"}</h1>
        <p className="text-sm text-muted-foreground">{user.email}{admin && <> · <Link to="/admin" className="lien">Administration</Link></>}</p>
      </header>
      {profil && <Suggestions userId={user.id} />}
      <section className="panneau space-y-4 p-4">
        <h2>Profil</h2>
        <Formulaire envoi="Enregistrer le profil" action={async (f) => {
          const p: Profil = { pseudo: val(f, "pseudo"), profession: val(f, "profession"), nom: val(f, "nom") || null, prenom: val(f, "prenom") || null };
          await enregistrerProfil(user.id, p); s.reload(); return "Profil enregistré";
        }}>
          <Champ label="Pseudo"><input className="champ" name="pseudo" required minLength={2} maxLength={40} defaultValue={profil?.pseudo} /></Champ>
          <Champ label="Métier"><select className="champ" name="profession" defaultValue={profil?.profession}>{METIERS.map((m) => <option key={m}>{m}</option>)}</select></Champ>
          <div className="grid gap-4 sm:grid-cols-2">
            <Champ label="Nom (facultatif)"><input className="champ" name="nom" maxLength={80} autoComplete="family-name" defaultValue={profil?.nom ?? ""} /></Champ>
            <Champ label="Prénom (facultatif)"><input className="champ" name="prenom" maxLength={80} autoComplete="given-name" defaultValue={profil?.prenom ?? ""} /></Champ>
          </div>
          <p className="text-sm text-muted-foreground">Visible de vous et des administrateurs seulement</p>
        </Formulaire>
      </section>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={async () => { await deconnecter(); s.reload(); }}>Se déconnecter</Button>
        <Button variant="outline" onClick={() => telechargerDonnees(user).catch((e: Error) => alert(e.message))}>Télécharger mes données</Button>
        <Button variant="ghost" onClick={async () => {
          if (!confirm("Supprimer définitivement votre compte, votre profil et vos suggestions ?")) return;
          try { await supprimerCompte(); s.reload(); } catch (e) { alert((e as Error).message); }
        }}>Supprimer mon compte</Button>
      </div>
    </div>
  );
}

function Connexion({ onOk }: { onOk: () => void }) {
  const [creer, setCreer] = useState(false);
  return (
    <div className="mx-auto max-w-sm space-y-6">
      <h1>{creer ? "Créer un compte" : "Se connecter"}</h1>
      {creer && !RESPONSABLE ? <p role="status" className="text-sm">La création de compte n'est pas encore ouverte.</p> : <Formulaire key={String(creer)} envoi={creer ? "Créer le compte" : "Se connecter"} action={async (f) => {
        if (creer && !(await inscrire(val(f, "email"), String(f.get("mdp"))))) return "Compte créé. Ouvrez le lien reçu par e-mail pour l'activer.";
        if (!creer) await connecter(val(f, "email"), String(f.get("mdp")));
        onOk(); return "";
      }}>
        <Champ label="Adresse e-mail"><input className="champ" type="email" name="email" required autoComplete="email" /></Champ>
        <Champ label={creer ? "Mot de passe (10 caractères minimum)" : "Mot de passe"}><input className="champ" type="password" name="mdp" required minLength={creer ? 10 : undefined} autoComplete={creer ? "new-password" : "current-password"} /></Champ>
        {creer && <p className="text-sm text-muted-foreground">E-mail et mot de passe servent à gérer votre compte et vos suggestions. <Link className="lien" to="/confidentialite">Durée, accès et droits</Link></p>}
      </Formulaire>}
      <button className="lien text-sm" onClick={() => setCreer(!creer)}>{creer ? "J'ai déjà un compte" : "Créer un compte"}</button>
      <p className="text-sm text-muted-foreground">Le compte sert seulement à envoyer et suivre des suggestions.</p>
    </div>
  );
}

function Suggestions({ userId }: { userId: string }) {
  const [params] = useSearchParams();
  const liste = useAsync(() => mesSuggestions(userId), [userId]);
  return (
    <section className="space-y-4">
      <div className="panneau space-y-4 p-4">
        <h2>Envoyer une suggestion</h2>
        <Formulaire key={liste.data?.length} envoi="Envoyer" action={async (f) => {
          await envoyerSuggestion({ type: val(f, "type"), message: val(f, "message"), natinf: Number(val(f, "natinf")) || null });
          liste.reload(); return "Suggestion envoyée";
        }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Champ label="Type"><select className="champ" name="type">{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Champ>
            <Champ label="Code NATINF (facultatif)"><input className="champ" name="natinf" inputMode="numeric" pattern="\d{1,6}" title="Un numéro NATINF" defaultValue={params.get("natinf") ?? ""} /></Champ>
          </div>
          <Champ label="Message"><textarea className="champ h-auto py-2" name="message" rows={4} required minLength={5} maxLength={2000} /></Champ>
          <p className="text-sm text-muted-foreground">N'indiquez aucun nom ni élément de procédure en cours.</p>
        </Formulaire>
      </div>
      {liste.error && <Etat {...liste} />}
      {liste.data && liste.data.length > 0 && (
        <ul className="panneau divide-y divide-border text-sm">
          {liste.data.map((x) => (
            <li key={x.id} className="space-y-1 px-4 py-3">
              <p className="text-muted-foreground">{STATUTS[x.status]} · {dateFr(x.created_at)}{x.natinf && ` · NATINF ${x.natinf}`}</p>
              <p className="whitespace-pre-line">{x.message}</p>
              {x.reponse && <p><strong className="font-semibold">Réponse :</strong> {x.reponse}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
