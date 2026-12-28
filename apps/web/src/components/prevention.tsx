import { useRef, useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Champ } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import type { Infraction } from "@/lib/data";
import { chefDePrevention, SANS_CIRCONSTANCES, type Circonstances } from "@/lib/prevention";

/** Lieu, date et heure servent souvent à plusieurs codes de la même procédure : gardés en mémoire, jamais enregistrés. */
let dernieres = SANS_CIRCONSTANCES;
export const useCirconstances = () => {
  const [c, setC] = useState<Circonstances>({ ...dernieres, faits: "" });
  return [c, (p: Partial<Circonstances>) => { dernieres = { ...c, ...p }; setC(dernieres); }] as const;
};

export function ChefDePrevention({ d, c, set, copier, etat }: { d: Infraction; c: Circonstances; set: (p: Partial<Circonstances>) => void; copier: () => void; etat: "" | "ok" | "ko" }) {
  const boite = useRef<HTMLElement>(null);
  const saisir = (champ: string) => {
    const e = boite.current!.querySelector<HTMLElement>(`[name="${champ}"]`)!;
    e.focus({ preventScroll: true });
    e.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return (
    <section ref={boite} className="panneau overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <h2>Chef de prévention</h2>
        <Button size="sm" className="no-print" onClick={copier}>{etat === "ok" ? <Check className="size-4" /> : <Copy className="size-4" />}{etat === "ok" ? "Copié" : etat === "ko" ? "Copie refusée" : "Copier"}</Button>
      </div>
      <p className="whitespace-pre-line break-words px-5 py-5 leading-relaxed sm:px-6">
        {chefDePrevention(d, c).map((p, i) => p.champ
          ? <button key={i} type="button" onClick={() => saisir(p.champ!)} title="Renseigner ce champ" className={`inline whitespace-pre-line rounded px-1 text-left ${p.vide ? "bg-or/35 hover:bg-or/60" : "font-semibold underline decoration-or decoration-2 underline-offset-4 hover:bg-or/25"}`}>{p.texte}</button>
          : p.texte)}
      </p>
      <div className="no-print space-y-4 border-t border-border bg-muted/50 px-5 py-5 sm:px-6">
        <p className="text-sm">Remplissez ces champs : ils remplacent les crochets, y compris dans le texte copié.</p>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem_8rem]">
          <Champ label="Lieu"><input className="champ" name="lieu" value={c.lieu} onChange={(e) => set({ lieu: e.target.value })} autoComplete="off" /></Champ>
          <Champ label="Date"><input className="champ" type="date" name="date" value={c.date} onChange={(e) => set({ date: e.target.value })} /></Champ>
          <Champ label="Heure"><input className="champ" type="time" name="heure" value={c.heure} onChange={(e) => set({ heure: e.target.value })} /></Champ>
        </div>
        <Champ label="Faits"><textarea className="champ h-auto py-3" rows={3} name="faits" value={c.faits} onChange={(e) => set({ faits: e.target.value })} /></Champ>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-sm text-muted-foreground">
          <p className="max-w-[60ch]">Modèle établi sur le libellé officiel, à relire. Votre saisie reste sur cet appareil et s'efface à la fermeture.</p>
          <a className="lien inline-flex items-center gap-1.5" target="_blank" rel="noreferrer" href={`https://natinfo.app/natinf/${d.natinf}/`}>Rédaction détaillée sur natinfo.app<ExternalLink className="size-3.5" /></a>
        </div>
      </div>
    </section>
  );
}
