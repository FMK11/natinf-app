import { useEffect, useState } from "react";
import { CircleCheck, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dateFr } from "@/lib/data";
import { proposer, useMaj, verifier, VERSION, vientDEtreMisAJour } from "@/lib/maj";

/** Collé à l'en-tête, donc toujours visible, tant que la mise à jour attend, puis confirme qu'elle est faite. */
export function BandeauMaj() {
  const maj = useMaj();
  const [faite, setFaite] = useState(vientDEtreMisAJour);
  useEffect(() => { if (faite) { const t = setTimeout(() => setFaite(false), 6000); return () => clearTimeout(t); } }, [faite]);
  if (!maj && !faite) return null;
  return (
    <div role="status" className="mx-auto mt-2 max-w-[73rem] motion-safe:animate-entree">
      <div className="verre verre-dense relative flex items-center justify-between gap-4 rounded-3xl py-2 pl-5 pr-2 text-sm">
        {maj ? <>
          <span>{maj.type === "app" ? "Une nouvelle version est prête" : `Nouvelle liste NATINF du ${dateFr(maj.date!)}`}</span>
          <Button size="sm" onClick={proposer}><RefreshCw className="size-4" />Mettre à jour</Button>
        </> : <span className="flex items-center gap-2 py-1.5 text-ok"><CircleCheck className="size-4" />NAT-INF est à jour, version {VERSION}</span>}
      </div>
    </div>
  );
}

export function CarteMaj() {
  const maj = useMaj();
  const [etat, setEtat] = useState<"" | "cherche" | "ajour" | "erreur">("");
  const chercher = async () => {
    setEtat("cherche");
    try { setEtat((await verifier()) ? "" : "ajour"); } catch { setEtat("erreur"); }
  };
  return (
    <section className="panneau space-y-4 p-5 text-sm leading-relaxed sm:p-6">
      <h2>Mises à jour</h2>
      <p className="text-muted-foreground">Version {VERSION}. L'app cherche les nouveautés d'elle-même et vous demande avant de les installer.</p>
      {maj ? <Button onClick={proposer}><RefreshCw className="size-4" />Mettre à jour</Button>
        : <Button variant="outline" onClick={chercher} disabled={etat === "cherche"}>{etat === "cherche" ? "Recherche en cours" : "Chercher une mise à jour"}</Button>}
      <p role="status" className={etat === "erreur" ? "text-erreur" : "text-ok"}>{!maj && etat === "ajour" ? "Vous avez la dernière version" : etat === "erreur" ? "Vérification impossible, contrôlez le réseau puis réessayez" : ""}</p>
    </section>
  );
}
