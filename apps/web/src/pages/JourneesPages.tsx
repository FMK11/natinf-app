import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Download, Plus, Timer, Trash2 } from "lucide-react";
import { Cloture, Enregistre, EtatJournee, jourLong, pl, Prudence, Vide } from "@/components/carnet";
import { ChoisirInfractions } from "@/components/choisir";
import { Cartouche, Etat, Retour } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { ZoneTexte } from "@/components/dictee";
import { Champ } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import { enregistrer, jourLocal, lister, nouveauDossier, nouvelleAstreinte, nouvelleFiche, nouvelleGav, nouvelleIntervention, useFiche, type Fiche, type Intervention } from "@/lib/carnet";
import { dateFr, type Base, type Infraction } from "@/lib/data";
import { exporter } from "@/lib/exports";
import { useAsync, useBase } from "@/lib/hooks";
import { jourDe, statut, type Journee } from "@/lib/journee";
import { resumer } from "@/lib/resume";

type Jour = Journee & { id: string; service: string };

/** Liste des journées et création d'une nouvelle, commune aux dossiers et aux notes. */
function Journees<T extends Jour>({ titre, intro, lire, creer, chemin, nombre, nom, vide }: { titre: string; intro: string; lire: () => Promise<T[]>; creer: (date: string, debut: string) => Promise<string>; chemin: string; nombre: (x: T) => string; nom: (x: T) => string; vide: string }) {
  const { data, ...etat } = useAsync(async () => (await lire()).sort((a, b) => (a.date < b.date ? 1 : -1)), []);
  const [date, setDate] = useState(jourLocal), [heure, setHeure] = useState<string>(), navigate = useNavigate();
  const debut = heure ?? data?.find((x) => x.debut)?.debut ?? "08:00", deja = data?.find((x) => x.date === date);
  return (
    <div className="space-y-6">
      <Retour to="/carnet">Carnet</Retour>
      <div className="space-y-2"><h1>{titre}</h1><p className="max-w-prose text-muted-foreground">{intro}</p></div>
      <form className="panneau flex flex-wrap items-end gap-4 p-5 sm:p-6" onSubmit={(e) => { e.preventDefault(); if (deja) navigate(`${chemin}/${deja.id}`); else void creer(date, debut).then((id) => navigate(`${chemin}/${id}`)); }}>
        <div className="min-w-40 flex-1"><Champ label="Jour d'astreinte"><input className="champ" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></Champ></div>
        <div className="min-w-32 flex-1"><Champ label="Début des 24 heures"><input className="champ" type="time" required value={debut} onChange={(e) => setHeure(e.target.value)} disabled={Boolean(deja)} /></Champ></div>
        <Button type="submit" className="max-sm:w-full"><Plus className="size-4" />{deja ? "Ouvrir la journée" : "Créer la journée"}</Button>
      </form>
      {!data ? <Etat {...etat} /> : data.length ? (
        <ul className="panneau divide-y divide-border overflow-hidden">{data.map((x) => (
          <li key={x.id}><Link to={`${chemin}/${x.id}`} className="flex min-h-16 items-center gap-4 px-5 py-3 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6">
            <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug">{nom(x)}</span><span className="text-sm text-muted-foreground">{nombre(x)}</span></span><EtatJournee j={x} />
          </Link></li>
        ))}</ul>
      ) : <Vide>{vide}</Vide>}
      <Prudence />
    </div>
  );
}

const Introuvable = ({ to, children }: { to: string; children: string }) => <div className="space-y-4"><Retour to={to}>{children}</Retour><p>Cette journée n'existe plus sur cet appareil</p></div>;

