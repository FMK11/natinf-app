import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { CircleCheck, LockKeyhole } from "lucide-react";
import { demander } from "@/components/dialogue";
import { Champ, Formulaire, val } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import { COMPTES_ACTIFS, demanderDeblocage, monDeblocage } from "@/lib/compte";
import { dateFr } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { finDe, limite, statut, type Journee } from "@/lib/journee";
import { useMaintenant } from "@/lib/gavs";
import { useSession } from "@/lib/session";

export const pl = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;
export const jourLong = (iso: string) => { const s = new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }); return s.charAt(0).toUpperCase() + s.slice(1); };
export const quand = (d: number | string) => new Date(d).toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const Prudence = () => <p className="max-w-prose text-sm text-muted-foreground">Tout reste sur cet appareil, sans chiffrement ni envoi ailleurs. Évitez les noms, adresses et plaques.</p>;
export const Vide = ({ children }: { children: ReactNode }) => <p className="panneau p-6 text-muted-foreground">{children}</p>;
export const Enregistre = ({ etat }: { etat: "" | "ok" | "ko" }) => <span role="status" className={`text-sm ${etat === "ko" ? "text-erreur" : "text-muted-foreground"}`}>{etat === "ok" ? "Enregistré sur l'appareil" : etat === "ko" ? "Mémoire pleine : libérez de la place dans Espace de stockage" : ""}</span>;
export const EtatJournee = ({ j }: { j: Journee }) => { const s = statut(j); return <span className="etiquette" data-teinte={s === "ouverte" ? "c14" : s === "close" ? "c5" : "autre"}>{s === "ouverte" ? "En cours" : s === "close" ? "Close" : "Verrouillée"}</span>; };

/** Clôture d'une journée, puis verrou à 72 heures et demande de déblocage. */
export function Cloture({ id, genre, j, changer }: { id: string; genre: "dossier" | "astreinte"; j: Journee; changer: (p: Partial<Journee>) => void }) {
  const maintenant = useMaintenant(30_000), etat = statut(j, maintenant);
  const clore = async () => {
    if (await demander({ titre: "Clore la journée ?", texte: "Vous pourrez encore la modifier pendant 72 heures. Ensuite elle sera verrouillée, et seul l'administrateur pourra la débloquer.", action: "Clore la journée" })) changer({ close: Date.now(), rouvert: 0 });
  };
  if (etat === "verrouillee") return <Verrou id={id} genre={genre} j={j} changer={changer} />;
  return (
    <section className="panneau flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6">
      {etat === "ouverte" ? <>
        <p className="min-w-0 flex-1 basis-64">{maintenant > finDe(j) ? <><strong className="font-semibold text-alerte">Les 24 heures sont passées.</strong> Relisez, puis clôturez la journée.</> : <><strong className="font-semibold">Journée de 24 heures en cours,</strong> jusqu'au {quand(finDe(j))}</>}</p>
        <Button onClick={clore}><CircleCheck className="size-4" />Clore la journée</Button>
      </> : <p><strong className="font-semibold">{j.rouvert > j.close + 72 * 3_600_000 ? "Journée débloquée." : `Journée close le ${quand(j.close)}.`}</strong> Encore modifiable jusqu'au {quand(limite(j))}.</p>}
    </section>
  );
}

function Verrou({ id, genre, j, changer }: { id: string; genre: "dossier" | "astreinte"; j: Journee; changer: (p: Partial<Journee>) => void }) {
  const { data: s } = useSession(), [ouvert, setOuvert] = useState(false);
  const { data: d, reload, error } = useAsync(async () => {
    if (!s) return null;
    const x = await monDeblocage(id), fin = x?.jusqua ? new Date(x.jusqua).getTime() : 0;
    if (x?.status === "approved" && fin > Date.now() && fin > j.rouvert) changer({ rouvert: fin });
    return x;
  }, [s?.user.id, id]);
  const attente = d?.status === "pending";
  return (
    <section className="panneau space-y-4 p-5 sm:px-6">
      <p className="flex gap-3"><LockKeyhole className="mt-0.5 size-5 shrink-0 text-muted-foreground" /><span><strong className="font-semibold">Journée verrouillée.</strong> Close le {quand(j.close)}, elle n'est plus modifiable depuis le {quand(limite(j))}. Vous pouvez la lire et l'exporter.</span></p>
      {!COMPTES_ACTIFS ? null : !s ? <p className="text-sm"><Link className="lien" to="/compte">Connectez-vous</Link> pour demander le déblocage à l'administrateur.</p>
        : attente ? <p role="status" className="flex flex-wrap items-center gap-3 text-sm"><span className="etiquette" data-teinte="c5">Demande envoyée le {dateFr(d.created_at)}</span><button type="button" className="lien" onClick={reload}>Voir si elle est acceptée</button></p>
        : ouvert ? (
          <Formulaire envoi="Envoyer la demande" action={async (f) => { await demanderDeblocage(id, genre, j.date, val(f, "motif")); setOuvert(false); reload(); return ""; }}>
            <Champ label="Motif de la demande" aide="Seuls le jour et ce motif sont envoyés, jamais vos notes. N'y mettez aucun nom."><textarea autoFocus name="motif" className="champ h-auto py-3" rows={3} required minLength={5} maxLength={300} /></Champ>
          </Formulaire>
        ) : <div className="flex flex-wrap items-center gap-4"><Button size="sm" variant="outline" onClick={() => setOuvert(true)}>Demander le déblocage</Button>{d?.status === "rejected" && <span className="text-sm text-muted-foreground">Dernière demande refusée</span>}</div>}
      {error && <p role="alert" className="text-sm text-erreur">{error}</p>}
    </section>
  );
}
