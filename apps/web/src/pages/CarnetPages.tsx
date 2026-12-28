import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BellRing, CalendarClock, Download, FolderOpen, GitCompareArrows, HardDrive, List, NotebookPen, Plus, Trash2 } from "lucide-react";
import { ChoisirInfractions } from "@/components/choisir";
import { Cartouche, Etat, Liens, Retour } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { ZoneTexte } from "@/components/dictee";
import { Champ } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import { marquerLues, useAlertes } from "@/lib/alertes";
import { effacer, enregistrer, jourLocal, lire, lister, nouveauDossier, nouvelId, nouvelleIntervention, useFiche, type Intervention } from "@/lib/carnet";
import { finGardeAVue } from "@/lib/calculs";
import { dateFr, type Infraction } from "@/lib/data";
import { exporter } from "@/lib/exports";
import { useAsync, useBase } from "@/lib/hooks";
import { resumer } from "@/lib/resume";

const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const jourLong = (iso: string) => { const s = new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); return s.charAt(0).toUpperCase() + s.slice(1); };
const Prudence = () => <p className="max-w-prose text-sm text-muted-foreground">Tout reste sur cet appareil, sans chiffrement ni envoi ailleurs. Évitez les noms, adresses et plaques.</p>;
const Vide = ({ children }: { children: ReactNode }) => <p className="panneau p-6 text-muted-foreground">{children}</p>;
const Sauvegarde = ({ etat }: { etat: "" | "ok" | "ko" }) => <span role="status" className={`text-sm ${etat === "ko" ? "text-erreur" : "text-muted-foreground"}`}>{etat === "ok" ? "Enregistré sur l'appareil" : etat === "ko" ? "Mémoire pleine : libérez de la place dans Espace de stockage" : ""}</span>;

export function CarnetPage() {
  const alertes = useAlertes();
  const { data } = useAsync(async () => ({ d: await lister("dossier"), a: await lister("astreinte"), n: await lister("note") }), []);
  return (
    <div className="space-y-8">
      <h1>Carnet</h1>
      {alertes.length > 0 && <Alertes />}
      <Liens colonnes items={[
        { to: "/listes", titre: "Mes listes", detail: "Favoris et infractions par thème", icon: List },
        { to: "/dossiers", titre: "Dossiers d'intervention", detail: data?.d.length ? pl(data.d.length, "dossier") : "Faits, NATINF, délais et mesures en un PDF", icon: FolderOpen },
        { to: "/astreintes", titre: "Notes d'astreinte", detail: data?.a.length ? pl(data.a.length, "journée") : "Une journée, une note par intervention", icon: CalendarClock },
        { to: "/notes", titre: "Notes par fiche", detail: data?.n.length ? pl(data.n.length, "note") : "Vos remarques sur une infraction", icon: NotebookPen },
        { to: "/comparer", titre: "Comparer deux infractions", detail: "Mots, peine, articles et mesures", icon: GitCompareArrows },
        { to: "/stockage", titre: "Espace de stockage", detail: "Voir et supprimer ce que l'app garde", icon: HardDrive },
      ]} />
      {data && !data.d.length && !data.a.length && !data.n.length && <p>Vous aviez déjà des notes avant une désinstallation ? <Link className="lien" to="/stockage?restaurer=1">Restaurer une sauvegarde</Link></p>}
      <Prudence />
    </div>
  );
}

