import { useRef, useState } from "react";
import { Copy } from "lucide-react";
import { Champ } from "@/components/formulaire";
import { Coche } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { dateFr, type Infraction } from "@/lib/data";
import type { Redaction } from "@/lib/natinfo";
import { champsDuModele, chefDePrevention, nomDuChamp, SANS_CIRCONSTANCES, type Circonstances } from "@/lib/prevention";

/** Lieu, date et heure servent souvent à plusieurs codes de la même procédure : gardés en mémoire, jamais enregistrés. */
let dernieres = SANS_CIRCONSTANCES;
export const useCirconstances = () => {
  const [c, setC] = useState<Circonstances>(() => ({ lieu: dernieres.lieu, date: dernieres.date, heure: dernieres.heure, faits: "" }));
  return [c, (p: Partial<Circonstances>) => { dernieres = { ...c, ...p }; setC(dernieres); }] as const;
};

export function ChefDePrevention({ d, r, c, set, copier, etat }: { d: Infraction; r?: Redaction; c: Circonstances; set: (p: Partial<Circonstances>) => void; copier: () => void; etat: "" | "ok" | "ko" }) {
  const boite = useRef<HTMLElement>(null);
  const modeles = r?.chefs ?? [], modele = modeles[c.modele ?? 0];
  const saisir = (champ: string) => {
    const e = boite.current!.querySelector<HTMLElement>(`[name="${CSS.escape(champ)}"]`);
    e?.focus({ preventScroll: true });
    e?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const remplir = (cle: string, v: string) => set({ champs: { ...c.champs, [cle]: v } });
  return (
    <section ref={boite} className="panneau overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
        <h2>Chef de prévention</h2>
        <Button size="sm" className="no-print" onClick={copier}>{etat === "ok" ? <Coche /> : <Copy className="size-4" />}{etat === "ok" ? "Copié" : etat === "ko" ? "Copie refusée" : "Copier"}</Button>
      </div>
      <p className="max-w-[80ch] whitespace-pre-line break-words px-5 py-5 leading-relaxed sm:px-6">
        {chefDePrevention(d, c, modeles).map((p, i) => p.champ
          ? <button key={i} type="button" onClick={() => saisir(p.champ!)} title="Renseigner ce champ" className={`inline whitespace-pre-line rounded px-1 text-left ${p.vide ? "bg-accent-fond text-accent ring-1 ring-accent/50 hover:bg-accent/25" : "font-semibold underline decoration-accent decoration-2 underline-offset-4 hover:bg-accent-fond"}`}>{p.texte}</button>
          : p.texte)}
      </p>
      <div className="no-print space-y-4 border-t border-border bg-muted/50 px-5 py-5 sm:px-6">
        <p className="text-sm">Remplissez ces champs : ils remplacent les crochets, y compris dans le texte copié.</p>
        {modeles.length > 1 && <Champ label="Rédaction"><select className="champ" value={c.modele ?? 0} onChange={(e) => set({ modele: Number(e.target.value), variante: 0, champs: {} })}>{modeles.map((m, i) => <option key={i} value={i}>{m.libelle || `Rédaction ${i + 1}`}</option>)}</select></Champ>}
        {modele && modele.faits.length > 1 && <Champ label="Fait reproché"><select className="champ" value={c.variante ?? 0} onChange={(e) => set({ variante: Number(e.target.value) })}>{modele.faits.map((f, i) => <option key={i} value={i}>{f.replace(/\{([^{}]+)\}/g, (_, k: string) => `[${k.replace(/_/g, " ")}]`)}</option>)}</select></Champ>}
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_10rem_8rem]">
          <Champ label="Lieu"><input className="champ" name="lieu" value={c.lieu} onChange={(e) => set({ lieu: e.target.value })} autoComplete="off" /></Champ>
          <Champ label="Date"><input className="champ" type="date" name="date" value={c.date} onChange={(e) => set({ date: e.target.value })} /></Champ>
          <Champ label="Heure"><input className="champ" type="time" name="heure" value={c.heure} onChange={(e) => set({ heure: e.target.value })} /></Champ>
        </div>
        {modele && champsDuModele(modele, c.variante).length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {champsDuModele(modele, c.variante).map((k) => { const choix = modele.options.find((o) => o.cle === k)?.choix; return (
              <Champ key={k} label={nomDuChamp(k)}>
                {choix ? <select className="champ" name={k} value={c.champs?.[k] ?? ""} onChange={(e) => remplir(k, e.target.value)}><option value="">À choisir</option>{choix.map((x) => <option key={x}>{x}</option>)}</select>
                  : <input className="champ" name={k} value={c.champs?.[k] ?? ""} onChange={(e) => remplir(k, e.target.value)} autoComplete="off" />}
              </Champ>
            ); })}
          </div>
        )}
        <Champ label={modele ? "Précisions sur les faits (facultatif)" : "Faits"}><textarea className="champ h-auto py-3" rows={3} name="faits" value={c.faits} onChange={(e) => set({ faits: e.target.value })} /></Champ>
        <p className="max-w-[70ch] text-sm text-muted-foreground">
          À relire avant usage. Votre saisie reste sur cet appareil et s'efface à la fermeture.
        </p>
      </div>
    </section>
  );
}
