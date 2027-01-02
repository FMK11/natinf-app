import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownRight, ArrowUpRight, ChevronRight, CircleCheck, LayoutDashboard, LockKeyholeOpen, Mail, MessageSquareText, ListChecks, Megaphone, NotebookText } from "lucide-react";
import { Cartouche, Etat } from "@/components/commun";
import { Champ, Formulaire, Segments, val, Zone } from "@/components/formulaire";
import { Carte, Courbe, Espace, Indicateur, Indicateurs, Vide } from "@/components/tableau";
import { disparus, SelectionsAdmin } from "@/components/mementos-admin";
import { NouveautesAdmin } from "@/components/nouveautes-admin";
import { demander } from "@/components/dialogue";
import { Button } from "@/components/ui/button";
import { useAlertes } from "@/lib/alertes";
import { deblocagesRecus, trancherDeblocage, type Deblocage, effacerMessage, messagesRecus, moderer, repondreMessage, tableau, toutesSuggestions, type Message, type Statut, type Suggestion } from "@/lib/compte";
import { dateFr, getCodes, getDictionnaire, getGlossaire, teinte, type Teinte } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { useListesCommunes, useMementos } from "@/lib/mementos";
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
  const messages = useAsync(messagesRecus, []), suggestions = useAsync(toutesSuggestions, []), deblocages = useAsync(deblocagesRecus, []);
  const aRepondre = messages.data?.filter((m) => !m.repondu_le) ?? [], enAttente = suggestions.data?.filter((x) => x.status === "pending") ?? [], aDebloquer = deblocages.data?.filter((x) => x.status === "pending") ?? [];
  return (
    <Espace titre="Administration" vues={[
      { id: "ensemble", label: "Vue d'ensemble", icon: LayoutDashboard },
      { id: "messages", label: "Messages", icon: Mail, nombre: aRepondre.length },
      { id: "suggestions", label: "Suggestions", icon: MessageSquareText, nombre: enAttente.length },
      { id: "deblocages", label: "Déblocages", icon: LockKeyholeOpen, nombre: aDebloquer.length },
      { id: "mementos", label: "Mémentos", icon: NotebookText },
      { id: "listes", label: "Listes", icon: ListChecks },
      { id: "nouveautes", label: "Nouveautés", icon: Megaphone },
    ]}>
      {(vue) => vue === "deblocages" ? <Deblocages {...deblocages} /> : vue === "nouveautes" ? <NouveautesAdmin /> : vue === "mementos" ? <SelectionsAdmin key="mementos" table="mementos" /> : vue === "listes" ? <SelectionsAdmin key="listes" table="listes" /> : vue === "messages" ? (messages.data ? (
        messages.data.length
          ? <ul className="space-y-3">{messages.data.map((m) => <Fil key={m.id} m={m} onOk={() => { messages.reload(); majEntete(); }} />)}</ul>
          : <div className="panneau"><Vide>Aucun message. Vous recevrez un e-mail quand quelqu'un écrira.</Vide></div>
      ) : <Etat {...messages} />) : vue === "suggestions" ? (suggestions.data ? (
        suggestions.data.length
          ? <ul className="space-y-3">{suggestions.data.map((x) => <Moderation key={x.id} s={x} onOk={suggestions.reload} />)}</ul>
          : <div className="panneau"><Vide>Aucune suggestion reçue</Vide></div>
      ) : <Etat {...suggestions} />) : <Ensemble messages={aRepondre} suggestions={enAttente} deblocages={aDebloquer} />}
    </Espace>
  );
}

const nb = (n: number) => n.toLocaleString("fr-FR");

const PERIODES = [["7", "7 jours"], ["30", "30 jours"], ["90", "90 jours"]] as const;
const FAMILLES: [Teinte, string][] = [["crime", "Crimes"], ["delit", "Délits"], ["c5", "5e classe"], ["c14", "Classes 1 à 4"], ["autre", "Autres"]];