/** Éléments repliables d'une journée. Le contenu se fige quand la journée est verrouillée. */
function Repliable({ k, titre, heures, ouverte, onOuvrir, fige, children }: { k: number; titre: string; heures: string; ouverte: boolean; onOuvrir: (o: boolean) => void; fige: boolean; children: ReactNode }) {
  return (
    <li><details className="panneau repli overflow-hidden" open={ouverte} onToggle={(e) => { if (e.currentTarget.open !== ouverte) onOuvrir(e.currentTarget.open); }}>
      <summary className="flex min-h-14 items-center gap-4 px-5 py-3 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6"><span className="font-semibold">{k + 1}. {titre || "Intervention"}</span><span className="ml-auto shrink-0 text-sm tabular-nums text-muted-foreground">{heures}</span></summary>
      <fieldset disabled={fige} className="min-w-0 space-y-6 border-t border-border p-5 sm:p-6">{children}</fieldset>
    </details></li>
  );
}
const heures = (x: { debut: string; fin: string }) => [x.debut, x.fin].filter(Boolean).join(" à ");
const effacable = (vide: boolean) => (vide ? Promise.resolve(true) : demander({ titre: "Supprimer cette intervention ?", texte: "Elle sera effacée de cet appareil.", action: "Supprimer", danger: true, maintenir: true }));
const supprimable = (j: Journee, n: number) => demander({ titre: "Supprimer cette journée ?", texte: `${jourLong(j.date)} et ses ${pl(n, "intervention")} seront effacés de cet appareil. Les PDF déjà exportés restent dans votre dossier.`, action: "Supprimer", danger: true, maintenir: true });

export function DossiersPage() {
  const { id } = useParams();
  if (id) return <DossierPage key={id} id={id} />;
  return <Journees titre="Dossiers d'intervention" chemin="/dossiers" lire={() => lister("dossier")} intro="Un dossier par journée d'astreinte, une fiche par intervention, et un seul PDF à la fin." nom={(d) => (d.titre ? `${d.titre}, ${dateFr(d.date)}` : d.date ? jourLong(d.date) : "Sans date")} nombre={(d) => pl(d.fiches.length, "fiche")} vide="Aucun dossier. Choisissez le jour d'astreinte pour créer le premier." creer={async (date, debut) => { const d = nouveauDossier(date, debut); await enregistrer("dossier", d); return d.id; }} />;
}

function DossierPage({ id }: { id: string }) {
  const { v, changer, etat, oublier } = useFiche("dossier", id), { data: base, ...etatBase } = useBase(), navigate = useNavigate();
  const [ouverte, setOuverte] = useState<string>();
  useEffect(() => { if (v && ouverte === undefined) setOuverte(v.fiches.at(-1)?.id ?? ""); }, [v, ouverte]);
  if (v === null) return <Introuvable to="/dossiers">Dossiers</Introuvable>;
  if (!v || !base) return <Etat {...etatBase} loading />;
  const fige = statut(v) === "verrouillee";
  const modifier = (x: string, p: Partial<Fiche>) => changer((d) => ({ fiches: d.fiches.map((f) => (f.id === x ? { ...f, ...p } : f)) }));
  const ajouter = () => { const f = nouvelleFiche(); changer((d) => ({ fiches: [...d.fiches, f] })); setOuverte(f.id); };
  const retirer = async (f: Fiche) => { if (await effacable(!f.titre && !f.faits && !f.lieu && !f.natinfs.length)) changer((d) => ({ fiches: d.fiches.filter((x) => x.id !== f.id) })); };
  const garder = async (f: Fiche) => { const g = await nouvelleGav(f.natinfs); await enregistrer("gav", g); navigate(`/gav/${g.id}`); };
  const exporterPdf = () => exporter(async () => (await import("@/lib/pdf")).pdfDossier(v, await Promise.all(v.fiches.map((f) => Promise.all(f.natinfs.map((n) => base.get(n)).filter((x): x is Infraction => !!x).map((x) => resumer(x, jourDe(v, f.debut) || undefined)))))));
  return (
    <div className="space-y-6">
      <Retour to="/dossiers">Dossiers</Retour>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>{v.date ? jourLong(v.date) : "Dossier sans date"}</h1><Enregistre etat={etat} /></div>
      <Cloture id={id} genre="dossier" j={v} changer={changer} />
      <fieldset disabled={fige} className="panneau grid min-w-0 gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <Champ label="Jour d'astreinte"><input className="champ" type="date" value={v.date} onChange={(e) => e.target.value && changer({ date: e.target.value })} /></Champ>
        <Champ label="Début des 24 heures"><input className="champ" type="time" value={v.debut} onChange={(e) => changer({ debut: e.target.value })} /></Champ>
        <Champ label="Titre (facultatif)"><input className="champ" value={v.titre} maxLength={80} onChange={(e) => changer({ titre: e.target.value })} autoComplete="off" /></Champ>
        <Champ label="Service ou équipe (facultatif)"><input className="champ" value={v.service} maxLength={80} onChange={(e) => changer({ service: e.target.value })} autoComplete="off" /></Champ>
      </fieldset>
      <h2>Fiches d'intervention</h2>
      <ol className="space-y-4">{v.fiches.map((f, k) => (
        <Repliable key={f.id} k={k} titre={f.titre} heures={heures(f)} ouverte={ouverte === f.id} onOuvrir={(o) => setOuverte((a) => (o ? f.id : a === f.id ? "" : a))} fige={fige}>
          <FicheIntervention f={f} jour={jourDe(v, f.debut)} base={base} changer={(p) => modifier(f.id, p)} onGav={() => garder(f)} />
          <Button size="sm" variant="danger" onClick={() => retirer(f)}><Trash2 className="size-4" />Supprimer la fiche</Button>
        </Repliable>
      ))}</ol>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" disabled={fige} onClick={ajouter}><Plus className="size-4" />Ajouter une fiche d'intervention</Button>
        <Button disabled={!v.fiches.length} onClick={exporterPdf}><Download className="size-4" />Exporter le dossier en PDF</Button>
        <Button variant="danger" className="sm:ml-auto" onClick={async () => { if (await supprimable(v, v.fiches.length)) { await oublier(); navigate("/dossiers", { replace: true }); } }}><Trash2 className="size-4" />Supprimer le dossier</Button>
      </div>
    </div>
  );
}

