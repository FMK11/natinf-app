import { useState } from "react";
import { Link } from "react-router-dom";
import { Etat } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { moderer, session, tableau, toutesSuggestions, type Statut, type Suggestion } from "@/lib/compte";
import { dateFr } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { STATUTS } from "./AccountPage";

export function AdminPage() {
  const s = useAsync(session, []);
  if (s.error || s.loading) return <Etat {...s} />;
  // Confort d'affichage : la vraie protection est dans les règles de la base (supabase/schema.sql).
  if (!s.data?.admin) return <div className="space-y-2"><h1>Administration</h1><p className="text-sm">Réservé aux administrateurs. <Link className="lien" to="/compte">Se connecter</Link></p></div>;
  return <Panneau />;
}

function Panneau() {
  const { data, ...etat } = useAsync(() => Promise.all([tableau(), toutesSuggestions()]), []);
  const { data: base } = useBase();
  if (!data) return <Etat {...etat} />;
  const [t, suggestions] = data;
  const chiffres: [string, number][] = [["En attente", t.en_attente], ["Suggestions", t.suggestions], ["Comptes", t.comptes], ["Fiches vues, 30 jours", t.consultations]];
  return (
    <div className="space-y-8">
      <h1>Administration</h1>
      <dl className="panneau grid grid-cols-2 gap-4 p-4 sm:grid-cols-4">
        {chiffres.map(([k, v]) => <div key={k}><dt className="text-sm text-muted-foreground">{k}</dt><dd className="text-2xl font-semibold tabular-nums">{v.toLocaleString("fr-FR")}</dd></div>)}
      </dl>
      <section className="space-y-3">
        <h2>Suggestions</h2>
        {suggestions.length ? <ul className="panneau divide-y divide-border">{suggestions.map((x) => <Moderation key={x.id} s={x} onOk={etat.reload} />)}</ul> : <p className="text-sm text-muted-foreground">Aucune suggestion reçue</p>}
      </section>
      {t.top.length > 0 && (
        <section className="space-y-3">
          <h2>Fiches les plus vues, 30 jours</h2>
          <ul className="panneau divide-y divide-border text-sm">
            {t.top.map((x) => <li key={x.natinf}><Link to={`/infraction/${x.natinf}`} className="flex gap-4 px-4 py-3 hover:bg-muted"><span className="w-14 shrink-0 text-right font-semibold tabular-nums text-primary">{x.natinf}</span><span className="line-clamp-1 flex-1">{base?.get(x.natinf)?.qualification}</span><span className="tabular-nums">{x.total}</span></Link></li>)}
          </ul>
        </section>
      )}
    </div>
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
    <li className="space-y-3 p-4 text-sm">
      <p className="text-muted-foreground">{STATUTS[s.status]} · {dateFr(s.created_at)} · {s.profils?.pseudo} ({s.profils?.profession}){s.natinf && <> · <Link className="lien" to={`/infraction/${s.natinf}`}>NATINF {s.natinf}</Link></>}</p>
      <p className="whitespace-pre-line">{s.message}</p>
      <input className="champ" aria-label="Réponse" placeholder="Réponse (facultative)" maxLength={2000} value={reponse} onChange={(e) => setReponse(e.target.value)} />
      <div className="flex gap-2">
        <Button size="sm" disabled={occupe} onClick={() => agir("approved")}>Retenir</Button>
        <Button size="sm" variant="outline" disabled={occupe} onClick={() => agir("rejected")}>Écarter</Button>
      </div>
      {erreur && <p role="alert" className="text-crime">{erreur}</p>}
    </li>
  );
}
