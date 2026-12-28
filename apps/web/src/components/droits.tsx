import { lazy, Suspense, useState } from "react";
import { Download, HardDriveDownload } from "lucide-react";
import { Etat } from "@/components/commun";
import { Champ } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import { dateFr } from "@/lib/data";
import { adresseDroits, garderLangue, MODELES, useDroits } from "@/lib/droits";

const Lecteur = lazy(() => import("./pdf-lecteur"));
const mois = (m: string) => new Date(`${m}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/** Déclaration officielle des droits, à lire à la personne dans sa langue. */
export function LecteurDroits({ type, onType, langue, onLangue }: { type: string; onType?: (t: string) => void; langue: string; onLangue: (code: string) => void }) {
  const { data, ...etat } = useDroits(), [garde, setGarde] = useState<{ code: string; mot: string }>();
  if (!data) return <Etat {...etat} />;
  const fr = data.langues.find((l) => l.code === "fr"), l = data.langues.find((x) => x.code === langue) ?? fr!, doc = l.docs[type], officiel = fr?.docs[type];
  const garder = async () => { setGarde({ code: l.code, mot: "Téléchargement en cours" }); try { await garderLangue(l, fr); setGarde({ code: l.code, mot: `${l.nom} : disponible sans réseau` }); } catch (e) { setGarde({ code: l.code, mot: (e as Error).message }); } };
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Champ label="Langue de la personne"><select className="champ" value={l.code} onChange={(e) => onLangue(e.target.value)}>{data.langues.map((x) => <option key={x.code} value={x.code}>{x.ici === x.nom ? x.nom : `${x.nom}, ${x.ici}`}</option>)}</select></Champ>
        {onType && <Champ label="Mesure"><select className="champ" value={type} onChange={(e) => onType(e.target.value)}>{Object.entries(MODELES).map(([k, n]) => <option key={k} value={k} disabled={!l.docs[k]}>{n}{l.docs[k] ? "" : " (absent)"}</option>)}</select></Champ>}
      </div>
      {doc ? <>
        {officiel && doc.du < officiel.du && <p className="rounded-2xl bg-(--c5-fond) px-4 py-3 text-sm leading-relaxed"><strong className="font-semibold">Traduction plus ancienne que le texte français.</strong> Le ministère a publié cette version en {mois(doc.du)}, et la version française en {mois(officiel.du)}. Faites préciser les changements par l'interprète.</p>}
        <Suspense fallback={<div className="panneau grid h-[70dvh] min-h-80 place-items-center text-muted-foreground">Ouverture du lecteur</div>}><Lecteur url={adresseDroits(doc.fichier)} titre={`Déclaration des droits, ${MODELES[type]}, ${l.nom}`} langue={l.code} /></Suspense>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline" asChild><a href={adresseDroits(doc.fichier)} download={`Droits - ${MODELES[type]} - ${l.nom}.pdf`}><Download className="size-4" />Télécharger le PDF</a></Button>
          <Button size="sm" variant="ghost" onClick={garder}><HardDriveDownload className="size-4" />Garder cette langue sans réseau</Button>
          {garde?.code === l.code && <span role="status" className="text-sm text-muted-foreground">{garde.mot}</span>}
        </div>
      </> : <p className="panneau p-5">Le ministère ne publie pas ce formulaire en {l.nom.toLowerCase()}. Choisissez une autre langue comprise par la personne, ou faites traduire le texte français par l'interprète.</p>}
      <p className="text-sm text-muted-foreground">Formulaires du ministère de la Justice, contrôlés le {dateFr(data.controleLe)} puis chaque nuit{doc?.maj ? `. Fichier officiel du ${dateFr(doc.maj)}` : ""}. La traduction ne dispense pas de l'interprète.</p>
    </div>
  );
}
