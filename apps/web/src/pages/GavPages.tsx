import { useState, type ReactNode } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BellOff, BellRing, CalendarPlus, CircleStop, Download, Languages, Plus, Trash2, WifiOff } from "lucide-react";
import { Enregistre, pl, Prudence, quand, Vide } from "@/components/carnet";
import { ChoisirInfractions } from "@/components/choisir";
import { Etat, Retour } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { ZoneTexte } from "@/components/dictee";
import { LecteurDroits } from "@/components/droits";
import { Champ, Segments } from "@/components/formulaire";
import { Avertissement } from "@/components/gav";
import { Button } from "@/components/ui/button";
import { enregistrer, instant, lister, nouvelId, nouvelleGav, useFiche } from "@/lib/carnet";
import { exporter } from "@/lib/exports";
import { ACTIONS, active, agenda, droitsPour, droitVide, duree, echeance, enHeures, etapeSuivante, etatGav, formaterProcedure, ISSUES, maximum, MOTIFS, procedureValide, REGIMES, totaux, type Action, type Droit, type GardeAVue, type RegimeId } from "@/lib/gav";
import { autoriserNotifications, NOTIFICATIONS, useGavs, useMaintenant } from "@/lib/gavs";
import { MODELES, useDroits } from "@/lib/droits";
import { useAsync, useBase } from "@/lib/hooks";
import { activerPush, arreterPush, essayerPush, PUSH_POSSIBLE, usePush } from "@/lib/push";
import { getBase } from "@/lib/data";

type Changer = (p: Partial<GardeAVue> | ((g: GardeAVue) => Partial<GardeAVue>)) => void;
const nomGav = (g: GardeAVue) => `${g.regime === "retenue" ? "Retenue" : "Garde à vue"}, personne ${g.rang}`;

/** Alerte quand un article de loi a changé depuis la dernière relecture des règles du module. */
function LoiChangee() {
  const { data } = useAsync(getBase, []), l = data?.veille.alertes.filter((a) => a.usages.includes("outil:gav")) ?? [];
  return l.length ? <p role="alert" className="rounded-2xl bg-(--crime-fond) px-5 py-4 text-sm leading-relaxed"><strong className="font-semibold">Un texte sur la garde à vue a changé.</strong> Vérifiez les durées et les droits sur Légifrance avant de vous y fier : {l.map((a) => a.ref.replace("C.P.P:", "art. ").replace("C.J.P.M:", "CJPM ")).join(", ")}.</p> : null;
}

export function GavPage() {
  const { id } = useParams();
  return id ? <FicheGav key={id} id={id} /> : <ListeGav />;
}
function ListeGav() {
  const { data, ...etat } = useAsync(() => lister("gav"), []), navigate = useNavigate(), maintenant = useMaintenant();
  const creer = async () => { const g = await nouvelleGav(); await enregistrer("gav", g); navigate(`/gav/${g.id}`); };
  const ordre = data && [...data].sort((a, b) => Number(active(b)) - Number(active(a)) || (active(a) ? echeance(a) - echeance(b) : b.maj - a.maj));
  return (
    <div className="space-y-6">
      <Retour to="/carnet">Carnet</Retour>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1>Garde à vue</h1><div className="flex flex-wrap gap-3"><Button variant="outline" asChild><Link to="/droits"><Languages className="size-4" />Droits par langue</Link></Button><Button onClick={creer}><Plus className="size-4" />Nouvelle fiche</Button></div></div>
      <p className="max-w-prose text-muted-foreground">Une fiche par personne. L'identité n'est jamais demandée : chaque personne porte un numéro.</p>
      <LoiChangee />
      {!ordre ? <Etat {...etat} /> : ordre.length ? (
        <ul className="panneau divide-y divide-border overflow-hidden">{ordre.map((g) => { const e = g.debut ? etatGav(g, maintenant) : null, court = REGIMES[g.regime].court; return (
          <li key={g.id}><Link to={`/gav/${g.id}`} className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6">
            <span className="min-w-0 flex-1 basis-52"><span className="block font-semibold leading-snug">{nomGav(g)}</span><span className="text-sm text-muted-foreground">{[g.procedure, court, g.debut && quand(g.debut)].filter(Boolean).join(", ")}</span></span>
            {g.fin ? <span className="etiquette" data-teinte="autre">Terminée</span> : !g.lancee || !e ? <span className="etiquette" data-teinte="autre">Décompte non lancé</span> : <span className="etiquette tabular-nums" data-teinte={e.niveau === "ok" ? "c14" : "crime"}>{e.niveau === "depasse" ? "Délai dépassé" : `Reste ${enHeures(e.reste)}`}</span>}
          </Link></li>
        ); })}</ul>
      ) : <Vide>Aucune fiche. Créez-en une au début de la mesure : le décompte partira de l'heure de placement.</Vide>}
      <Avertissement />
      <Prudence />
    </div>
  );
}

const Bloc = ({ titre, cote, children }: { titre: string; cote?: ReactNode; children: ReactNode }) => <section className="panneau space-y-5 p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2>{titre}</h2>{cote}</div>{children}</section>;
const Coche = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) => <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>;