function Ensemble({ messages, suggestions, deblocages }: { messages: Message[]; suggestions: Suggestion[]; deblocages: Deblocage[] }) {
  const [jours, setJours] = useState<"7" | "30" | "90">("30");
  const { data: t, ...etat } = useAsync(() => tableau(Number(jours)), [jours]);
  const { data: base } = useBase();
  if (!t) return <Etat {...etat} />;
  const duree = t.fixe ? "30" : jours, max = t.top[0]?.total ?? 1;
  const familles = base && FAMILLES.map(([id, nom]) => ({ id, nom, total: t.top.reduce((s, x) => { const f = base.get(x.natinf); return s + ((f ? teinte(f.nature, f.classe) : "autre") === id ? x.total : 0); }, 0) })).filter((f) => f.total);
  const vues = familles?.reduce((s, f) => s + f.total, 0) ?? 0;
  return (
    <div className="space-y-4">
      <ATraiter messages={messages} suggestions={suggestions} deblocages={deblocages} />
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <h2>Activité</h2>
        {t.fixe ? <p className="text-sm text-muted-foreground">Collez mementos.sql dans Supabase pour choisir la période</p> : <Segments label="Période" value={jours} onChange={setJours} options={PERIODES} className="w-full sm:w-80" />}
      </div>
      <div className={`space-y-4 transition-opacity duration-150 ${etat.loading ? "opacity-60" : ""}`} aria-busy={etat.loading}>
        <Indicateurs>
          <Indicateur titre="Fiches vues" valeur={t.consultations} note={t.consultations_avant === undefined ? undefined : <Variation maintenant={t.consultations} avant={t.consultations_avant} jours={duree} />} />
          <Indicateur titre="Fiches vues par jour" valeur={Math.round(t.consultations / Number(duree))} note="En moyenne" />
          <Indicateur titre="Comptes" valeur={t.comptes} note={t.comptes_recents === undefined ? undefined : `${nb(t.comptes_recents)} créé${t.comptes_recents > 1 ? "s" : ""} en ${duree} jours`} />
          <Indicateur titre="Suggestions reçues" valeur={t.suggestions} note="Depuis le début" to="?vue=suggestions" />
        </Indicateurs>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Carte titre="Fiches vues par jour">
            {!t.jours ? <Vide>Relancez contact.sql dans Supabase pour afficher la courbe</Vide> : t.consultations ? <Courbe key={t.jours.length} points={t.jours} unite="fiches vues" /> : <Vide>Aucune fiche vue sur cette période</Vide>}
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
            ) : <Vide>Aucune fiche vue sur cette période</Vide>}
          </Carte>
        </div>
        <div className="grid gap-4 xl:grid-cols-2">
          <Carte titre="Gravité des fiches vues">
            {familles?.length ? (
              <dl className="space-y-3">
                {familles.map((f) => { const part = Math.round((f.total / vues) * 100); return (
                  <div key={f.id} data-teinte={f.id} className="space-y-1.5">
                    <div className="flex justify-between gap-4 text-sm"><dt>{f.nom}</dt><dd className="tabular-nums text-muted-foreground"><span className="font-medium text-foreground">{part || "<1"} %</span> ({nb(f.total)})</dd></div>
                    <span className="block h-1.5 rounded-sm bg-muted"><span className="block h-full rounded-sm bg-(--teinte)" style={{ width: `${Math.max(part, 1)}%` }} /></span>
                  </div>
                ); })}
                {t.fixe && <p className="text-sm text-muted-foreground">Sur les 10 fiches les plus vues</p>}
              </dl>
            ) : <Vide>Aucune fiche vue sur cette période</Vide>}
          </Carte>
          <Sources />
        </div>
      </div>
    </div>
  );
}

function Variation({ maintenant, avant, jours }: { maintenant: number; avant: number; jours: string }) {
  if (!avant) return <>Rien sur les {jours} jours d'avant</>;
  const v = Math.round((maintenant / avant - 1) * 100), Fleche = v < 0 ? ArrowDownRight : ArrowUpRight;
  return <span className="flex items-center gap-1">{v !== 0 && <Fleche className="size-4 shrink-0" aria-hidden="true" />}<span>{v ? `${v > 0 ? "+" : "−"}${nb(Math.abs(v))} %` : "Stable"} sur les {jours} jours d'avant</span></span>;
}

