import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

interface Demande { titre: string; texte?: string; action?: string; /** Remplace « Annuler » */ refus?: string; danger?: boolean }
let ouvrir: (d: Demande) => Promise<boolean> = async () => false;

/** Demande une confirmation dans une fenêtre de l'app. Sans `action`, simple information. */
export const demander = (d: Demande) => ouvrir(d);

/** À monter une seule fois. `<dialog>` gère le focus, Échap et le reste de la page rendu inerte. */
export function Dialogue() {
  const boite = useRef<HTMLDialogElement>(null);
  const repondre = useRef<(ok: boolean) => void>(() => {});
  const [d, setD] = useState<Demande>({ titre: "" });
  useEffect(() => {
    ouvrir = (x) => new Promise((ok) => { repondre.current(false); repondre.current = ok; setD(x); boite.current!.returnValue = ""; boite.current!.showModal(); });
  }, []);
  return (
    <dialog ref={boite} aria-labelledby="dialogue-titre" onClose={(e) => { repondre.current(e.currentTarget.returnValue === "oui"); repondre.current = () => {}; }}
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      className="fixed inset-0 m-auto w-[min(26rem,calc(100vw-2rem))] rounded-[2rem] bg-transparent text-foreground backdrop:bg-black/45 open:motion-safe:animate-montee">
      <form method="dialog" className="verre verre-dense relative space-y-5 rounded-[2rem] p-6 sm:p-7">
        <div className="space-y-2"><h2 id="dialogue-titre">{d.titre}</h2>{d.texte && <p className="whitespace-pre-line leading-relaxed">{d.texte}</p>}</div>
        <div className="flex gap-3">
          {d.action && <Button className="flex-1" variant="outline" value="non">{d.refus ?? "Annuler"}</Button>}
          <Button className="flex-1" variant={d.danger ? "destructif" : "default"} value="oui">{d.action ?? "Fermer"}</Button>
        </div>
      </form>
    </dialog>
  );
}
