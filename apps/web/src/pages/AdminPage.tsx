import { useState } from "react";
import { Link } from "react-router-dom";
import { LayoutDashboard, Mail, MessageSquareText } from "lucide-react";
import { Cartouche, Etat } from "@/components/commun";
import { Champ, Formulaire, val } from "@/components/formulaire";
import { Carte, Courbe, Espace, Indicateur, Indicateurs, Vide } from "@/components/tableau";
import { demander } from "@/components/dialogue";
import { Button } from "@/components/ui/button";
import { effacerMessage, messagesRecus, moderer, repondreMessage, tableau, toutesSuggestions, type Message, type Statut, type Suggestion } from "@/lib/compte";
import { dateFr } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { useSession } from "@/lib/session";
import { STATUTS } from "./AccountPage";

export function AdminPage() {
  const s = useSession();
  if (s.error || (s.loading && s.data === undefined)) return <Etat {...s} />;
  // Confort d'affichage : la vraie protection est dans les règles de la base (supabase/schema.sql).
  if (!s.data?.admin) return <div className="space-y-4"><h1>Administration</h1><p>Réservé aux administrateurs</p><Button asChild><Link to="/compte">Se connecter</Link></Button></div>;
  return <Panneau majEntete={s.reload} />;
}

function Panneau({ majEntete }: { majEntete: () => void }) {
  const messages = useAsync(messagesRecus, []), suggestions = useAsync(toutesSuggestions, []);
  const aRepondre = messages.data?.filter((m) => !m.repondu_le) ?? [], enAttente = suggestions.data?.filter((x) => x.status === "pending") ?? [];
  return (
    <Espace titre="Administration" vues={[
      { id: "ensemble", label: "Vue d'ensemble", icon: LayoutDashboard },
      { id: "messages", label: "Messages", icon: Mail, nombre: aRepondre.length },
      { id: "suggestions", label: "Suggestions", icon: MessageSquareText, nombre: enAttente.length },
    ]}>
      {(vue) => vue === "messages" ? (messages.data ? (
        messages.data.length
          ? <ul className="space-y-3">{messages.data.map((m) => <Fil key={m.id} m={m} onOk={() => { messages.reload(); majEntete(); }} />)}</ul>
          : <div className="panneau"><Vide>Aucun message. Vous recevrez un e-mail quand quelqu'un écrira.</Vide></div>
      ) : <Etat {...messages} />) : vue === "suggestions" ? (suggestions.data ? (
        suggestions.data.length
          ? <ul className="space-y-3">{suggestions.data.map((x) => <Moderation key={x.id} s={x} onOk={suggestions.reload} />)}</ul>
          : <div className="panneau"><Vide>Aucune suggestion reçue</Vide></div>
      ) : <Etat {...suggestions} />) : <Ensemble messages={aRepondre} suggestions={enAttente} />}
    </Espace>
  );
}

const nb = (n: number) => n.toLocaleString("fr-FR");

function Ensemble({ messages, suggestions }: { messages: Message[]; suggestions: Suggestion[] }) {
  const { data: t, ...etat } = useAsync(tableau, []);
  const { data: base } = useBase();
  if (!t) return <Etat {...etat} />;
  const max = t.top[0]?.total ?? 1;
  return (
    <div className="space-y-4">
      <Indicateurs>
        <Indicateur titre="Messages à traiter" valeur={messages.length} note={messages.length ? `Le plus ancien : ${dateFr(messages[messages.length - 1].created_at)}` : "Tout est traité"} to="?vue=messages" />
        <Indicateur titre="Suggestions en attente" valeur={suggestions.length} note={`${nb(t.suggestions)} reçue${t.suggestions > 1 ? "s" : ""} au total`} to="?vue=suggestions" />
        <Indicateur titre="Comptes" valeur={t.comptes} note={t.comptes_recents === undefined ? undefined : `${nb(t.comptes_recents)} créé${t.comptes_recents > 1 ? "s" : ""} en 30 jours`} />
        <Indicateur titre="Fiches vues en 30 jours" valeur={t.consultations} note={t.consultations_avant === undefined ? undefined : `${nb(t.consultations_avant)} les 30 jours d'avant`} />
      </Indicateurs>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Carte titre="Fiches vues par jour">
          {!t.jours ? <Vide>Relancez contact.sql dans Supabase pour afficher la courbe</Vide> : t.consultations ? <Courbe points={t.jours} unite="fiches vues" /> : <Vide>Aucune fiche vue depuis 30 jours</Vide>}
        </Carte>
        <Carte titre="Fiches les plus vues">
          {t.top.length ? (
            <ol className="space-y-1">
              {t.top.slice(0, 6).map((x) => { const f = base?.get(x.natinf); return (
                <li key={x.natinf}><Link to={`/infraction/${x.natinf}`} className="-mx-2 flex items-center gap-3 rounded-lg p-2 hover:bg-muted">
                  <Cartouche n={x.natinf} nature={f?.nature ?? "autre"} classe={f?.classe ?? 0} />
                  <span className="min-w-0 flex-1 space-y-1.5"><span className="libelle block truncate leading-tight">{f?.qualification}</span><span className="block h-1 rounded-sm bg-muted"><span className="block h-full rounded-sm bg-primary" style={{ width: `${(x.total / max) * 100}%` }} /></span></span>
                  <span className="w-8 text-right text-sm font-medium tabular-nums">{nb(x.total)}</span>
                </Link></li>
              ); })}
            </ol>
          ) : <Vide>Aucune fiche vue depuis 30 jours</Vide>}
        </Carte>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <Carte titre="Derniers messages" lien={messages.length > 0 && <Link className="lien text-sm" to="?vue=messages">Répondre</Link>}>
          {messages.length ? <ul className="divide-y divide-border">{messages.slice(0, 4).map((m) => <Ligne key={m.id} qui={m.email} date={m.created_at} texte={m.message} />)}</ul> : <Vide>Aucun message en attente</Vide>}
        </Carte>
        <Carte titre="Dernières suggestions" lien={suggestions.length > 0 && <Link className="lien text-sm" to="?vue=suggestions">Traiter</Link>}>
          {suggestions.length ? <ul className="divide-y divide-border">{suggestions.slice(0, 4).map((x) => <Ligne key={x.id} qui={x.profils?.pseudo ?? ""} date={x.created_at} texte={x.message} />)}</ul> : <Vide>Aucune suggestion en attente</Vide>}
        </Carte>
      </div>
    </div>
  );
}