function FicheIntervention({ f, jour, base, changer, onGav }: { f: Fiche; jour: string; base: Base; changer: (p: Partial<Fiche>) => void; onGav: () => void }) {
  const fiches = f.natinfs.map((n) => base.get(n)).filter((x): x is Infraction => !!x);
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Champ label="Objet"><input className="champ" value={f.titre} maxLength={80} placeholder="Contrôle routier, différend, accident" onChange={(e) => changer({ titre: e.target.value })} autoComplete="off" /></Champ>
        <Champ label="Lieu"><input className="champ" value={f.lieu} maxLength={160} onChange={(e) => changer({ lieu: e.target.value })} autoComplete="off" /></Champ>
        <Champ label="Début" aide={jour ? `Faits du ${dateFr(jour)} : cette date fixe la peine et la prescription` : undefined}><input className="champ" type="time" value={f.debut} onChange={(e) => changer({ debut: e.target.value })} /></Champ>
        <Champ label="Fin"><input className="champ" type="time" value={f.fin} onChange={(e) => changer({ fin: e.target.value })} /></Champ>
      </div>
      <ZoneTexte label="Faits" value={f.faits} onChange={(faits) => changer({ faits })} rows={6} />
      <ChoisirInfractions base={base} codes={f.natinfs} onChange={(natinfs) => changer({ natinfs })} label="Infractions" />
      {fiches.length > 0 && <Synthese fiches={fiches} jour={jour} />}
      <ZoneTexte label="Observations" value={f.observations} onChange={(observations) => changer({ observations })} rows={3} />
      {f.gav && <p className="text-sm text-muted-foreground">Garde à vue notée à partir du {new Date(f.gav).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}</p>}
      <Button size="sm" variant="outline" onClick={onGav}><Timer className="size-4" />Ouvrir une fiche garde à vue</Button>
    </>
  );
}

