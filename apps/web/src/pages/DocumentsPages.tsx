import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BookMarked, ChevronRight, Download, ExternalLink, FileText, Search, WifiOff } from "lucide-react";
import { Etat, Retour } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { dateFr, getCodes, getDictionnaire } from "@/lib/data";
import { useAsync, useEnLigne } from "@/lib/hooks";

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
  const [q, setQ] = useState(""), pris = lirePris();
  const vus = useMemo(() => data?.codes.filter((c) => plat(c.nom).includes(plat(q.trim()))), [data, q]);
  return (
    <div className="space-y-8">
      <Entete titre="Codes en PDF" q={q} setQ={setQ} champ="Nom du code">
        {data ? `${data.codes.length} codes complets, publiés par codes.droit.org. Liste contrôlée le ${dateFr(data.controleLe)}, puis chaque nuit.` : "Codes complets publiés par codes.droit.org."} Le PDF s'ouvre ici, dans sa dernière version. Réutilisation commerciale interdite par le site.
      </Entete>
      <Etat {...etat} />
      {vus && (vus.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {vus.map((c) => { const mien = pris[c.url], neuf = mien !== undefined && mien < c.modifieLe; return (
            <li key={c.url}><Link to={`/codes/${encodeURIComponent(c.nom)}`} className="panneau flex h-full items-center gap-4 p-4 hover:border-accent">
              <FileText className="size-6 shrink-0 text-accent max-[359px]:hidden" strokeWidth={1.75} />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="font-semibold leading-snug">{c.nom}</p>
                <p className="text-sm text-muted-foreground">Version du {dateFr(c.modifieLe)}, {taille(c.octets)}</p>
                {mien !== undefined && <p><span className="etiquette" data-teinte={neuf ? "c5" : "c14"}>{neuf ? "Mis à jour depuis votre téléchargement" : "Votre version est à jour"}</span></p>}
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link></li>
          ); })}
        </ul>
      ) : <p role="status" className="py-8 text-muted-foreground">Aucun code pour « {q} ».</p>)}
    </div>
  );
}

/** Android et iPhone n'affichent pas un PDF à l'intérieur d'une page : il s'ouvre alors par-dessus l'app, avec un bouton de retour. */
const PDF_INTEGRE = navigator.pdfViewerEnabled && !/Android|iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const SansReseau = () => <div className="panneau flex items-center gap-3 p-6"><WifiOff className="size-5 shrink-0 text-muted-foreground" /><p>Cette page a besoin du réseau. Reconnectez-vous puis revenez.</p></div>;
const cadre = "h-[calc(100dvh-16rem)] min-h-96 w-full rounded-2xl border border-border bg-white";

export function CodePage() {
  const nom = useParams().nom!;
  const { data, ...etat } = useAsync(getCodes, []);
  const enLigne = useEnLigne();
  if (!data) return <Etat {...etat} />;
  const c = data.codes.find((x) => x.nom === nom);
  if (!c) return <div className="space-y-4"><Retour to="/codes">Codes en PDF</Retour><p>Ce code n'est plus proposé</p></div>;
  const prendre = () => localStorage.setItem(PRIS, JSON.stringify({ ...lirePris(), [c.url]: c.modifieLe }));
  return (
    <div className="space-y-4">
      <Retour to="/codes">Codes en PDF</Retour>
      <h1 className="text-2xl sm:text-3xl">{c.nom}</h1>
      <p className="text-sm text-muted-foreground">Version du {dateFr(c.modifieLe)}, {taille(c.octets)}, publiée par codes.droit.org</p>
      {!enLigne ? <SansReseau /> : PDF_INTEGRE ? <iframe src={c.url} title={c.nom} className={cadre} referrerPolicy="no-referrer" />
        : <div className="panneau space-y-4 p-6"><FileText className="size-8 text-accent" strokeWidth={1.75} /><p className="max-w-prose">Ce téléphone affiche les PDF dans son propre lecteur. Il s'ouvre par-dessus l'app : fermez-le pour revenir ici.</p><Button asChild><a href={c.url} target="_blank" rel="noreferrer">Lire le PDF</a></Button></div>}
      {enLigne && (
        <div className="verre sticky bottom-24 z-[1] flex flex-wrap items-center justify-between gap-3 rounded-3xl py-2 pl-5 pr-2 md:bottom-4">
          <p className="text-sm text-muted-foreground">Le garder sur l'appareil ? Il s'ouvre dans un onglet, avec le bouton d'enregistrement du navigateur.</p>
          <Button size="sm" className="max-sm:w-full" asChild><a href={c.url} target="_blank" rel="noreferrer" download onClick={prendre}><Download className="size-4" />Télécharger</a></Button>
        </div>
      )}
    </div>
  );
}