/** Tout ce qui attend une action de l'administrateur, au même endroit. */
function ATraiter({ messages, suggestions, deblocages }: { messages: Message[]; suggestions: Suggestion[]; deblocages: Deblocage[] }) {
  const { data: base } = useBase();
  const { items } = useMementos(), { items: listes } = useListesCommunes();
  const listesCassees = base ? listes.filter((m) => disparus(m, base).length) : [];
  const casses = base ? items.filter((m) => disparus(m, base).length) : [];
  const suivies = useAlertes().filter((a) => a.ou.some((o) => /^(Mémento|Liste commune) /.test(o)));
  const alertes = base?.veille.alertes.length ?? 0, pannes = base?.veille.pannes ?? [];
  const taches = [
    messages.length && { to: "?vue=messages", titre: `${messages.length} message${messages.length > 1 ? "s" : ""} sans réponse`, detail: `Le plus ancien : ${dateFr(messages[messages.length - 1].created_at)}` },
    deblocages.length && { to: "?vue=deblocages", titre: `${deblocages.length} journée${deblocages.length > 1 ? "s" : ""} à débloquer`, detail: deblocages[0].motif.length > 140 ? `${deblocages[0].motif.slice(0, 140).trimEnd()}…` : deblocages[0].motif },
    suggestions.length && { to: "?vue=suggestions", titre: `${suggestions.length} suggestion${suggestions.length > 1 ? "s" : ""} à traiter`, detail: suggestions[0].message },
    casses.length && { to: "?vue=mementos", titre: `${casses.length} mémento${casses.length > 1 ? "s" : ""} avec un code retiré`, detail: casses.map((m) => m.title).join(", ") },
    listesCassees.length && { to: "?vue=listes", titre: `${listesCassees.length} liste${listesCassees.length > 1 ? "s" : ""} commune${listesCassees.length > 1 ? "s" : ""} avec un code retiré`, detail: listesCassees.map((m) => m.title).join(", ") },
    suivies.length && { to: "/carnet", titre: `${suivies.length} changement${suivies.length > 1 ? "s" : ""} officiel${suivies.length > 1 ? "s" : ""} dans vos mémentos et listes communes`, detail: [...new Set(suivies.map((a) => a.n))].slice(0, 3).map((n) => `${n} ${base?.get(n)?.qualification ?? ""}`.trim()).join(", ") },
    alertes && { to: "/sources", titre: `${alertes} texte${alertes > 1 ? "s" : ""} ou code${alertes > 1 ? "s" : ""} à relire`, detail: "Une source officielle a changé depuis la dernière relecture" },
    pannes.length && { to: "/sources", titre: `Source muette : ${pannes.map((p) => p.source).join(", ")}`, detail: `Depuis le ${dateFr(pannes[0].depuis)}` },
  ].filter((x) => !!x);
  return (
    <Carte titre="À traiter">
      {taches.length ? (
        <ul className="divide-y divide-border">
          {taches.map((x) => <li key={x.titre}><Link to={x.to} className="-mx-2 flex items-center gap-4 rounded-lg px-2 py-3 hover:bg-muted"><span className="min-w-0 flex-1"><span className="block font-medium">{x.titre}</span><span className="block truncate text-sm text-muted-foreground">{x.detail}</span></span><ChevronRight className="size-5 shrink-0 text-muted-foreground" /></Link></li>)}
        </ul>
      ) : <p className="flex items-center gap-2 text-ok"><CircleCheck className="size-5 shrink-0" />Tout est traité</p>}
    </Carte>
  );
}

