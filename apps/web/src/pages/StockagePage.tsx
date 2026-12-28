import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FolderCog, Trash2 } from "lucide-react";
import { Etat, Retour } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { Button } from "@/components/ui/button";
import { effacer, lister, type Genre } from "@/lib/carnet";
import { dateFr } from "@/lib/data";
import { active } from "@/lib/gav";
import { choisirDossier, DOSSIER_POSSIBLE, lireExports, nomDuDossier, supprimerExports } from "@/lib/exports";
import { useAsync } from "@/lib/hooks";
import { ADRESSE } from "@/lib/installation";
import { aSauver, restaurer, sauvegarder } from "@/lib/sauvegarde";
import { ancienne, LOTS, mesurer, octets, poids, vider, type Lot } from "@/lib/stockage";

interface Element { cle: string; genre: Genre; id: string; nom: string; detail: string; octets: number; vieux?: boolean }
async function carnet(): Promise<Element[]> {
  const [a, d, n, g] = await Promise.all([lister("astreinte"), lister("dossier"), lister("note"), lister("gav")]);
  return [
    ...a.map((x) => ({ cle: `a${x.id}`, genre: "astreinte" as const, id: x.id, nom: `Astreinte du ${dateFr(x.date)}`, detail: `${x.interventions.length} intervention${x.interventions.length > 1 ? "s" : ""}`, octets: poids(x), vieux: ancienne(x.date) })),
    ...d.map((x) => ({ cle: `d${x.id}`, genre: "dossier" as const, id: x.id, nom: x.date ? `Dossier du ${dateFr(x.date)}` : "Dossier sans date", detail: `${x.fiches.length} fiche${x.fiches.length > 1 ? "s" : ""}${x.titre ? `, ${x.titre}` : ""}`, octets: poids(x), vieux: Boolean(x.date) && ancienne(x.date) })),
    // Une mesure en cours ne se propose pas à la suppression
    ...g.filter((x) => !active(x)).map((x) => ({ cle: `g${x.id}`, genre: "gav" as const, id: x.id, nom: `Garde à vue, personne ${x.rang}`, detail: [x.procedure, x.debut && dateFr(x.debut)].filter(Boolean).join(", ") || "Non lancée", octets: poids(x), vieux: Boolean(x.fin) && ancienne(x.fin.slice(0, 10)) })),
    ...n.map((x) => ({ cle: `n${x.id}`, genre: "note" as const, id: x.id, nom: `Note sur le NATINF ${x.id}`, detail: `Modifiée le ${dateFr(new Date(x.maj).toISOString())}`, octets: poids(x) })),
  ];
}