export function DefinitionPage() {
  const { page = "" } = useParams();
  const { data, ...etat } = useAsync(getDictionnaire, []);
  const enLigne = useEnLigne();
  if (!data) return <Etat {...etat} />;
  // Seules les pages de l'index peuvent s'ouvrir dans le cadre
  const i = data.termes.findIndex(([, p]) => p === page);
  if (i < 0) return <div className="space-y-4"><Retour to="/dictionnaire">Dictionnaire</Retour><p>Ce mot ne figure pas dans l'index</p></div>;
  const [mot] = data.termes[i], url = `https://www.dictionnaire-juridique.com/definition/${page}.php`;
  const voisins = [data.termes[i - 1], data.termes[i + 1]] as const;
  return (
    <div className="space-y-4">
      <Retour to={`/dictionnaire?lettre=${initiale(mot)}`}>Dictionnaire</Retour>
      <h1 className="text-2xl sm:text-3xl">{mot}</h1>
      {enLigne ? <iframe key={page} src={url} title={`Définition : ${mot}`} className={cadre} referrerPolicy="no-referrer" sandbox="allow-scripts allow-same-origin allow-popups" /> : <SansReseau />}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>Page du Dictionnaire juridique de Serge Braudo, <a className="lien inline-flex items-center gap-1" href={url} target="_blank" rel="noreferrer">son site<ExternalLink className="size-3.5" /></a></p>
        <p className="flex flex-wrap gap-2">{voisins.map((v, k) => v && <Button key={v[0]} size="sm" variant="outline" className="max-w-full" asChild><Link to={`/dictionnaire/${v[1]}`}><span className="truncate">{k ? "Suivant" : "Précédent"} : {v[0]}</span></Link></Button>)}</p>
      </div>
    </div>
  );
}

const initiale = (t: string) => { const l = plat(t).replace(/[^a-z0-9]/g, "")[0]?.toUpperCase() ?? "A"; return /[A-Z]/.test(l) ? l : "0"; };
const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

export function DictionnairePage() {
  const { data, ...etat } = useAsync(getDictionnaire, []);
  const [q, setQ] = useState(""), [n, setN] = useState(60);
  const [params, setParams] = useSearchParams(), lettre = params.get("lettre") ?? "";
  const cherche = useDeferredValue(plat(q.trim()));
  const vus = useMemo(() => {
    const termes = data?.termes.filter(([t]) => !lettre || initiale(t) === lettre);
    if (!termes || !cherche) return termes;
    const debut = termes.filter(([t]) => plat(t).startsWith(cherche)), dedans = termes.filter(([t]) => { const x = plat(t); return !x.startsWith(cherche) && x.includes(cherche); });
    return [...debut, ...dedans];
  }, [data, cherche, lettre]);
  const nouveaux = new Set(data?.nouveaux);
  const lettres = useMemo(() => new Set(data?.termes.map(([t]) => initiale(t))), [data]);
  return (
    <div className="space-y-8">
      <Entete titre="Dictionnaire juridique" q={q} setQ={(v) => { setQ(v); setN(60); }} champ="Mot ou expression">
        {data ? `${data.termes.length.toLocaleString("fr-FR")} entrées du Dictionnaire juridique de Serge Braudo. Index contrôlé le ${dateFr(data.controleLe)}, puis chaque nuit.` : "Index du Dictionnaire juridique de Serge Braudo."} La définition s'affiche ici depuis le site de l'auteur, réseau nécessaire.
      </Entete>
      <Etat {...etat} />
      {data && (
        <div role="group" aria-label="Première lettre" className="flex flex-wrap gap-1.5">
          {["", ...ALPHABET].map((l) => { const vide = l !== "" && !lettres.has(l); return (
            <button key={l} type="button" data-teinte="tout" aria-pressed={lettre === l} disabled={vide} onClick={() => { setParams(l ? { lettre: l } : {}, { replace: true }); setN(60); }}
              className={`pilule justify-center disabled:pointer-events-none disabled:opacity-35 ${l ? "min-w-10 !px-0" : ""}`}>{l || "Toutes"}</button>
          ); })}
        </div>
      )}
      {vus && (vus.length ? <>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {vus.slice(0, n).map(([t, page]) => (
            <li key={t}><Link to={`/dictionnaire/${page}`} className="panneau flex min-h-14 items-center gap-3 px-4 py-2 hover:border-accent">
              <BookMarked className="size-4 shrink-0 text-accent" /><span className="min-w-0 flex-1 font-medium">{t}</span>{nouveaux.has(page) && <span className="etiquette" data-teinte="c14">Nouveau</span>}<ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link></li>
          ))}
        </ul>
        {vus.length > n && <Button variant="outline" className="w-full" onClick={() => setN(n + 150)}>Afficher la suite ({(vus.length - n).toLocaleString("fr-FR")})</Button>}
      </> : <p role="status" className="py-8 text-muted-foreground">Aucune entrée{q && ` pour « ${q} »`}{lettre && ` à la lettre ${lettre}`}. Essayez un mot plus court ou « Toutes ».</p>)}
    </div>
  );
}