function Alertes() {
  const alertes = useAlertes();
  const { data: base } = useBase();
  const [n, setN] = useState(6);
  return (
    <section className="panneau overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <h2 className="flex items-center gap-2.5"><BellRing className="size-5 text-alerte" />{alertes.length > 1 ? `${alertes.length} changements dans ce que vous suivez` : "Un changement dans ce que vous suivez"}</h2>
        <Button size="sm" variant="outline" onClick={() => marquerLues(alertes.map((a) => a.cle))}>Tout marquer comme lu</Button>
      </div>
      <ul className="divide-y divide-border">
        {alertes.slice(0, n).map((a) => { const f = base?.get(a.n); return (
          <li key={a.cle}><Link to={`/infraction/${a.n}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6">
            <Cartouche n={a.n} nature={f?.nature ?? "autre"} classe={f?.classe ?? 0} />
            <span className="min-w-0 flex-1 basis-56"><span className="block font-medium">{a.quoi}</span><span className="text-sm text-muted-foreground">{a.ou.join(", ")}</span></span>
          </Link></li>
        ); })}
      </ul>
      {alertes.length > n && <div className="border-t border-border p-3"><Button variant="ghost" className="w-full" onClick={() => setN(alertes.length)}>Tout afficher</Button></div>}
    </section>
  );
}

export function DossiersPage() {
  const { id } = useParams();
  return id ? <DossierPage key={id} id={id} /> : <ListeDossiers />;
}
function ListeDossiers() {
  const { data, ...etat } = useAsync(() => lister("dossier"), []);
  const navigate = useNavigate();
  const creer = async () => { const d = nouveauDossier(); await enregistrer("dossier", d); navigate(`/dossiers/${d.id}`); };
  return (
    <div className="space-y-6">
      <Retour to="/carnet">Carnet</Retour>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1>Dossiers d'intervention</h1><Button onClick={creer}><Plus className="size-4" />Nouveau dossier</Button></div>
      <Prudence />
      {!data ? <Etat {...etat} /> : data.length ? <Liens items={data.map((d) => ({ to: `/dossiers/${d.id}`, titre: d.titre || "Sans titre", detail: [d.date && dateFr(d.date), pl(d.natinfs.length, "infraction")].filter(Boolean).join(", ") }))} />
        : <Vide>Aucun dossier. Créez-en un, puis ajoutez-y les infractions, les faits et l'heure de garde à vue.</Vide>}
    </div>
  );
}

function DossierPage({ id }: { id: string }) {
  const { v, changer, etat, oublier } = useFiche("dossier", id);
  const { data: base, ...etatBase } = useBase();
  const navigate = useNavigate();
  if (v === null) return <div className="space-y-4"><Retour to="/dossiers">Dossiers</Retour><p>Ce dossier n'existe plus sur cet appareil</p></div>;
  if (!v || !base) return <Etat {...etatBase} loading />;
  const fiches = v.natinfs.map((n) => base.get(n)).filter((x): x is Infraction => !!x);
  const supprimer = async () => { if (await demander({ titre: "Supprimer ce dossier ?", texte: "Il sera effacé de cet appareil. Les PDF déjà exportés restent dans votre dossier.", action: "Supprimer", danger: true })) { await oublier(); navigate("/dossiers", { replace: true }); } };
  return (
    <div className="space-y-6">
      <Retour to="/dossiers">Dossiers</Retour>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>{v.titre || "Nouveau dossier"}</h1><Sauvegarde etat={etat} /></div>
      <section className="panneau grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <Champ label="Titre"><input className="champ" value={v.titre} maxLength={80} placeholder="Contrôle routier, rue de la Gare" onChange={(e) => changer({ titre: e.target.value })} /></Champ>
        <Champ label="Lieu"><input className="champ" value={v.lieu} maxLength={160} onChange={(e) => changer({ lieu: e.target.value })} autoComplete="off" /></Champ>
        <Champ label="Date des faits" aide="Elle fixe le texte, la peine et la prescription"><input className="champ" type="date" max={jourLocal()} value={v.date} onChange={(e) => changer({ date: e.target.value })} /></Champ>
        <Champ label="Heure"><input className="champ" type="time" value={v.heure} onChange={(e) => changer({ heure: e.target.value })} /></Champ>
      </section>
      <section className="panneau space-y-3 p-5 sm:p-6"><ZoneTexte label="Faits" value={v.faits} onChange={(faits) => changer({ faits })} rows={6} /></section>
      <section className="panneau space-y-3 p-5 sm:p-6"><h2>Infractions</h2><ChoisirInfractions base={base} codes={v.natinfs} onChange={(natinfs) => changer({ natinfs })} /></section>
      {fiches.length > 0 && <Synthese fiches={fiches} jour={v.date} />}
      <section className="panneau grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <Champ label="Début de garde à vue (facultatif)"><input className="champ" type="datetime-local" value={v.gav} onChange={(e) => changer({ gav: e.target.value })} /></Champ>
        {v.gav && <dl className="grid content-center gap-2 text-sm">{[24, 48].map((h) => <div key={h} className="flex justify-between gap-4"><dt className="text-muted-foreground">{h === 24 ? "24 heures" : "48 heures, si prolongation"}</dt><dd className="font-semibold tabular-nums">{finGardeAVue(new Date(v.gav), h).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</dd></div>)}</dl>}
      </section>
      <section className="panneau p-5 sm:p-6"><ZoneTexte label="Observations" value={v.observations} onChange={(observations) => changer({ observations })} /></section>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => exporter(async () => (await import("@/lib/pdf")).pdfDossier(v, await Promise.all(fiches.map((f) => resumer(f, v.date || undefined)))))}><Download className="size-4" />Exporter en PDF</Button>
        <Button variant="danger" className="sm:ml-auto" onClick={supprimer}><Trash2 className="size-4" />Supprimer le dossier</Button>
      </div>
    </div>
  );
}

function Synthese({ fiches, jour }: { fiches: Infraction[]; jour: string }) {
  const { data, ...etat } = useAsync(() => Promise.all(fiches.map((f) => resumer(f, jour || undefined))), [fiches.map((f) => f.natinf).join(), jour]);
  if (!data) return <Etat {...etat} />;
  return (
    <section className="space-y-3">
      <h2>Peines, délais et mesures</h2>
      <ul className="panneau divide-y divide-border overflow-hidden">
        {data.map((r) => (
          <li key={r.i.natinf} className="space-y-3 px-5 py-4 sm:px-6">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2"><Cartouche n={r.i.natinf} nature={r.i.nature} classe={r.i.classe} /><span className="font-semibold">{r.peine}</span></p>
            {r.prescription && <p className="text-sm text-muted-foreground">Prescription : {dateFr(r.prescription)}, cas général. Un acte d'enquête relance le délai.</p>}
            {r.mesures.length > 0 && <p className="flex flex-wrap gap-2">{r.mesures.map((m) => <span key={m.nom} className="etiquette" data-teinte="c14">{m.nom} : {m.mot.toLowerCase()}</span>)}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AstreintesPage() {
  const { id } = useParams();
  return id ? <AstreintePage key={id} id={id} /> : <ListeAstreintes />;
}
function ListeAstreintes() {
  const { data, ...etat } = useAsync(async () => (await lister("astreinte")).sort((a, b) => (a.date < b.date ? 1 : -1)), []);
  const [date, setDate] = useState(jourLocal);
  const navigate = useNavigate();
  const ouvrir = async () => {
    const deja = data?.find((a) => a.date === date);
    if (deja) return navigate(`/astreintes/${deja.id}`);
    const a = { id: nouvelId(), date, service: "", interventions: [nouvelleIntervention()], maj: Date.now() };
    await enregistrer("astreinte", a); navigate(`/astreintes/${a.id}`);
  };
  return (
    <div className="space-y-6">
      <Retour to="/carnet">Carnet</Retour>
      <h1>Notes d'astreinte</h1>
      <Prudence />
      <form className="flex max-w-md flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (date) void ouvrir(); }}>
        <div className="min-w-44 flex-1"><Champ label="Jour d'astreinte"><input className="champ" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Champ></div>
        <Button type="submit"><Plus className="size-4" />{data?.some((a) => a.date === date) ? "Ouvrir la journée" : "Créer la journée"}</Button>
      </form>
      {!data ? <Etat {...etat} /> : data.length ? <Liens items={data.map((a) => ({ to: `/astreintes/${a.id}`, titre: jourLong(a.date), detail: pl(a.interventions.length, "intervention") }))} /> : <Vide>Aucune journée. Choisissez une date pour commencer.</Vide>}
    </div>
  );
}

function AstreintePage({ id }: { id: string }) {
  const { v, changer, etat, oublier } = useFiche("astreinte", id);
  const { data: base, ...etatBase } = useBase();
  const navigate = useNavigate();
  const [ouverte, setOuverte] = useState<string>();
  useEffect(() => { if (v && ouverte === undefined) setOuverte(v.interventions.at(-1)?.id ?? ""); }, [v, ouverte]);
  if (v === null) return <div className="space-y-4"><Retour to="/astreintes">Astreintes</Retour><p>Cette journée n'existe plus sur cet appareil</p></div>;
  if (!v || !base) return <Etat {...etatBase} loading />;
  const modifier = (x: string, p: Partial<Intervention>) => changer((a) => ({ interventions: a.interventions.map((i) => (i.id === x ? { ...i, ...p } : i)) }));
  const ajouter = () => { const i = nouvelleIntervention(); changer((a) => ({ interventions: [...a.interventions, i] })); setOuverte(i.id); };
  const retirer = async (i: Intervention) => { if ((!i.objet && !i.texte && !i.lieu) || (await demander({ titre: "Supprimer cette intervention ?", texte: "La note sera effacée de cet appareil.", action: "Supprimer", danger: true }))) changer((a) => ({ interventions: a.interventions.filter((x) => x.id !== i.id) })); };
  const supprimer = async () => { if (await demander({ titre: "Supprimer cette journée ?", texte: `${jourLong(v.date)} et ses ${pl(v.interventions.length, "intervention")} seront effacés de cet appareil.`, action: "Supprimer", danger: true })) { await oublier(); navigate("/astreintes", { replace: true }); } };
  return (
    <div className="space-y-6">
      <Retour to="/astreintes">Astreintes</Retour>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>{jourLong(v.date)}</h1><Sauvegarde etat={etat} /></div>
      <div className="max-w-md"><Champ label="Service ou équipe (facultatif)"><input className="champ" value={v.service} maxLength={80} onChange={(e) => changer({ service: e.target.value })} autoComplete="off" /></Champ></div>
      <ol className="space-y-4">
        {v.interventions.map((i, k) => (
          <li key={i.id}><details className="panneau group overflow-hidden" open={ouverte === i.id} onToggle={(e) => { if (e.currentTarget.open) setOuverte(i.id); else if (ouverte === i.id) setOuverte(""); }}>
            <summary className="flex min-h-14 items-center gap-4 px-5 py-3 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6"><span className="font-semibold">{k + 1}. {i.objet || "Intervention"}</span><span className="ml-auto text-sm tabular-nums text-muted-foreground">{[i.debut, i.fin].filter(Boolean).join(" à ")}</span></summary>
            <div className="space-y-5 border-t border-border p-5 sm:p-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <Champ label="Objet"><input className="champ" value={i.objet} maxLength={80} placeholder="Tapage, accident, contrôle" onChange={(e) => modifier(i.id, { objet: e.target.value })} autoComplete="off" /></Champ>
                <Champ label="Lieu"><input className="champ" value={i.lieu} maxLength={160} onChange={(e) => modifier(i.id, { lieu: e.target.value })} autoComplete="off" /></Champ>
                <Champ label="Début"><input className="champ" type="time" value={i.debut} onChange={(e) => modifier(i.id, { debut: e.target.value })} /></Champ>
                <Champ label="Fin"><input className="champ" type="time" value={i.fin} onChange={(e) => modifier(i.id, { fin: e.target.value })} /></Champ>
              </div>
              <ZoneTexte label="Notes" value={i.texte} onChange={(texte) => modifier(i.id, { texte })} rows={6} />
              <ChoisirInfractions base={base} codes={i.natinfs} onChange={(natinfs) => modifier(i.id, { natinfs })} label="Infractions relevées (facultatif)" max={20} />
              <Button size="sm" variant="danger" onClick={() => retirer(i)}><Trash2 className="size-4" />Supprimer l'intervention</Button>
            </div>
          </details></li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" onClick={ajouter}><Plus className="size-4" />Ajouter une intervention</Button>
        <Button disabled={!v.interventions.length} onClick={() => exporter(async () => (await import("@/lib/pdf")).pdfAstreinte(v, (n) => base.get(n)))}><Download className="size-4" />Exporter la journée en PDF</Button>
        <Button variant="danger" className="sm:ml-auto" onClick={supprimer}><Trash2 className="size-4" />Supprimer la journée</Button>
      </div>
    </div>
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
  const [etat, setEtat] = useState<"" | "ok" | "ko">("");
  useEffect(() => { let on = true; void lire("note", String(n)).then((x) => on && setV(x?.texte ?? ""), () => on && setV("")); return () => { on = false; }; }, [n]);
  const changer = async (texte: string) => {
    setV(texte); setEtat("");
    try { if (texte.trim()) await enregistrer("note", { id: String(n), texte, maj: Date.now() }); else await effacer("note", String(n)); setEtat("ok"); } catch { setEtat("ko"); }
  };
  if (v === undefined) return null;
  return (
    <section className="no-print panneau space-y-3 p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2"><h2>Ma note</h2><Sauvegarde etat={etat} /></div>
      <ZoneTexte label="Visible seulement sur cet appareil" value={v} onChange={changer} rows={3} max={4000} />
    </section>
  );
}