export function StockagePage() {
  const m = useAsync(mesurer, []), c = useAsync(carnet, []);
  const [lots, setLots] = useState<Lot[]>([]), [choisis, setChoisis] = useState<string[]>([]), [occupe, setOccupe] = useState(false), [fait, setFait] = useState("");
  const basculer = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
  const aSupprimer = c.data?.filter((x) => choisis.includes(x.cle)) ?? [], vieux = c.data?.filter((x) => x.vieux) ?? [];
  const gain = lots.reduce((s, l) => s + (m.data?.lots[l] ?? 0), 0) + aSupprimer.reduce((s, x) => s + x.octets, 0);
  const purger = async () => {
    const noms = [...lots.map((l) => LOTS.find((x) => x.id === l)!.nom), ...aSupprimer.map((x) => x.nom)];
    if (!(await demander({ titre: `Libérer ${octets(gain)} ?`, texte: `${noms.slice(0, 8).map((n) => `• ${n}`).join("\n")}${noms.length > 8 ? `\n• et ${noms.length - 8} autres` : ""}${aSupprimer.length ? "\n\nLes notes et dossiers supprimés ne pourront pas être récupérés. Exportez-les d'abord si besoin." : ""}`, action: "Supprimer", danger: aSupprimer.length > 0 }))) return;
    setOccupe(true);
    try { for (const l of lots) await vider(l); for (const x of aSupprimer) await effacer(x.genre, x.id); setFait(`${octets(gain)} libérés`); setLots([]); setChoisis([]); }
    catch (e) { setFait((e as Error).message); }
    setOccupe(false); m.reload(); c.reload();
  };
  const ligne = (coche: boolean, change: () => void, nom: string, detail: string, taille: number, inactif = false) => (
    <label className={`flex min-h-16 items-center gap-4 px-5 py-3 sm:px-6 ${inactif ? "opacity-55" : "cursor-pointer hover:bg-muted/60"}`}>
      <input type="checkbox" className="size-5 shrink-0 accent-primary" checked={coche} disabled={inactif} onChange={change} />
      <span className="min-w-0 flex-1"><span className="block font-medium">{nom}</span><span className="block text-sm text-muted-foreground">{detail}</span></span>
      <span className="shrink-0 tabular-nums">{taille ? octets(taille) : "Vide"}</span>
    </label>
  );
  return (
    <div className="space-y-8 pb-20">
      <div className="space-y-4"><Retour to="/carnet">Carnet</Retour><h1>Espace de stockage</h1>
        <p className="max-w-prose text-muted-foreground">{m.data?.total ? `NAT-INF occupe ${octets(m.data.total)} sur cet appareil${m.data.quota ? `, sur ${octets(m.data.quota)} permis par le navigateur` : ""}. ` : ""}Cochez ce que vous voulez supprimer. Vos listes ne sont jamais touchées.</p></div>
      {!m.data ? <Etat {...m} /> : (
        <section className="space-y-3"><h2>Téléchargements</h2>
          <ul className="panneau divide-y divide-border overflow-hidden">{LOTS.map((l) => <li key={l.id}>{ligne(lots.includes(l.id), () => setLots(basculer(lots, l.id)), l.nom, l.detail, m.data!.lots[l.id], !m.data!.lots[l.id])}</li>)}</ul>
        </section>
      )}
      {c.data && c.data.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2>Vos notes et dossiers</h2>{vieux.length > 0 && <Button size="sm" variant="outline" onClick={() => setChoisis([...new Set([...choisis, ...vieux.map((x) => x.cle)])])}>Cocher les plus de 6 mois ({vieux.length})</Button>}</div>
          <ul className="panneau divide-y divide-border overflow-hidden">{c.data.map((x) => <li key={x.cle}>{ligne(choisis.includes(x.cle), () => setChoisis(basculer(choisis, x.cle)), x.nom, x.detail, x.octets)}</li>)}</ul>
        </section>
      )}
      <Exports />
      <Sauvegarde onFin={c.reload} />
      <p role="status" className="text-sm font-medium text-ok">{fait}</p>
      {(lots.length > 0 || choisis.length > 0) && (
        <div className="verre sticky bottom-24 z-[1] flex items-center justify-between gap-3 rounded-full py-2 pl-5 pr-2 md:bottom-4"><span className="tabular-nums">{octets(gain)} à libérer</span><Button size="sm" disabled={occupe} onClick={purger}><Trash2 className="size-4" />{occupe ? "Suppression" : "Supprimer la sélection"}</Button></div>
      )}
    </div>
  );
}