function Synthese({ fiches, jour }: { fiches: Infraction[]; jour: string }) {
  const { data, ...etat } = useAsync(() => Promise.all(fiches.map((f) => resumer(f, jour || undefined))), [fiches.map((f) => f.natinf).join(), jour]);
  if (!data) return <Etat {...etat} />;
  return (
    <section className="space-y-3">
      <h3 className="font-semibold">Peines, délais et mesures</h3>
      <ul className="divide-y divide-border rounded-2xl border border-border">
        {data.map((r) => (
          <li key={r.i.natinf} className="space-y-3 px-4 py-4">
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
  if (id) return <AstreintePage key={id} id={id} />;
  return <Journees titre="Notes d'astreinte" chemin="/astreintes" lire={() => lister("astreinte")} intro="Des notes rapides, intervention par intervention. Pour les peines, les délais et les mesures, préférez un dossier." nom={(a) => jourLong(a.date)} nombre={(a) => pl(a.interventions.length, "intervention")} vide="Aucune journée. Choisissez une date pour commencer." creer={async (date, debut) => { const a = nouvelleAstreinte(date, debut); await enregistrer("astreinte", a); return a.id; }} />;
}

function AstreintePage({ id }: { id: string }) {
  const { v, changer, etat, oublier } = useFiche("astreinte", id), { data: base, ...etatBase } = useBase(), navigate = useNavigate();
  const [ouverte, setOuverte] = useState<string>();
  useEffect(() => { if (v && ouverte === undefined) setOuverte(v.interventions.at(-1)?.id ?? ""); }, [v, ouverte]);
  if (v === null) return <Introuvable to="/astreintes">Astreintes</Introuvable>;
  if (!v || !base) return <Etat {...etatBase} loading />;
  const fige = statut(v) === "verrouillee";
  const modifier = (x: string, p: Partial<Intervention>) => changer((a) => ({ interventions: a.interventions.map((i) => (i.id === x ? { ...i, ...p } : i)) }));
  const ajouter = () => { const i = nouvelleIntervention(); changer((a) => ({ interventions: [...a.interventions, i] })); setOuverte(i.id); };
  const retirer = async (i: Intervention) => { if (await effacable(!i.objet && !i.texte && !i.lieu)) changer((a) => ({ interventions: a.interventions.filter((x) => x.id !== i.id) })); };
  return (
    <div className="space-y-6">
      <Retour to="/astreintes">Astreintes</Retour>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>{jourLong(v.date)}</h1><Enregistre etat={etat} /></div>
      <Cloture id={id} genre="astreinte" j={v} changer={changer} />
      <fieldset disabled={fige} className="grid max-w-2xl min-w-0 gap-5 sm:grid-cols-2">
        <Champ label="Service ou équipe (facultatif)"><input className="champ" value={v.service} maxLength={80} onChange={(e) => changer({ service: e.target.value })} autoComplete="off" /></Champ>
        <Champ label="Début des 24 heures"><input className="champ" type="time" value={v.debut} onChange={(e) => changer({ debut: e.target.value })} /></Champ>
      </fieldset>
      <ol className="space-y-4">{v.interventions.map((i, k) => (
        <Repliable key={i.id} k={k} titre={i.objet} heures={heures(i)} ouverte={ouverte === i.id} onOuvrir={(o) => setOuverte((a) => (o ? i.id : a === i.id ? "" : a))} fige={fige}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Champ label="Objet"><input className="champ" value={i.objet} maxLength={80} placeholder="Tapage, accident, contrôle" onChange={(e) => modifier(i.id, { objet: e.target.value })} autoComplete="off" /></Champ>
            <Champ label="Lieu"><input className="champ" value={i.lieu} maxLength={160} onChange={(e) => modifier(i.id, { lieu: e.target.value })} autoComplete="off" /></Champ>
            <Champ label="Début"><input className="champ" type="time" value={i.debut} onChange={(e) => modifier(i.id, { debut: e.target.value })} /></Champ>
            <Champ label="Fin"><input className="champ" type="time" value={i.fin} onChange={(e) => modifier(i.id, { fin: e.target.value })} /></Champ>
          </div>
          <ZoneTexte label="Notes" value={i.texte} onChange={(texte) => modifier(i.id, { texte })} rows={6} />
          <ChoisirInfractions base={base} codes={i.natinfs} onChange={(natinfs) => modifier(i.id, { natinfs })} label="Infractions relevées (facultatif)" max={20} />
          <Button size="sm" variant="danger" onClick={() => retirer(i)}><Trash2 className="size-4" />Supprimer l'intervention</Button>
        </Repliable>
      ))}</ol>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" disabled={fige} onClick={ajouter}><Plus className="size-4" />Ajouter une intervention</Button>
        <Button disabled={!v.interventions.length} onClick={() => exporter(async () => (await import("@/lib/pdf")).pdfAstreinte(v, (n) => base.get(n)))}><Download className="size-4" />Exporter la journée en PDF</Button>
        <Button variant="danger" className="sm:ml-auto" onClick={async () => { if (await supprimable(v, v.interventions.length)) { await oublier(); navigate("/astreintes", { replace: true }); } }}><Trash2 className="size-4" />Supprimer la journée</Button>
      </div>
    </div>
  );
}