const Ligne = ({ qui, date, texte }: { qui: string; date: string; texte: string }) => (
  <li className="space-y-0.5 py-3 first:pt-0 last:pb-0"><p className="flex items-baseline justify-between gap-4"><span className="min-w-0 truncate font-medium">{qui}</span><span className="shrink-0 text-sm text-muted-foreground">{dateFr(date)}</span></p><p className="truncate text-sm text-muted-foreground">{texte}</p></li>
);

/** Un message reçu et sa réponse, envoyée par e-mail au visiteur. */
function Fil({ m, onOk }: { m: Message; onOk: () => void }) {
  const [ouvert, setOuvert] = useState(false);
  const [erreur, setErreur] = useState("");
  const effacer = async () => {
    if (!(await demander({ titre: "Effacer ce message ?", texte: "Il sera effacé définitivement, avec votre réponse.", action: "Effacer", danger: true }))) return;
    try { await effacerMessage(m.id); onOk(); } catch (e) { setErreur((e as Error).message); }
  };
  return (
    <li className="panneau space-y-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="break-all font-medium">{m.email}</p>
        <p className="text-sm text-muted-foreground">{dateFr(m.created_at)}</p>
      </div>
      <p className="whitespace-pre-line break-words leading-relaxed">{m.message}</p>
      {m.repondu_le && (
        <div className="space-y-1 rounded-xl bg-muted px-4 py-3">
          <p className="text-sm font-medium text-ok">Répondu le {dateFr(m.repondu_le)}</p>
          <p className="whitespace-pre-line break-words text-[0.9375rem] leading-relaxed">{m.reponse}</p>
        </div>
      )}
      {ouvert ? (
        <div className="space-y-3 border-t border-border pt-4 motion-safe:animate-entree">
          <Formulaire envoi="Envoyer la réponse" action={async (f) => { await repondreMessage(m.id, val(f, "reponse")); setOuvert(false); onOk(); return ""; }}>
            <Champ label={`Réponse à ${m.email}`} aide="Le message d'origine est cité sous votre réponse."><textarea autoFocus className="champ h-auto py-3" name="reponse" rows={6} required minLength={2} maxLength={5000} /></Champ>
          </Formulaire>
          <p className="text-sm text-muted-foreground">Un souci d'envoi ? <a className="lien" href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent("Votre message à NAT-INF")}`}>Répondre depuis votre messagerie</a></p>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" variant={m.repondu_le ? "outline" : "default"} onClick={() => setOuvert(true)}>{m.repondu_le ? "Répondre à nouveau" : "Répondre"}</Button>
          <Button size="sm" variant="danger" onClick={effacer}>Effacer</Button>
        </div>
      )}
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
    </li>
  );
}

function Moderation({ s, onOk }: { s: Suggestion; onOk: () => void }) {
  const [reponse, setReponse] = useState(s.reponse ?? "");
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  const agir = async (st: Statut) => {
    setOccupe(true); setErreur("");
    try { await moderer(s.id, st, reponse.trim() || null); onOk(); } catch (e) { setErreur((e as Error).message); }
    setOccupe(false);
  };
  return (
    <li className="panneau space-y-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-medium">{s.profils?.pseudo} <span className="font-normal text-muted-foreground">{s.profils?.profession}</span></p>
        <p className="text-sm text-muted-foreground">{STATUTS[s.status]}, {dateFr(s.created_at)}</p>
      </div>
      {s.natinf && <Link className="lien text-sm" to={`/infraction/${s.natinf}`}>Fiche NATINF {s.natinf}</Link>}
      <p className="whitespace-pre-line break-words leading-relaxed">{s.message}</p>
      <Champ label="Réponse (facultative)" aide="Visible par l'auteur dans son compte"><textarea className="champ h-auto py-3" rows={2} maxLength={2000} value={reponse} onChange={(e) => setReponse(e.target.value)} /></Champ>
      <div className="flex gap-2">
        <Button size="sm" disabled={occupe} onClick={() => agir("approved")}>Retenir</Button>
        <Button size="sm" variant="outline" disabled={occupe} onClick={() => agir("rejected")}>Écarter</Button>
      </div>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
    </li>
  );
}
