import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, CalendarClock, FolderOpen, GitCompareArrows, HardDrive, List, NotebookPen, Timer } from "lucide-react";
import { Enregistre, pl, Prudence, Vide } from "@/components/carnet";
import { Cartouche, Etat, Liens, Repli, Retour } from "@/components/commun";
import { ZoneTexte } from "@/components/dictee";
import { Button } from "@/components/ui/button";
import { marquerLues, useAlertes } from "@/lib/alertes";
import { effacer, enregistrer, lire, lister } from "@/lib/carnet";
import { useAsync, useBase } from "@/lib/hooks";
import { parInfraction } from "@/lib/suivis";

export function CarnetPage() {
  const alertes = useAlertes();
  const { data } = useAsync(async () => ({ d: await lister("dossier"), a: await lister("astreinte"), n: await lister("note"), g: await lister("gav") }), []);
  return (
    <div className="space-y-8">
      <h1>Carnet</h1>
      {alertes.length > 0 && <Alertes />}
      <Liens colonnes items={[
        { to: "/listes", titre: "Mes listes", detail: "Favoris et infractions par thème", icon: List },
        { to: "/dossiers", titre: "Dossiers d'intervention", detail: data?.d.length ? pl(data.d.length, "dossier") : "Une journée d'astreinte, une fiche par intervention", icon: FolderOpen },
        { to: "/gav", titre: "Garde à vue", detail: data?.g.length ? pl(data.g.length, "fiche") : "Droits, délais, prolongations et actions", icon: Timer },
        { to: "/astreintes", titre: "Notes d'astreinte", detail: data?.a.length ? pl(data.a.length, "journée") : "Notes rapides, intervention par intervention", icon: CalendarClock },
        { to: "/notes", titre: "Notes par fiche", detail: data?.n.length ? pl(data.n.length, "note") : "Vos remarques sur une infraction", icon: NotebookPen },
        { to: "/comparer", titre: "Comparer deux infractions", detail: "Mots, peine, articles et mesures", icon: GitCompareArrows },
        { to: "/stockage", titre: "Espace de stockage", detail: "Voir et supprimer ce que l'app garde", icon: HardDrive },
      ]} />
      {data && !data.d.length && !data.a.length && !data.n.length && !data.g.length && <p>Vous aviez déjà des notes avant une désinstallation ? <Link className="lien" to="/stockage?restaurer=1">Restaurer une sauvegarde</Link></p>}
      <Prudence />
    </div>
  );
}

function Alertes() {
  const alertes = useAlertes(), fiches = parInfraction(alertes);
  const { data: base } = useBase();
  const [n, setN] = useState(6);
  return (
    <section className="panneau overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <h2 className="flex items-center gap-2.5"><BellRing className="size-5 text-alerte" />{fiches.length > 1 ? `${fiches.length} infractions suivies ont changé` : "Une infraction suivie a changé"}</h2>
        <Button size="sm" variant="outline" onClick={() => marquerLues(alertes.map((a) => a.cle))}>Tout marquer comme lu</Button>
      </div>
      <ul className="divide-y divide-border">
        {fiches.slice(0, n).map((a) => { const f = base?.get(a.n); return (
          <li key={a.n}><Link to={`/infraction/${a.n}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6">
            <Cartouche n={a.n} nature={f?.nature ?? "autre"} classe={f?.classe ?? 0} />
            <span className="min-w-0 flex-1 basis-56 space-y-1">
              <span className="libelle line-clamp-3 font-medium">{f?.qualification ?? (base && "Retirée de la liste officielle")}</span>
              {a.quoi.map((q) => <span key={q} className="block text-sm">{q}</span>)}
              <span className="block text-sm text-muted-foreground">{a.ou.join(", ")}</span>
            </span>
          </Link></li>
        ); })}
      </ul>
      {fiches.length > n && <div className="border-t border-border p-3"><Button variant="ghost" className="w-full" onClick={() => setN(fiches.length)}>Tout afficher</Button></div>}
    </section>
  );
}

export function NotesPage() {
  const { data, ...etat } = useAsync(() => lister("note"), []);
  const { data: base } = useBase();
  return (
    <div className="space-y-6">
      <Retour to="/carnet">Carnet</Retour>
      <h1>Notes par fiche</h1>
      <Prudence />
      {!data ? <Etat {...etat} /> : data.length ? (
        <ul className="panneau divide-y divide-border overflow-hidden">
          {data.map((x) => { const f = base?.get(Number(x.id)); return (
            <li key={x.id}><Link to={`/infraction/${x.id}`} className="block space-y-2 px-5 py-4 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6">
              <span className="flex flex-wrap items-center gap-3"><Cartouche n={Number(x.id)} nature={f?.nature ?? "autre"} classe={f?.classe ?? 0} /><span className="libelle line-clamp-1 min-w-0 flex-1 basis-48">{f?.qualification}</span></span>
              <span className="line-clamp-3 block whitespace-pre-line leading-relaxed">{x.texte}</span>
            </Link></li>
          ); })}
        </ul>
      ) : <Vide>Aucune note. Ouvrez une infraction, puis écrivez dans « Ma note ».</Vide>}
    </div>
  );
}

/** Note personnelle dans une fiche. Vidée, elle est effacée. */
export function MaNote({ n }: { n: number }) {
  const [v, setV] = useState<string>();
  const [ecrite, setEcrite] = useState(false);
  const [etat, setEtat] = useState<"" | "ok" | "ko">("");
  useEffect(() => { let on = true; void lire("note", String(n)).then((x) => { if (on) { setV(x?.texte ?? ""); setEcrite(!!x?.texte); } }, () => on && setV("")); return () => { on = false; }; }, [n]);
  const changer = async (texte: string) => {
    setV(texte); setEtat("");
    try { if (texte.trim()) await enregistrer("note", { id: String(n), texte, maj: Date.now() }); else await effacer("note", String(n)); setEtat("ok"); } catch { setEtat("ko"); }
  };
  if (v === undefined) return null;
  return (
    <Repli titre="Ma note" ouvert={ecrite} note={<Enregistre etat={etat} />} className="no-print">
      <div className="p-5 sm:p-6"><ZoneTexte label="Visible seulement sur cet appareil" value={v} onChange={changer} rows={3} max={4000} /></div>
    </Repli>
  );
}

