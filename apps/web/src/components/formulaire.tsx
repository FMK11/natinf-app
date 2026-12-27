import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

export const Champ = ({ label, children }: { label: string; children: ReactNode }) => <label className="block space-y-1 text-sm font-medium"><span>{label}</span>{children}</label>;

/** Formulaire avec état d'envoi, message de réussite et message d'erreur. */
export function Formulaire({ action, envoi, children }: { action: (f: FormData) => Promise<string>; envoi: string; children: ReactNode }) {
  const [etat, setEtat] = useState<{ occupe?: boolean; ok?: string; ko?: string }>({});
  const soumettre = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setEtat({ occupe: true });
    try { setEtat({ ok: await action(new FormData(form)) }); } catch (x) { setEtat({ ko: (x as Error).message }); }
  };
  return (
    <form onSubmit={soumettre} className="space-y-4">
      {children}
      <Button type="submit" disabled={etat.occupe}>{etat.occupe ? "Envoi en cours" : envoi}</Button>
      {etat.ok && <p role="status" className="text-sm">{etat.ok}</p>}
      {etat.ko && <p role="alert" className="text-sm text-crime">{etat.ko}</p>}
    </form>
  );
}
export const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