/** Réinstaller, sur iPhone surtout, efface les données de l'app : le fichier permet de les remettre. */
function Sauvegarde({ onFin }: { onFin: () => void }) {
  const [message, setMessage] = useState<{ ok?: string; ko?: string }>({}), params = useSearchParams()[0], reinstaller = params.has("reinstaller"), viser = reinstaller || params.has("restaurer");
  const { data: dossier } = useAsync(nomDuDossier, []);
  const boite = useRef<HTMLElement>(null);
  useEffect(() => { if (viser) setTimeout(() => boite.current?.scrollIntoView({ block: "start" }), 600); }, [viser]);
  const { data: quoi } = useAsync(aSauver, []);
  const sauver = () => sauvegarder().then((fait) => setMessage(fait ? { ok: "Sauvegarde créée. Vérifiez qu'elle est bien dans vos fichiers." } : {}), (e: Error) => setMessage(e.name === "AbortError" ? {} : { ko: e.message }));
  const reprendre = async (f?: File) => { if (!f) return; try { setMessage({ ok: await restaurer(await f.text()) }); onFin(); } catch (e) { setMessage({ ko: (e as Error).message }); } };
  return (
    <section ref={boite} className="scroll-mt-28 space-y-3">
      <h2>{reinstaller ? "Réinstaller sans rien perdre" : "Sauvegarde"}</h2>
      <div className="panneau space-y-4 p-5 sm:p-6">
        {reinstaller ? <ol className="list-decimal space-y-2 pl-5 leading-relaxed marker:font-semibold">
          <li>Touchez Sauvegarder et rangez le fichier dans Fichiers.</li>
          <li>Retirez NAT-INF de l'écran d'accueil.</li>
          <li>Ouvrez {ADRESSE} dans Safari, puis Partager et « Sur l'écran d'accueil ».</li>
          <li>Dans la nouvelle app, ouvrez Carnet, Espace de stockage, puis Restaurer.</li>
        </ol> : quoi && !quoi.length ? <p className="max-w-prose text-muted-foreground">Rien à sauvegarder : vous n'avez encore créé ni liste, ni dossier, ni note. Vous pouvez remettre ici une sauvegarde faite sur une autre installation.</p>
          : <p className="max-w-prose text-muted-foreground">{dossier ? `Une copie de vos listes, dossiers, astreintes, gardes à vue et notes se tient à jour dans « ${dossier} ». Après une désinstallation, choisissez de nouveau ce dossier pour tout retrouver.` : DOSSIER_POSSIBLE ? "Choisissez un dossier ci-dessus : une copie de vos listes, dossiers, astreintes, gardes à vue et notes s'y tiendra à jour seule. Vous pouvez aussi créer un fichier ici." : "Un fichier avec vos listes, dossiers, astreintes, gardes à vue et notes, à créer avant de désinstaller l'app ou de changer d'appareil."} Cette copie n'est pas chiffrée : gardez-la en lieu sûr.</p>}
        <div className="flex flex-wrap gap-3">
          {quoi && quoi.length > 0 && <Button variant={reinstaller ? "default" : "outline"} onClick={sauver}>Sauvegarder</Button>}
          <Button variant="outline" asChild><label className="cursor-pointer focus-within:outline-2 focus-within:outline-primary">Restaurer une sauvegarde<input type="file" accept=".sauvegarde,.json,application/json,application/octet-stream" className="sr-only" onChange={(e) => { void reprendre(e.target.files?.[0]); e.target.value = ""; }} /></label></Button>
        </div>
        <p role="status" className={`text-sm ${message.ko ? "text-erreur" : "text-ok"}`}>{message.ko ?? message.ok}</p>
      </div>
    </section>
  );
}

function Exports() {
  const [autorise, setAutorise] = useState(false), [choisis, setChoisis] = useState<string[]>([]), [erreur, setErreur] = useState("");
  const { data, reload } = useAsync(async () => ({ nom: await nomDuDossier(), liste: await lireExports(autorise) }), [autorise]);
  if (!DOSSIER_POSSIBLE) return <section className="space-y-3"><h2>PDF exportés</h2><p className="panneau p-5 leading-relaxed text-muted-foreground">Ce navigateur ne laisse pas l'app gérer un dossier. Vos PDF sont là où vous les avez enregistrés : supprimez-les depuis Fichiers.</p></section>;
  if (!data) return null;
  const supprimer = async () => {
    if (!(await demander({ titre: `Supprimer ${choisis.length} PDF ?`, texte: `Ils seront effacés du dossier « ${data.nom} ». Cette suppression est définitive.`, action: "Supprimer", danger: true }))) return;
    try { await supprimerExports(choisis); setChoisis([]); setErreur(""); } catch (e) { setErreur((e as Error).message); }
    reload();
  };
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2>PDF exportés</h2>
        <Button size="sm" variant="outline" onClick={() => void choisirDossier().then(reload, (e: Error) => setErreur(e.message))}><FolderCog className="size-4" />{data.nom ? "Changer de dossier" : "Choisir un dossier"}</Button></div>
      <div className="panneau overflow-hidden">
        {data.liste === null ? <div className="space-y-3 p-5"><p>Le navigateur redemande l'accès au dossier « {data.nom} »</p><Button size="sm" onClick={() => { setAutorise(true); reload(); }}>Autoriser</Button></div>
          : !data.liste.length ? <p className="p-5 text-muted-foreground">{data.nom ? `Aucun PDF de l'app dans « ${data.nom} »` : "Créez un dossier pour y ranger vos PDF et les supprimer d'ici"}</p>
          : <>
            <ul className="divide-y divide-border">{data.liste.map((x) => (
              <li key={x.nom}><label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-2.5 hover:bg-muted/60 sm:px-6"><input type="checkbox" className="size-5 shrink-0 accent-primary" checked={choisis.includes(x.nom)} onChange={() => setChoisis(choisis.includes(x.nom) ? choisis.filter((y) => y !== x.nom) : [...choisis, x.nom])} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{x.nom}</span><span className="text-sm text-muted-foreground">{dateFr(new Date(x.date).toISOString())}</span></span><span className="tabular-nums">{octets(x.octets)}</span></label></li>
            ))}</ul>
            <div className="flex flex-wrap gap-2 border-t border-border p-3"><Button size="sm" variant="ghost" onClick={() => setChoisis(choisis.length === data.liste!.length ? [] : data.liste!.map((x) => x.nom))}>{choisis.length === data.liste.length ? "Tout décocher" : "Tout cocher"}</Button><Button size="sm" variant="danger" disabled={!choisis.length} onClick={supprimer}><Trash2 className="size-4" />Supprimer {choisis.length || ""}</Button></div>
          </>}
      </div>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
    </section>
  );
}
