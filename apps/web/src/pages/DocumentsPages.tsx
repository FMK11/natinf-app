import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { BookMarked, Download, ExternalLink, FileText, Search } from "lucide-react";
import { Etat, Retour } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { dateFr, getCodes, getDictionnaire } from "@/lib/data";
import { useAsync } from "@/lib/hooks";

const plat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function Entete({ titre, children, q, setQ, champ }: { titre: string; children: ReactNode; q: string; setQ: (q: string) => void; champ: string }) {
  return (
    <div className="space-y-5">
      <Retour to="/plus">Plus</Retour>
      <h1>{titre}</h1>
      <p className="max-w-prose leading-relaxed text-muted-foreground">{children}</p>
      <div className="verre recherche flex h-14 max-w-2xl items-center gap-3 px-4">
        <Search className="size-5 shrink-0 text-accent" />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label={champ} placeholder={champ} autoComplete="off" className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground" />
      </div>
    </div>
  );
}

const PRIS = "natinf-codes-pris";
const lirePris = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(PRIS) ?? "{}"); } catch { return {}; } };
const taille = (o: number) => (o > 1e6 ? `${(o / 1e6).toLocaleString("fr-FR", { maximumFractionDigits: o > 1e7 ? 0 : 1 })} Mo` : `${Math.round(o / 1e3)} Ko`);

export function CodesPage() {
  const { data, ...etat } = useAsync(getCodes, []);
  const [q, setQ] = useState(""), [pris, setPris] = useState(lirePris);
  const vus = useMemo(() => data?.codes.filter((c) => plat(c.nom).includes(plat(q.trim()))), [data, q]);
  const prendre = (url: string, version: string) => { const p = { ...lirePris(), [url]: version }; localStorage.setItem(PRIS, JSON.stringify(p)); setPris(p); };
  return (
    <div className="space-y-8">
      <Entete titre="Codes en PDF" q={q} setQ={setQ} champ="Nom du code">
        {data ? `${data.codes.length} codes complets, publiés par codes.droit.org. Liste contrôlée le ${dateFr(data.controleLe)}, puis chaque nuit.` : "Codes complets publiés par codes.droit.org."} Chaque lien ouvre toujours la dernière version. Usage personnel : la revente est interdite par le site.
      </Entete>
      <Etat {...etat} />
      {vus && (vus.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {vus.map((c) => { const mien = pris[c.url], neuf = mien !== undefined && mien < c.modifieLe; return (
            <li key={c.url} className="panneau flex items-center gap-4 p-4">
              <FileText className="size-6 shrink-0 text-accent max-[359px]:hidden" strokeWidth={1.75} />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold leading-snug">{c.nom}</p>
                <p className="text-sm text-muted-foreground">Version du {dateFr(c.modifieLe)}, {taille(c.octets)}</p>
                {mien !== undefined && <p><span className="etiquette" data-teinte={neuf ? "c5" : "c14"}>{neuf ? "Mis à jour depuis votre téléchargement" : "Votre version est à jour"}</span></p>}
              </div>
              <Button variant="outline" size="icon" asChild><a href={c.url} target="_blank" rel="noreferrer" download onClick={() => prendre(c.url, c.modifieLe)} aria-label={`Télécharger : ${c.nom}`}><Download className="size-5" /></a></Button>
            </li>
          ); })}
        </ul>
      ) : <p role="status" className="py-8 text-muted-foreground">Aucun code pour « {q} ».</p>)}
    </div>
  );
}

export function DictionnairePage() {
  const { data, ...etat } = useAsync(getDictionnaire, []);
  const [q, setQ] = useState(""), [n, setN] = useState(60);
  const cherche = useDeferredValue(plat(q.trim()));
  const vus = useMemo(() => {
    if (!data || !cherche) return data?.termes;
    const debut = data.termes.filter(([t]) => plat(t).startsWith(cherche)), dedans = data.termes.filter(([t]) => { const x = plat(t); return !x.startsWith(cherche) && x.includes(cherche); });
    return [...debut, ...dedans];
  }, [data, cherche]);
  const nouveaux = new Set(data?.nouveaux);
  return (
    <div className="space-y-8">
      <Entete titre="Dictionnaire juridique" q={q} setQ={(v) => { setQ(v); setN(60); }} champ="Mot ou expression">
        {data ? `${data.termes.length.toLocaleString("fr-FR")} entrées du Dictionnaire juridique de Serge Braudo. Index contrôlé le ${dateFr(data.controleLe)}, puis chaque nuit.` : "Index du Dictionnaire juridique de Serge Braudo."} L'auteur réserve la reproduction de ses textes : la définition s'ouvre sur son site, réseau nécessaire.
      </Entete>
      <Etat {...etat} />
      {vus && (vus.length ? <>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {vus.slice(0, n).map(([t, page]) => (
            <li key={t}><a href={`https://www.dictionnaire-juridique.com/definition/${page}.php`} target="_blank" rel="noreferrer" className="panneau flex min-h-14 items-center gap-3 px-4 py-2 hover:border-accent">
              <BookMarked className="size-4 shrink-0 text-accent" /><span className="min-w-0 flex-1 font-medium">{t}</span>{nouveaux.has(page) && <span className="etiquette" data-teinte="c14">Nouveau</span>}<ExternalLink className="size-4 shrink-0 text-muted-foreground" />
            </a></li>
          ))}
        </ul>
        {vus.length > n && <Button variant="outline" className="w-full" onClick={() => setN(n + 150)}>Afficher la suite ({(vus.length - n).toLocaleString("fr-FR")})</Button>}
      </> : <p role="status" className="py-8 text-muted-foreground">Aucune entrée pour « {q} ». Essayez un mot plus court.</p>)}
    </div>
  );
}
