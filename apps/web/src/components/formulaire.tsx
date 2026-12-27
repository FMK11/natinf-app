import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export const Champ = ({ label, aide, children }: { label: string; aide?: string; children: ReactNode }) => (
  <label className="block space-y-2 text-sm font-medium"><span>{label}</span>{children}{aide && <span className="block font-normal text-muted-foreground">{aide}</span>}</label>
);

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
      {etat.ko && <p role="alert" className="rounded-lg bg-erreur/10 px-4 py-3 text-sm text-erreur">{etat.ko}</p>}
      <Button type="submit" className={large ? "w-full" : ""} disabled={etat.occupe}>{etat.occupe ? "Envoi en cours" : envoi}</Button>
      {etat.ok && <p role="status" className="text-sm font-medium text-ok">{etat.ok}</p>}
    </form>
  );
}
export const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

/** Choix exclusif entre deux à quatre vues ou filtres. */
export function Segments<T extends string>({ label, value, onChange, options, className = "" }: { label: string; value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[]; className?: string }) {
  return (
    <div role="group" aria-label={label} className={`flex gap-1 overflow-x-auto rounded-xl bg-muted p-1 ${className}`}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}
          className="h-10 flex-1 whitespace-nowrap rounded-lg px-2 text-[0.8125rem] sm:px-3 sm:text-sm font-medium tabular-nums text-muted-foreground hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:ring-1 aria-pressed:ring-border focus-visible:-outline-offset-2">{l}</button>
      ))}
    </div>
  );
}
