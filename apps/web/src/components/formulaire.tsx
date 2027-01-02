import { useLayoutEffect, useRef, useState, type FormEvent, type ReactNode, type TextareaHTMLAttributes } from "react";
import { Button } from "@/components/ui/button";

export const Champ = ({ label, aide, children }: { label: string; aide?: string; children: ReactNode }) => (
  <label className="block space-y-2 text-sm font-medium"><span>{label}</span>{children}{aide && <span className="block font-normal text-muted-foreground">{aide}</span>}</label>
);

/** Caractères restants. Un lecteur d'écran n'est prévenu qu'à l'approche de la limite. */
export function Reste({ n, max }: { n: number; max: number }) {
  const r = Math.max(0, max - n), pres = r <= max / 10;
  return (
    <span className={`block text-right text-sm tabular-nums ${!r ? "font-medium text-erreur" : pres ? "font-medium text-foreground" : "font-normal text-muted-foreground"}`}>
      <span aria-hidden="true">{r ? `${r.toLocaleString("fr-FR")} caractère${r > 1 ? "s" : ""} restant${r > 1 ? "s" : ""}` : "Limite atteinte"}</span>
      <span role="status" className="sr-only">{!r ? "Limite atteinte" : pres ? "Bientôt à la limite de caractères" : ""}</span>
    </span>
  );
}
/** Zone de texte avec le nombre de caractères restants, à placer dans un `Champ`. */
export function Zone({ className = "", onChange, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { maxLength: number }) {
  const [n, setN] = useState(String(p.defaultValue ?? "").length);
  return <><textarea {...p} className={`champ h-auto py-3 ${className}`} onChange={(e) => { setN(e.target.value.length); onChange?.(e); }} /><Reste n={p.value === undefined ? n : String(p.value).length} max={p.maxLength} /></>;
}

/** Formulaire avec état d'envoi, message de réussite et message d'erreur. */
export function Formulaire({ action, envoi, large, children }: { action: (f: FormData) => Promise<string>; envoi: string; large?: boolean; children: ReactNode }) {
  const [etat, setEtat] = useState<{ occupe?: boolean; ok?: string; ko?: string }>({});
  const soumettre = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setEtat({ occupe: true });
    try { setEtat({ ok: await action(new FormData(form)) }); } catch (x) { setEtat({ ko: (x as Error).message }); }
  };
  return (
    <form onSubmit={soumettre} className="space-y-5">
      {children}
      {etat.ko && <p role="alert" className="rounded-2xl bg-erreur/10 px-4 py-3 text-sm text-erreur">{etat.ko}</p>}
      <Button type="submit" className={large ? "w-full" : ""} disabled={etat.occupe}>{etat.occupe ? "Envoi en cours" : envoi}</Button>
      {etat.ok && <p role="status" className="text-sm font-medium text-ok">{etat.ok}</p>}
    </form>
  );
}
export const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Choix exclusif entre deux à quatre vues ou filtres. */
export function Segments<T extends string>({ label, value, onChange, options, className = "" }: { label: string; value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[]; className?: string }) {
  const boite = useRef<HTMLDivElement>(null);
  const [p, setP] = useState<{ x: number; l: number }>();
  useLayoutEffect(() => {
    const placer = () => { const b = boite.current?.querySelector<HTMLElement>("[aria-pressed=true]"); if (b) setP({ x: b.offsetLeft, l: b.offsetWidth }); };
    placer();
    const o = new ResizeObserver(placer);
    o.observe(boite.current!);
    return () => o.disconnect();
  }, [value, options.length]);
  return (
    <div ref={boite} role="group" aria-label={label} className={`relative isolate flex overflow-x-auto rounded-full border border-border bg-muted p-1 ${className}`}>
      {p && <span aria-hidden="true" className="absolute inset-y-1 left-0 -z-10 rounded-full bg-card shadow-[inset_0_1px_0_var(--verre-reflet),0_1px_3px_rgb(0_0_0/0.18)] transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ width: p.l, transform: `translateX(${p.x}px)` }} />}
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
          className="h-10 flex-1 whitespace-nowrap rounded-full px-2 text-[0.8125rem] font-medium tabular-nums text-muted-foreground hover:text-foreground aria-pressed:text-foreground focus-visible:-outline-offset-2 sm:px-3 sm:text-sm">{l}</button>
      ))}
    </div>
  );
}