function FicheGav({ id }: { id: string }) {
  const { v, changer, etat, oublier } = useFiche("gav", id), { data: base, ...etatBase } = useBase(), { data: droits } = useDroits(), navigate = useNavigate();
  if (v === null) return <div className="space-y-4"><Retour to="/gav">Garde à vue</Retour><p>Cette fiche n'existe plus sur cet appareil</p></div>;
  if (!v || !base) return <Etat {...etatBase} loading />;
  const r = REGIMES[v.regime], retenue = v.regime === "retenue";
  const changerRegime = async (regime: RegimeId) => {
    if (v.prolongations.length && !(await demander({ titre: "Changer de régime ?", texte: "Les prolongations déjà notées seront retirées : leurs durées dépendent du régime.", action: "Changer" }))) return;
    changer({ regime, prolongations: [] });
  };
  const supprimer = async () => { if (await demander({ titre: "Supprimer cette fiche ?", texte: `${nomGav(v)} sera effacée de cet appareil${active(v) ? ", et son décompte arrêté" : ""}. Exportez-la en PDF d'abord si besoin.`, action: "Supprimer", danger: true, maintenir: true })) { await oublier(); navigate("/gav", { replace: true }); } };
  const exporterPdf = () => exporter(async () => (await import("@/lib/pdf")).pdfGav(v, (n) => base.get(n), droits?.langues.find((l) => l.code === v.langue)?.nom ?? ""));
  return (
    <div className="space-y-6">
      <Retour to="/gav">Garde à vue</Retour>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>{nomGav(v)}</h1><Enregistre etat={etat} /></div>
      <LoiChangee />
      <Decompte g={v} changer={changer} onExport={exporterPdf} />
      <Bloc titre="Mesure">
        <div className="grid gap-5 sm:grid-cols-2">
          <Champ label="Régime" aide={`${r.detail} (${r.articles}). Durée de départ : ${r.base} heures. Avec toutes les prolongations accordées : ${maximum(v.regime)} heures.`}><select className="champ" value={v.regime} onChange={(e) => void changerRegime(e.target.value as RegimeId)}>{Object.entries(REGIMES).map(([k, x]) => <option key={k} value={k}>{x.nom} : {x.base} h, prolongeable</option>)}</select></Champ>
          <Champ label="Numéro de procédure" aide={v.procedure && !procedureValide(v.procedure) ? "Forme attendue : XXXXX-XXXXX-ANNÉE" : "XXXXX-XXXXX-ANNÉE"}><input className="champ tabular-nums" value={v.procedure} placeholder="00000-00000-2026" onChange={(e) => changer({ procedure: formaterProcedure(e.target.value) })} autoComplete="off" /></Champ>
          <Champ label={retenue ? "Début de la retenue" : "Début de la garde à vue"} aide="Heure de l'interpellation, ou du début de l'audition si la personne est venue d'elle-même"><input className="champ" type="datetime-local" value={v.debut} onChange={(e) => e.target.value && changer({ debut: e.target.value })} /></Champ>
          <Champ label="Notification des droits"><input className="champ" type="datetime-local" value={v.notification} onChange={(e) => changer({ notification: e.target.value })} /></Champ>
          <Champ label="Temps déjà passé pour les mêmes faits" aide="En heures et minutes. Il se déduit de la durée (art. 63, III)"><input className="champ" type="time" value={v.deja ? `${String(Math.floor(v.deja / 60)).padStart(2, "0")}:${String(v.deja % 60).padStart(2, "0")}` : ""} onChange={(e) => { const [h, m] = e.target.value.split(":").map(Number); changer({ deja: e.target.value ? h * 60 + m : 0 }); }} /></Champ>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{r.avocat}.{v.regime.startsWith("mineur") && " Examen médical obligatoire avant 16 ans, sur demande ensuite (art. L413-8). Représentants légaux à prévenir."}</p>
        <ChoisirInfractions base={base} codes={v.natinfs} onChange={(natinfs) => changer({ natinfs })} label={v.natinfs.length ? "Ajouter une autre infraction visée" : "Infraction visée"} max={15} />
        <fieldset className="space-y-1"><legend className="mb-1 text-sm font-medium">Motifs de la mesure (art. 62-2)</legend><div className="grid gap-x-6 sm:grid-cols-2">{MOTIFS.map((m, k) => <Coche key={m} checked={v.motifs.includes(k)} onChange={(c) => changer({ motifs: c ? [...v.motifs, k].sort() : v.motifs.filter((x) => x !== k) })}>{m}</Coche>)}</div></fieldset>
      </Bloc>
      <Droits g={v} changer={changer} />
      <Prolongations g={v} changer={changer} />
      <Actions g={v} changer={changer} />
      <section className="panneau p-5 sm:p-6"><ZoneTexte label="Observations" value={v.observations} onChange={(observations) => changer({ observations })} rows={4} /></section>
      <div className="flex flex-wrap gap-3">
        <Button onClick={exporterPdf}><Download className="size-4" />Exporter la fiche en PDF</Button>
        <Button variant="danger" className="sm:ml-auto" onClick={supprimer}><Trash2 className="size-4" />Supprimer la fiche</Button>
      </div>
      <Avertissement />
    </div>
  );
}

