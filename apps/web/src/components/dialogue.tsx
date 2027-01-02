import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

interface Demande { titre: string; texte?: string; action?: string; /** Remplace « Annuler » */ refus?: string; danger?: boolean; /** À la souris et au doigt, le bouton se tient appuyé : pour ce qui ne se récupère pas */ maintenir?: boolean }
const TENUE = 800;
/** Se remplit tant qu'on appuie. Le clavier et un lecteur d'écran valident d'un seul appui : la fenêtre a déjà demandé confirmation. */
function BoutonMaintenu({ action, valider }: { action: string; valider: () => void }) {
  const jauge = useRef<HTMLSpanElement>(null), a = useRef<Animation>();
  const arreter = () => {
    const x = a.current, el = jauge.current;
    if (!x || !el) return;
    a.current = undefined;
    const ici = getComputedStyle(el).transform;
    x.cancel();
    el.animate([{ transform: ici }, { transform: "scaleX(0)" }], { duration: 160, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  };
  return (
    <Button type="button" variant="destructif" className="relative isolate w-full touch-none select-none overflow-hidden active:text-foreground [-webkit-touch-callout:none]"
      onPointerDown={(e) => {
        if (e.button) return;
        a.current?.cancel();
        a.current = jauge.current!.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: TENUE, fill: "forwards" });
        a.current.onfinish = valider;
      }}
      onPointerUp={arreter} onPointerLeave={arreter} onPointerCancel={arreter} onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => { if (e.detail === 0) valider(); }}>
      <span ref={jauge} aria-hidden="true" className="absolute inset-0 -z-10 origin-left [transform:scaleX(0)] bg-erreur/30" />
      <span className="sr-only">{action}</span><span aria-hidden="true">Maintenir pour {action.toLowerCase()}</span>
    </Button>
  );
}

let ouvrir: (d: Demande) => Promise<boolean> = async () => false;

/** Demande une confirmation dans une fenêtre de l'app. Sans `action`, simple information. */
export const demander = (d: Demande) => ouvrir(d);

/** À monter une seule fois. `<dialog>` gère le focus, Échap et le reste de la page rendu inerte. */
export function Dialogue() {
  const boite = useRef<HTMLDialogElement>(null);
  const repondre = useRef<(ok: boolean) => void>(() => {});
  const [d, setD] = useState<Demande>({ titre: "" }), [cle, setCle] = useState(0);
  useEffect(() => {
    ouvrir = (x) => new Promise((ok) => { repondre.current(false); repondre.current = ok; setD(x); setCle((n) => n + 1); boite.current!.returnValue = ""; boite.current!.showModal(); });
  }, []);
  return (
    <dialog ref={boite} aria-labelledby="dialogue-titre" onClose={(e) => { repondre.current(e.currentTarget.returnValue === "oui"); repondre.current = () => {}; }}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="fixed inset-0 m-auto w-[min(26rem,calc(100vw-2rem))] rounded-[2rem] bg-transparent text-foreground backdrop:bg-black/45 open:motion-safe:animate-montee">
      <form method="dialog" className="verre verre-dense relative space-y-5 rounded-[2rem] p-6 sm:p-7">
        <div className="space-y-2"><h2 id="dialogue-titre">{d.titre}</h2>{d.texte && <p className="whitespace-pre-line leading-relaxed">{d.texte}</p>}</div>
        <div className={d.maintenir ? "flex flex-col-reverse gap-3" : "flex gap-3"}>
          {d.action && <Button className={d.maintenir ? undefined : "flex-1"} variant="outline" value="non">{d.refus ?? "Annuler"}</Button>}
          {d.maintenir && d.action ? <BoutonMaintenu key={cle} action={d.action} valider={() => boite.current!.close("oui")} />
            : <Button className="flex-1" variant={d.danger ? "destructif" : "default"} value="oui">{d.action ?? "Fermer"}</Button>}
        </div>
      </form>
    </dialog>
  );
}