/** Date de chaque source : montre d'un coup d'œil si le contrôle de nuit a tourné. */
function Sources() {
  const { data: base } = useBase();
  const { data: codes } = useAsync(getCodes, []), { data: dico } = useAsync(getDictionnaire, []), { data: glossaire } = useAsync(getGlossaire, []);
  const v = base?.veille;
  const lignes: [string, string | null | undefined, string][] = [
    ["Fichier NATINF", v?.controleLe, v ? `Publié le ${dateFr(v.natinfPublieLe)}` : ""],
    ["Codes en PDF", codes?.controleLe, codes ? `${codes.codes.length} codes` : ""],
    ["Glossaire Service-Public", glossaire?.controleLe, glossaire ? `${nb(glossaire.sp.length)} définitions` : ""],
    ["Dictionnaire juridique", dico?.controleLe, dico ? `${nb(dico.termes.length)} termes` : ""],
  ];
  return (
    <Carte titre="Contrôle des sources" lien={<Link className="lien text-sm" to="/sources">Détail</Link>}>
      <dl className="divide-y divide-border">
        {lignes.map(([nom, le, detail]) => <div key={nom} className="flex items-baseline justify-between gap-4 py-3 first:pt-0"><dt><span className="block font-medium">{nom}</span><span className="block text-sm text-muted-foreground">{detail}</span></dt><dd className="shrink-0 text-sm text-muted-foreground">{le ? `Contrôlé le ${dateFr(le)}` : "Indisponible"}</dd></div>)}
      </dl>
    </Carte>
  );
}

/** Demandes de réouverture d'une journée verrouillée. L'accord vaut 24 heures, et les notes ne sont jamais visibles ici. */
function Deblocages({ data, reload, ...etat }: ReturnType<typeof useAsync<Deblocage[] | null>>) {
  const [erreur, setErreur] = useState("");
  if (data === undefined) return <Etat {...etat} reload={reload} />;
  if (data === null) return <div className="panneau"><Vide>Collez deblocages.sql dans Supabase pour recevoir les demandes de déblocage</Vide></div>;
  if (!data.length) return <div className="panneau"><Vide>Aucune demande. Elles arrivent ici quand une journée close depuis plus de 72 heures doit être corrigée.</Vide></div>;
  const trancher = async (id: number, s: Statut) => { setErreur(""); try { await trancherDeblocage(id, s); reload(); } catch (e) { setErreur((e as Error).message); } };
  return (
    <>
      {erreur && <p role="alert" className="mb-3 text-sm text-erreur">{erreur}</p>}
      <ul className="space-y-3">{data.map((x) => (
        <li key={x.id} className="panneau space-y-3 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><p className="font-medium">{x.profils?.pseudo} <span className="font-normal text-muted-foreground">{x.profils?.profession}</span></p><p className="text-sm text-muted-foreground">Demandé le {dateFr(x.created_at)}</p></div>
          <p className="font-medium">{x.genre === "dossier" ? "Dossier d'intervention" : "Notes d'astreinte"} du {dateFr(x.jour)}</p>
          <p className="whitespace-pre-line break-words leading-relaxed">{x.motif}</p>
          {x.status === "pending" ? <div className="flex gap-2"><Button size="sm" onClick={() => trancher(x.id, "approved")}>Débloquer 24 heures</Button><Button size="sm" variant="outline" onClick={() => trancher(x.id, "rejected")}>Refuser</Button></div>
            : <p className="text-sm text-muted-foreground">{x.status === "approved" ? `Débloquée jusqu'au ${new Date(x.jusqua!).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })}` : "Refusée"}</p>}
        </li>
      ))}</ul>
    </>
  );
}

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
            <Champ label={`Réponse à ${m.email}`} aide="Le message d'origine est cité sous votre réponse."><Zone autoFocus name="reponse" rows={6} required minLength={2} maxLength={5000} /></Champ>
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
      <Champ label="Réponse (facultative)" aide="Visible par l'auteur dans son compte"><Zone rows={2} maxLength={2000} value={reponse} onChange={(e) => setReponse(e.target.value)} /></Champ>
      <div className="flex gap-2">
        <Button size="sm" disabled={occupe} onClick={() => agir("approved")}>Retenir</Button>
        <Button size="sm" variant="outline" disabled={occupe} onClick={() => agir("rejected")}>Écarter</Button>
      </div>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
    </li>
  );
}