/** Temps restant, rappels, puis fin de la mesure. */
function Decompte({ g, changer, onExport }: { g: GardeAVue; changer: Changer; onExport: () => void }) {
  const maintenant = useMaintenant(), [notif, setNotif] = useState(() => NOTIFICATIONS && Notification.permission), [finir, setFinir] = useState(false), [fin, setFin] = useState(""), [issue, setIssue] = useState(ISSUES[0]);
  const { reste, niveau, suite } = etatGav(g, maintenant), total = duree(g), passe = total * 3_600_000 - reste, teinte = niveau === "ok" ? "c14" : "crime";
  const lancer = async () => {
    changer({ lancee: Date.now() });
    if (NOTIFICATIONS && Notification.permission === "default") { await autoriserNotifications(); setNotif(Notification.permission); }
  };
  const versAgenda = () => {
    const url = URL.createObjectURL(new Blob([agenda(g)], { type: "text/calendar" }));
    Object.assign(document.createElement("a"), { href: url, download: `garde-a-vue-personne-${g.rang}.ics` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  if (g.fin) return (
    <section className="panneau flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <div><p className="text-lg font-semibold">Mesure terminée le {quand(g.fin)}</p><p className="text-muted-foreground">{[g.issue, `durée ${enHeures(new Date(g.fin).getTime() - new Date(g.debut).getTime())}`].filter(Boolean).join(", ")}</p></div>
      <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={() => changer({ fin: "", issue: "" })}>Reprendre la mesure</Button><Button onClick={onExport}><Download className="size-4" />Exporter en PDF</Button></div>
    </section>
  );
  if (!g.lancee) return (
    <section className="panneau flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <p className="min-w-0 flex-1 basis-72 leading-relaxed">Vérifiez l'heure de début et le régime ci-dessous, puis enregistrez : le décompte de {REGIMES[g.regime].base} heures s'affichera en haut de l'app.</p>
      <Button onClick={lancer} disabled={!g.debut}>Enregistrer et lancer le décompte</Button>
    </section>
  );
  return (
    <section data-teinte={teinte} className="panneau space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div><p className="text-sm text-muted-foreground">{niveau === "depasse" ? "Délai dépassé de" : "Temps restant"}</p><p className="font-titre text-5xl font-semibold tabular-nums leading-tight text-(--teinte) sm:text-6xl">{enHeures(reste)}</p></div>
        <p className="text-sm leading-relaxed sm:text-right"><span className="block font-semibold">Échéance : {quand(echeance(g))}</span><span className="text-muted-foreground">{g.prolongations.length ? `${total} heures autorisées, prolongation comprise` : `${total} heures de départ, sans prolongation`}</span></p>
      </div>
      <div role="progressbar" aria-label="Temps écoulé" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.min(100, Math.max(0, (passe / (total * 3_600_000)) * 100)))} className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full origin-left bg-(--teinte) transition-transform duration-300 motion-reduce:transition-none" style={{ transform: `scaleX(${Math.min(1, Math.max(0, passe / (total * 3_600_000)))})` }} /></div>
      {niveau !== "ok" && <p role="alert" className="rounded-2xl bg-(--teinte-fond) px-4 py-3 leading-relaxed">{suite ? <>Aucune prolongation n'est renseignée pour la suite. <a className="lien font-semibold" href="#prolongations" onClick={(e) => { e.preventDefault(); document.getElementById("prolongations")?.scrollIntoView({ block: "start" }); }}>Renseigner la prolongation</a>, ou actez la fin de la mesure.</> : "Aucune autre prolongation n'est prévue pour ce régime. Actez la fin de la mesure."}</p>}
      {finir ? (
        <form className="grid gap-4 border-t border-border pt-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); changer({ fin, issue }); setFinir(false); }}>
          <Champ label="Heure de fin"><input className="champ" type="datetime-local" required min={g.debut} value={fin} onChange={(e) => setFin(e.target.value)} /></Champ>
          <Champ label="Suite donnée"><select className="champ" value={issue} onChange={(e) => setIssue(e.target.value)}>{ISSUES.map((x) => <option key={x}>{x}</option>)}</select></Champ>
          <span className="flex gap-2"><Button type="submit">Confirmer la fin</Button><Button type="button" variant="ghost" onClick={() => setFinir(false)}>Annuler</Button></span>
        </form>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => { setFin(instant()); setFinir(true); }}><CircleStop className="size-4" />Acter la fin de la mesure</Button>
          <Button variant="outline" onClick={versAgenda}><CalendarPlus className="size-4" />Alarmes dans l'agenda</Button>
        </div>
      )}
      <Alertes notif={notif} relire={() => setNotif(Notification.permission)} />
    </section>
  );
}

/** Alertes avant l'échéance. Celles qui marchent app fermée passent par le serveur, donc seulement après accord. */
function Alertes({ notif, relire }: { notif: NotificationPermission | false; relire: () => void }) {
  const push = usePush(), gavs = useGavs(), [mot, setMot] = useState<{ ok?: string; ko?: string }>({}), [occupe, setOccupe] = useState(false);
  const faire = (f: () => Promise<unknown>, ok: string) => { setOccupe(true); setMot({}); void f().then(() => setMot({ ok }), (e: Error) => setMot({ ko: e.message })).finally(() => { setOccupe(false); relire(); }); };
  const activer = async () => {
    if (await demander({ titre: "Alertes app fermée", texte: "Important : le téléphone doit avoir du réseau pour recevoir les alertes. Sans réseau, aucune alerte n'arrive.\n\nPour vous prévenir quand l'app est fermée, un serveur doit connaître deux choses : l'adresse technique de notification de cet appareil et les heures d'alerte.\n\nNi votre compte, ni la procédure, ni la personne, ni vos notes ne sont envoyés. Chaque heure est effacée après l'alerte, et vous pouvez tout arrêter ici.", action: "Activer les alertes" })) faire(() => activerPush(gavs), "Alertes activées");
  };
  if (!NOTIFICATIONS) return <p className="text-sm leading-relaxed text-muted-foreground">Sur iPhone, installez l'app sur l'écran d'accueil pour recevoir les alertes. Sinon, ajoutez les alarmes à l'agenda.</p>;
  return (
    <div className="space-y-3 border-t border-border pt-5">
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">{notif === "denied" ? "Les notifications sont bloquées pour NAT-INF : autorisez-les dans les réglages de l'appareil." : push === "ok" ? "Alertes activées, même app fermée : à 3 heures, 1 heure et 15 minutes de la fin, puis à l'échéance." : push === "attente" ? "Les nouvelles heures d'alerte ne sont pas encore envoyées. Ouvrez l'app avec du réseau." : "Sans les alertes, vous n'êtes prévenu que si l'app reste ouverte ou en arrière-plan."}</p>
      {PUSH_POSSIBLE && notif !== "denied" && <p className="flex max-w-prose gap-3 rounded-2xl bg-(--c5-fond) px-4 py-3 text-sm leading-relaxed"><WifiOff className="mt-0.5 size-4 shrink-0" /><span><strong className="font-semibold">Important : le téléphone doit avoir du réseau.</strong> Sans réseau, aucune alerte n'arrive app fermée. Ajoutez aussi les alarmes à l'agenda : elles sonnent sans réseau.</span></p>}
      {notif !== "denied" && <div className="flex flex-wrap items-center gap-3">
        {push === "non" ? (PUSH_POSSIBLE ? <Button variant="outline" size="sm" disabled={occupe} onClick={() => void activer()}><BellRing className="size-4" />Activer les alertes app fermée</Button>
          : notif === "default" && <Button variant="outline" size="sm" onClick={() => void autoriserNotifications().then(relire)}><BellRing className="size-4" />Activer les notifications</Button>)
          : <><Button variant="outline" size="sm" disabled={occupe} onClick={() => faire(() => essayerPush(gavs), "Fermez l'app : l'alerte d'essai arrive dans une à deux minutes")}><BellRing className="size-4" />Essayer</Button><Button variant="ghost" size="sm" disabled={occupe} onClick={() => faire(arreterPush, "Alertes arrêtées")}><BellOff className="size-4" />Arrêter</Button></>}
      </div>}
      {(mot.ok || mot.ko) && <p role={mot.ko ? "alert" : "status"} className={`text-sm ${mot.ko ? "text-erreur" : "text-muted-foreground"}`}>{mot.ko ?? mot.ok}</p>}
    </div>
  );
}

function Droits({ g, changer }: { g: GardeAVue; changer: Changer }) {
  const [lire, setLire] = useState(false), liste = droitsPour(g.regime), notifies = liste.filter((d) => g.droits[d.id]?.notifie).length;
  const poser = (k: string, p: Partial<Droit>) => changer((x) => ({ droits: { ...x.droits, [k]: { ...droitVide(), ...x.droits[k], ...p } } }));
  const tous = () => changer((x) => ({ droits: { ...x.droits, ...Object.fromEntries(liste.filter((d) => d.pour !== "etranger" || x.langue).map((d) => [d.id, { ...droitVide(), ...x.droits[d.id], notifie: true }])) }, notification: x.notification || instant() }));
  return (
    <Bloc titre="Droits" cote={<span className="text-sm text-muted-foreground">{notifies} sur {liste.length} notifiés</span>}>
      <div className="flex flex-wrap gap-3">
        <Button variant={lire ? "default" : "outline"} aria-expanded={lire} onClick={() => setLire(!lire)}><Languages className="size-4" />{lire ? "Refermer la lecture" : "Lire les droits dans sa langue"}</Button>
        <Button variant="outline" onClick={tous}>Tout cocher comme notifié</Button>
      </div>
      <div className={lire ? "grid gap-6 xl:grid-cols-2" : ""}>
        {lire && <div className="xl:sticky xl:top-24 xl:self-start"><LecteurDroits type={g.regime} langue={g.langue || "fr"} onLangue={(langue) => changer({ langue: langue === "fr" ? "" : langue })} /></div>}
        <ul className="divide-y divide-border self-start rounded-2xl border border-border">
          {liste.map((d) => { const x = g.droits[d.id] ?? droitVide(); return (
            <li key={d.id} className="space-y-3 px-4 py-3.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <label className="flex min-h-11 min-w-0 flex-1 basis-60 cursor-pointer items-center gap-3"><input type="checkbox" className="size-5 shrink-0 accent-primary" checked={x.notifie} onChange={(e) => poser(d.id, { notifie: e.target.checked })} /><span><span className="block font-medium leading-snug">{d.nom}</span><span className="text-sm leading-snug text-muted-foreground">{d.aide} ({d.article})</span></span></label>
                {!d.info && <div role="group" aria-label={`${d.nom} : réponse`} className="flex gap-2">{([["oui", "Demandé"], ["non", "Non"]] as const).map(([k, n]) => <button key={k} type="button" className="pilule" data-teinte={k === "oui" ? "c14" : "autre"} aria-pressed={x.demande === k} onClick={() => poser(d.id, x.demande === k ? { demande: "", heure: "" } : { demande: k, notifie: true, heure: k === "oui" ? x.heure || instant() : "" })}>{n}</button>)}</div>}
              </div>
              {x.demande === "oui" && <div className="grid gap-3 sm:grid-cols-2"><Champ label="Demandé le" aide={d.delai && x.heure ? `${d.id === "avocat" ? "Sans avocat à cette heure, bâtonnier à saisir" : "À faire au plus tard"} : ${quand(new Date(x.heure).getTime() + d.delai * 3_600_000)}` : undefined}><input className="champ" type="datetime-local" value={x.heure} onChange={(e) => poser(d.id, { heure: e.target.value })} /></Champ><Champ label="Suite donnée" aide="Sans nom"><input className="champ" value={x.suite} maxLength={200} onChange={(e) => poser(d.id, { suite: e.target.value })} autoComplete="off" /></Champ></div>}
            </li>
          ); })}
        </ul>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Champ label="Interprète" aide="Présent, par téléphone ou visioconférence, sans nom"><input className="champ" value={g.interprete} maxLength={80} onChange={(e) => changer({ interprete: e.target.value })} autoComplete="off" /></Champ>
        <div className="space-y-2 text-sm font-medium"><span>Émargement de la personne</span><Segments label="Émargement" value={g.emargement} onChange={(emargement) => changer({ emargement })} options={[["", "À faire"], ["signe", "Signé"], ["refus", "Refus"]]} /></div>
      </div>
    </Bloc>
  );
}

function Prolongations({ g, changer }: { g: GardeAVue; changer: Changer }) {
  const e = etapeSuivante(g), max = e ? Math.max(...e.heures) : 0;
  const [accordee, setAccordee] = useState(false), [h, setH] = useState<number>(), [le, setLe] = useState(""), [autorite, setAutorite] = useState("");
  const heures = h ?? e?.heures[0] ?? 0, reste = echeance(g) - Date.now();
  const ajouter = () => { changer((x) => ({ prolongations: [...x.prolongations, { id: nouvelId(), heures, le, autorite: autorite || e!.autorite }] })); setAccordee(false); setH(undefined); setAutorite(""); };
  return (
    <div id="prolongations" className="scroll-mt-28"><Bloc titre="Prolongations" cote={<span className="text-sm text-muted-foreground">{maximum(g.regime)} heures au plus, si toutes sont accordées</span>}>
      {g.prolongations.length > 0 && <ol className="divide-y divide-border rounded-2xl border border-border">{g.prolongations.map((p, k) => (
        <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3"><span className="font-semibold tabular-nums">{k + 1}. {p.heures} heures</span><span className="min-w-0 flex-1 basis-52 text-sm text-muted-foreground">{[p.autorite, p.le && `décision du ${quand(p.le)}`].filter(Boolean).join(", ")}</span>
          {k === g.prolongations.length - 1 && !g.fin && <Button size="sm" variant="danger" onClick={async () => { if (await demander({ titre: "Retirer cette prolongation ?", texte: `Le décompte perdra ${p.heures} heures.`, action: "Retirer", danger: true })) changer((x) => ({ prolongations: x.prolongations.slice(0, -1) })); }}>Retirer</Button>}</li>
      ))}</ol>}
      {g.fin ? null : e ? <>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground"><span className="block font-medium text-foreground">Prochaine prolongation : {e.heures.join(" ou ")} heures</span>{e.condition}. {e.obligations}.</p>
        <Coche checked={accordee} onChange={(c) => { setAccordee(c); if (c) setLe(instant()); }}><span className="font-medium">Prolongation accordée par le magistrat</span></Coche>
        {accordee && (
          <form className="space-y-5 rounded-2xl bg-muted/50 p-4 motion-safe:animate-entree sm:p-5" onSubmit={(x) => { x.preventDefault(); ajouter(); }}>
            <div className="grid gap-5 sm:grid-cols-3">
              <Champ label="Durée en heures" aide={e.heures.length > 1 ? "24, ou 48 en une seule fois" : `${max} au plus`}><input className="champ" type="number" required min={1} max={max} value={heures || ""} onChange={(x) => setH(x.target.valueAsNumber || 0)} /></Champ>
              <Champ label="Décision du"><input className="champ" type="datetime-local" required value={le} onChange={(x) => setLe(x.target.value)} /></Champ>
              <Champ label="Magistrat" aide="Sa fonction, sans nom"><input className="champ" value={autorite || e.autorite} maxLength={80} onChange={(x) => setAutorite(x.target.value)} /></Champ>
            </div>
            {reste > 0 && heures > 0 && <p className="tabular-nums">Il reste {enHeures(reste)}. Avec {heures} heures de plus : <strong className="font-semibold">{enHeures(reste + heures * 3_600_000)}</strong>, jusqu'au {quand(echeance(g) + heures * 3_600_000)}.</p>}
            <Button type="submit">Enregistrer la prolongation</Button>
          </form>
        )}
      </> : <p className="text-sm text-muted-foreground">Durée maximale du régime atteinte : plus aucune prolongation possible.</p>}
    </Bloc></div>
  );
}

function Actions({ g, changer }: { g: GardeAVue; changer: Changer }) {
  const [libre, setLibre] = useState("");
  const ajouter = (quoi: string) => changer((x) => ({ actions: [...x.actions, { id: nouvelId(), quoi, debut: instant(), fin: "", note: "" }] }));
  const modifier = (id: string, p: Partial<Action>) => changer((x) => ({ actions: x.actions.map((a) => (a.id === id ? { ...a, ...p } : a)) }));
  const cumul = totaux(g);
  return (
    <Bloc titre="Déroulement" cote={g.actions.length ? <span className="text-sm text-muted-foreground">{pl(g.actions.length, "action")}</span> : undefined}>
      <div className="flex flex-wrap gap-2">{ACTIONS.map((a) => <button key={a} type="button" className="pilule" onClick={() => ajouter(a)}><Plus className="size-3.5" />{a}</button>)}</div>
      <form className="flex max-w-xl flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); if (libre.trim()) { ajouter(libre.trim()); setLibre(""); } }}>
        <div className="min-w-48 flex-1"><Champ label="Autre action"><input className="champ" value={libre} maxLength={60} onChange={(e) => setLibre(e.target.value)} autoComplete="off" /></Champ></div>
        <Button type="submit" variant="outline" disabled={!libre.trim()}>Ajouter</Button>
      </form>
      {g.actions.length > 0 && <ol className="divide-y divide-border rounded-2xl border border-border">{[...g.actions].reverse().map((a) => (
        <li key={a.id} className="space-y-3 px-4 py-4">
          <div className="flex flex-wrap items-center gap-3"><span className="min-w-0 flex-1 font-semibold">{a.quoi}</span>
            {!a.fin && <Button size="sm" variant="outline" onClick={() => modifier(a.id, { fin: instant() })}>Terminer maintenant</Button>}
            <Button size="icon" variant="danger" className="size-10" aria-label={`Supprimer : ${a.quoi}`} onClick={() => changer((x) => ({ actions: x.actions.filter((y) => y.id !== a.id) }))}><Trash2 className="size-4" /></Button></div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.5fr]">
            <Champ label="Début"><input className="champ" type="datetime-local" value={a.debut} onChange={(e) => modifier(a.id, { debut: e.target.value })} /></Champ>
            <Champ label="Fin"><input className="champ" type="datetime-local" min={a.debut} value={a.fin} onChange={(e) => modifier(a.id, { fin: e.target.value })} /></Champ>
            <div className="sm:max-lg:col-span-2"><Champ label="Précision"><input className="champ" value={a.note} maxLength={300} placeholder={a.quoi === "Repas" ? "Pris ou refusé" : undefined} onChange={(e) => modifier(a.id, { note: e.target.value })} autoComplete="off" /></Champ></div>
          </div>
        </li>
      ))}</ol>}
      {cumul.length > 0 && <p className="text-sm">Durées cumulées. {cumul.join(", ")}</p>}
    </Bloc>
  );
}

/** Tous les formulaires officiels, à lire hors d'une fiche. */
export function DroitsPage() {
  const [p, setP] = useSearchParams(), type = MODELES[p.get("mesure") ?? ""] ? p.get("mesure")! : "commun";
  const poser = (k: string, v: string) => setP((x) => { x.set(k, v); return x; }, { replace: true });
  return (
    <div className="space-y-6">
      <Retour to="/gav">Garde à vue</Retour>
      <div className="space-y-2"><h1>Droits par langue</h1><p className="max-w-prose text-muted-foreground">Les déclarations officielles des droits, à lire à la personne dans la langue qu'elle comprend.</p></div>
      <LoiChangee />
      <LecteurDroits type={type} onType={(t) => poser("mesure", t)} langue={p.get("langue") ?? "fr"} onLangue={(l) => poser("langue", l)} />
    </div>
  );
}
