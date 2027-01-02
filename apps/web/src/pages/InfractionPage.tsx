import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, Copy, Download, ExternalLink, FolderPlus, GitCompareArrows, ListPlus, Star } from "lucide-react";
import { ARevoir, Article, Cartouche, Coche, Etat, ouvrirArticle, Repli } from "@/components/commun";
import { PanneauArticle } from "@/components/panneau-article";
import { ChefDePrevention, useCirconstances } from "@/components/prevention";
import { MaNote } from "@/pages/CarnetPages";
import { Button } from "@/components/ui/button";
import { compterConsultation } from "@/lib/compte";
import { amendeContravention } from "@/lib/amendes";
import { dateFr, getChangements, getTextes, getTextesAu, getTextesParCle, libelleNature, type Base, type Infraction } from "@/lib/data";
import { enregistrer, jourLocal, lister, nouveauDossier, nouvelleFiche, type Dossier } from "@/lib/carnet";
import { statut } from "@/lib/journee";
import { exporter } from "@/lib/exports";
import { useAsync, useBase } from "@/lib/hooks";
import { getUserLists, toggleInList } from "@/lib/lists";
import { mesures, personneMorale, regles, type Statut } from "@/lib/mesures";
import { controles, forfaitaire, noteSure, type Controle } from "@/lib/route";
import { copierListe, getRedaction, type Redaction } from "@/lib/natinfo";
import { REGLES_GENERALES } from "@/lib/peines";
import { parseRefs } from "@/lib/articles";
import { peineDans, type PeineAu } from "@/lib/resume";
import { texteDuChef } from "@/lib/prevention";
import { ajouterRecente } from "@/lib/recentes";
import { voisins, type Voisin } from "@/lib/proches";

export function InfractionPage() {
  const n = Number(useParams().natinf);
  const { data: base, ...etat } = useBase();
  const navigate = useNavigate();
  useEffect(() => { if (n) compterConsultation(n); }, [n]);
  useEffect(() => { if (base?.get(n)) ajouterRecente(n); }, [base, n]);
  if (!base) return <Etat {...etat} />;
  const d = base.get(n);
  return (
    <div className="space-y-4">
      <button onClick={() => (history.state?.idx ? navigate(-1) : navigate("/"))} className="no-print -ml-1 inline-flex h-10 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Retour</button>
      {d ? <Fiche key={n} d={d} base={base} alertes={<ARevoir alertes={base.alertes(`natinf:${n}`)} />} /> : <Absente n={n} />}
    </div>
  );
}

/** Code inconnu, ou retiré par la dernière publication : le dire, avec son ancien libellé. */
function Absente({ n }: { n: number }) {
  const { data } = useAsync(getChangements, []);
  const c = data?.changes.find((x) => x.n === n && x.type === "suppression");
  if (!c) return <p>Le code {n || ""} ne figure pas dans la liste officielle en vigueur.</p>;
  return (
    <section className="panneau space-y-4 p-5 sm:p-8">
      <div className="flex flex-wrap items-center gap-3"><span className="cartouche line-through" data-teinte="abroge"><span aria-hidden="true">X</span><span>{n}</span></span><span className="etiquette" data-teinte="abroge">Supprimé</span></div>
      <p className="max-w-[60ch] text-lg">{c.q}</p>
      <p className="text-sm text-muted-foreground">Retiré de la liste officielle publiée le {dateFr(data!.publieLe)}. Ne plus utiliser ce code.</p>
    </section>
  );
}

/** Peine relevée dans les articles, tels que rédigés le `jour` des faits s'il est donné. `undefined` tant que les textes chargent, `null` si elle n'est pas certaine. */
function usePeine(d: Infraction, jour: string): PeineAu | undefined {
  const { data } = useAsync(async () => ({ jour, t: await (jour ? getTextesAu(d.repression, jour) : getTextes(d.repression)) }), [d.natinf, jour]);
  return useMemo(() => (data ? peineDans(d, data.t) : undefined), [data, d]);
}

/** Texte applicable au jour des faits : dit ce qui a changé depuis, et rappelle la règle. */
function DateDesFaits({ d, jour, set }: { d: Infraction; jour: string; set: (j: string) => void }) {
  const { data, error } = useAsync(async () => (jour ? { jour, t: await getTextesAu(`${d.definition} ${d.repression}`, jour) } : null), [d.natinf, jour]);
  const anciens = [...new Map((data?.jour === jour ? data.t : []).filter((a) => a.ancien).map((a) => [a.key, a])).values()], connus = anciens.filter((a) => a.texte), absents = anciens.filter((a) => !a.texte);
  return (
    <div className="no-print space-y-3 border-t border-border pt-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 items-center gap-4 text-sm font-medium"><span className="shrink-0">Date des faits</span><input className="champ w-44 min-w-0" type="date" max={jourLocal()} value={jour} onChange={(e) => set(e.target.value)} /></label>
        {jour && <Button variant="ghost" size="sm" onClick={() => set("")}>Revenir à aujourd'hui</Button>}
      </div>
      <div role="status" className="max-w-[70ch] space-y-1 text-sm leading-relaxed text-muted-foreground">
        {!jour ? <p>Pour lire la peine et les articles de ce jour-là</p> : error ? <p className="text-erreur">{error}</p> : data?.jour === jour && <>
          <p className="font-medium text-foreground">{anciens.length ? `${anciens.length} article${anciens.length > 1 ? "s ont" : " a"} changé depuis le ${dateFr(jour)}` : `Mêmes articles le ${dateFr(jour)} qu'aujourd'hui`}</p>
          {connus.length > 0 && <p>Rédaction d'époque affichée plus bas : {connus.map((a) => a.numero).join(", ")}</p>}
          {absents.length > 0 && <p>À lire sur Légifrance, hors de la base ou plus ancien que 10 ans : {absents.map((a, i) => <span key={a.key}>{i > 0 && ", "}<a className="lien" href={a.url} target="_blank" rel="noreferrer">{a.numero}</a></span>)}</p>}
          {anciens.length > 0 && <p>Une loi pénale plus sévère ne s'applique pas aux faits antérieurs. Une loi plus douce s'y applique, sauf condamnation définitive (art. 112-1 du code pénal).</p>}
          <p>La liste officielle ne dit pas si ce code NATINF existait à cette date.</p>
        </>}
      </div>
    </div>
  );
}

function Fiche({ d, base, alertes }: { d: Infraction; base: Base; alertes: ReactNode }) {
  const [copie, setCopie] = useState<"" | "ok" | "ko">("");
  const [c, setC] = useCirconstances();
  const [ouvert, setOuvert] = useState(false), [article, setArticle] = useState("");
  // Téléphone : l'article vient par-dessus, sans perdre sa place. Écran large : il s'ouvre dans la page
  const lire = (cle: string) => (matchMedia("(max-width: 767px)").matches ? setArticle(cle) : ouvrirArticle(cle));
  const r = useAsync(() => getRedaction(d.natinf), [d.natinf]).data;
  const jour = c.date && c.date < jourLocal() ? c.date : "";
  const peine = usePeine(d, jour);
  const navigate = useNavigate();
  const listes = useAsync(getUserLists, [d.natinf]);
  const dossiers = useAsync(() => lister("dossier"), [d.natinf]);
  const modifiables = dossiers.data?.filter((x) => statut(x) !== "verrouillee") ?? [];
  const classerDossier = async (x: Dossier, id: string) => { await enregistrer("dossier", { ...x, fiches: x.fiches.map((f) => (f.id !== id ? f : { ...f, natinfs: f.natinfs.includes(d.natinf) ? f.natinfs.filter((k) => k !== d.natinf) : [...f.natinfs, d.natinf] })), maj: Date.now() }); dossiers.reload(); };
  /** Un seul dossier par journée : la nouvelle fiche rejoint celui du jour s'il existe. */
  const nouvelleDansDossier = async () => {
    const date = jour || jourLocal(), deja = modifiables.find((x) => x.date === date);
    const x = deja ? { ...deja, fiches: [...deja.fiches, nouvelleFiche([d.natinf])], maj: Date.now() } : nouveauDossier(date, undefined, [d.natinf]);
    await enregistrer("dossier", x); navigate(`/dossiers/${x.id}`);
  };
  const favori = listes.data?.find((l) => l.id === "favoris")?.natinfs.includes(d.natinf);
  const basculer = async (id: string) => {
    await toggleInList(id, d.natinf);
    listes.reload();
    // Une liste sert sur le terrain : ses rédactions sont copiées d'avance.
    void copierListe(listes.data?.find((l) => l.id === id)?.natinfs ?? []);
  };
  const copier = () => navigator.clipboard.writeText(texteDuChef(d, c, r?.chefs)).then(() => setCopie("ok"), () => setCopie("ko")).then(() => setTimeout(() => setCopie(""), 2000));

  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-8">
      <header className="panneau space-y-5 p-5 sm:p-8">
        <div className="flex flex-wrap items-center gap-4">
          <Cartouche n={d.natinf} nature={d.nature} classe={d.classe} grand />
          <span className="font-medium text-muted-foreground">{libelleNature(d.nature, d.classe)}</span>
        </div>
        <h1 className="max-w-[60ch] font-sans text-lg leading-normal sm:text-xl">{d.qualification}</h1>
        <Sanction d={d} releve={peine} lire={lire} />
        <VersArticles d={d} releve={peine} lire={lire} />
        <DateDesFaits d={d} jour={jour} set={(date) => setC({ date })} />
        {alertes}
      </header>
      <aside className="no-print relative z-[1] space-y-2 lg:sticky lg:top-28 lg:row-span-2 lg:self-start">
        <div className="flex flex-wrap gap-2">
          <Button className="flex-1 basis-full" onClick={copier}>{copie === "ok" ? <Coche /> : <Copy className="size-4" />}{copie === "ok" ? "Copié" : copie === "ko" ? "Copie refusée" : "Copier le chef de prévention"}</Button>
          <Button variant="outline" size="icon" className="flex-1" aria-label="Favori" aria-pressed={favori} onClick={() => basculer("favoris")}><Star className={favori ? "size-4 fill-current text-primary" : "size-4"} /></Button>
          <Button variant="outline" size="icon" className="flex-1" aria-label="Ajouter à une liste ou à un dossier" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}><ListPlus className="size-4" /></Button>
          <Button variant="outline" size="icon" className="flex-1" aria-label="Comparer à une autre infraction" title="Comparer" asChild><Link to={`/comparer/${d.natinf}`}><GitCompareArrows className="size-4" /></Link></Button>
          <Button variant="outline" size="icon" className="flex-1" aria-label="Télécharger en PDF" onClick={() => exporter(async () => (await import("@/lib/pdf")).pdfInfraction(d, c, r, peine?.peine, jour || undefined))}><Download className="size-4" /></Button>
        </div>
        {ouvert && (
          <ul className="verre verre-dense absolute inset-x-0 z-10 divide-y divide-border rounded-3xl motion-safe:animate-montee">
            {listes.data?.map((l) => (
              <li key={l.id}><label className="flex h-12 items-center gap-3 px-4 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={l.natinfs.includes(d.natinf)} onChange={() => basculer(l.id)} />{l.name}</label></li>
            ))}
            {modifiables.slice(0, 3).flatMap((x) => x.fiches.map((f, k) => ({ x, f, k }))).slice(-5).map(({ x, f, k }) => (
              <li key={f.id}><label className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm"><input type="checkbox" className="size-4 shrink-0 accent-primary" checked={f.natinfs.includes(d.natinf)} onChange={() => classerDossier(x, f.id)} />{dateFr(x.date)}, fiche {k + 1}{f.titre && ` : ${f.titre}`}</label></li>
            ))}
            <li><button type="button" className="flex h-12 w-full items-center gap-3 px-4 text-sm font-medium text-primary focus-visible:-outline-offset-2" onClick={nouvelleDansDossier}><FolderPlus className="size-4" />Nouvelle fiche d'intervention</button></li>
          </ul>
        )}
        <p className="hidden pt-4 text-sm text-muted-foreground lg:block">Une erreur sur cette fiche ? <Link className="lien" to={`/compte?natinf=${d.natinf}`}>La signaler</Link></p>
      </aside>
      <div className="min-w-0 space-y-10">
        <ChefDePrevention d={d} r={r} c={c} set={setC} copier={copier} etat={copie} />
        <Textes titre="Réprimée par" brut={d.repression} jour={jour} ancre />
        <Textes titre="Définie par" brut={d.definition} jour={jour} />
        <Mesures d={d} base={base} peine={peine} r={r} />
        <Voisins d={d} base={base}>
          {r && r.complementaires.length > 0 && (
            <Repli titre="Peines complémentaires" note={r.complementaires.length}>
              <ul className="divide-y divide-border text-sm leading-relaxed">{r.complementaires.map((p) => <li key={p} className="px-5 py-3 sm:px-6">{p}</li>)}</ul>
            </Repli>
          )}
          <MaNote key={d.natinf} n={d.natinf} />
        </Voisins>
        <SourceOfficielle d={d} base={base} jour={jour} cle={peine?.peine.cle}>
          <a className="lien inline-flex items-center gap-1.5" target="_blank" rel="noreferrer" href={`https://www.courdecassation.fr/recherche-judilibre?search_api_fulltext=${encodeURIComponent(d.qualification.split(/[:,-]/)[0].trim().toLowerCase())}`}>Chercher les arrêts sur Judilibre<ExternalLink className="size-3.5" /></a>
        </SourceOfficielle>
        <p className="no-print text-sm text-muted-foreground lg:hidden">Une erreur sur cette fiche ? <Link className="lien" to={`/compte?natinf=${d.natinf}`}>La signaler</Link></p>
      </div>
      <PanneauArticle brut={d.repression} jour={jour} cle={article} fermer={() => setArticle("")} />
    </article>
  );
}

const Chiffre = ({ valeur, nom }: { valeur: string; nom: string }) => <span className="flex items-baseline gap-2"><strong className="text-3xl font-bold tracking-tight tabular-nums sm:text-5xl">{valeur}</strong><span className="text-muted-foreground">{nom}</span></span>;

/** Peine en gros : classe de la contravention, ou phrase unique relevée dans l'article officiel. Sinon, renvoi au texte. */
function Sanction({ d, releve, lire }: { d: Infraction; releve: ReturnType<typeof usePeine>; lire: (cle: string) => void }) {
  const bloc = "space-y-3 border-t border-border pt-5", note = "max-w-[70ch] text-sm leading-relaxed text-muted-foreground";
  if (d.nature === "contravention") {
    const { max, regle } = amendeContravention(d);
    return <div className={bloc}>{max && <Chiffre valeur={`${max.toLocaleString("fr-FR")}\u00a0€`} nom="d'amende au maximum" />}<p className={note}>{regle}</p></div>;
  }
  if (d.nature !== "delit" && d.nature !== "crime") return null;
  if (releve === undefined) return <div className={`${bloc} h-32`} />;
  if (!releve) return <div className={bloc}><p className={note}>Peine à lire dans l'article : elle dépend des circonstances ou de plusieurs textes.</p></div>;
  const { peine: p, source } = releve;
  return (
    <div className={bloc}>
      <p className="flex flex-wrap gap-x-8 gap-y-2">{p.duree && <Chiffre valeur={p.duree} nom={p.prison!.replace(/^.*?(d'emp|de p|de r|de d)/, "$1").replace(/ à perpétuité/, "")} />}{p.amende && <Chiffre valeur={p.amende} nom="d'amende" />}</p>
      <p className={note}>Relevée dans <button type="button" className="lien -my-2 inline py-2" onClick={() => lire(p.cle)}>l'article {source?.numero}</button>, {source?.codeName.toLowerCase()} : « {p.phrase.length > 260 ? `… ${p.phrase.slice(p.phrase.search(/\S+ puni|\S+ passible/i))}` : p.phrase} »</p>
    </div>
  );
}

/** Articles qui portent la peine, sans les règles communes à toutes les infractions. */
const articlesDePeine = (d: Infraction) => { const l = parseRefs(d.repression), propres = l.filter((a) => !REGLES_GENERALES.test(a.key)); return propres.length ? propres : l; };

/** Vers le texte de la peine : les trois premiers articles de répression. Une peine relevée porte déjà son lien dans sa phrase. */
function VersArticles({ d, releve, lire }: { d: Infraction; releve: ReturnType<typeof usePeine>; lire: (cle: string) => void }) {
  const l = articlesDePeine(d);
  if (!l.length || releve || (releve === undefined && d.nature !== "contravention" && d.nature !== "autre")) return null;
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      {l.slice(0, 3).map((a) => <Button key={a.key} variant="outline" size="sm" className="h-11" onClick={() => lire(a.key)}>Lire l'article {a.numero}<ArrowDown className="size-4" /></Button>)}
      {l.length > 3 && <span className="text-sm text-muted-foreground">et {l.length - 3} autre{l.length > 4 && "s"} dans « Réprimée par »</span>}
    </div>
  );
}

/** Fin de fiche : d'où vient ce qu'on vient de lire, et de quand. */
function SourceOfficielle({ d, base, jour, cle, children }: { d: Infraction; base: Base; jour: string; cle?: string; children: ReactNode }) {
  const { data } = useAsync(() => (jour ? getTextesAu(d.repression, jour) : getTextes(d.repression)), [d.natinf, jour]);
  const vise = cle ?? articlesDePeine(d)[0]?.key, a = data?.find((x) => x.key === vise);
  const ligne = "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3";
  return (
    <section className="space-y-3 border-t border-border pt-6 text-sm">
      <h2>Source officielle</h2>
      <dl className="divide-y divide-border">
        <div className={ligne}><dt>Code et libellé : liste NATINF, ministère de la Justice</dt><dd className="text-muted-foreground">publiée le {dateFr(base.publieLe)}</dd></div>
        {base.veille.textesAu && <div className={ligne}><dt>Textes de loi : base LEGI de Légifrance</dt><dd className="text-muted-foreground">à jour au {dateFr(base.veille.textesAu)}</dd></div>}
      </dl>
      <p className="flex flex-wrap gap-x-6 gap-y-1 [&>a]:min-h-11">
        {a && <a className="lien inline-flex items-center gap-1.5" href={a.url} target="_blank" rel="noreferrer">Article {a.numero} sur Légifrance<ExternalLink className="size-3.5" /></a>}
        {children}
      </p>
    </section>
  );
}

const TEINTES: Record<Statut, string> = { oui: "c14", possible: "c14", verifier: "c5", non: "abroge" };
const refArticle = (cle: string) => cle.replace("C.P.P:", "art. ").replace("C.ROUTE:", "art. ").replace("C.PENAL:", "art. ").replace("C.ELECTORAL:", "art. ").replace("C.ENVIR:", "art. ").replace("LOI DU 29/07/1881:", "art. ").replace(/([LRD])(\d)/, "$1. $2") + (cle.startsWith("C.ROUTE") ? " code de la route" : cle.startsWith("C.PENAL") ? " code pénal" : cle.startsWith("C.ELECTORAL") ? " code électoral" : cle.startsWith("C.ENVIR") ? " code de l'environnement" : cle.startsWith("LOI") ? " loi de 1881" : " CPP");
const Ligne = ({ nom, detail, article, children }: { nom: string; detail: ReactNode; article?: string; children?: ReactNode }) => (
  <li className="grid gap-x-4 gap-y-1.5 px-5 py-3.5 sm:grid-cols-[12rem_7rem_1fr] sm:items-baseline sm:px-6">
    <span className="font-semibold">{nom}</span><span>{children}</span>
    <span className="text-sm leading-relaxed text-muted-foreground">{detail}{article && <span className="whitespace-nowrap"> ({refArticle(article)})</span>}</span>
  </li>
);

/** Ligne tirée d'un article : sa phrase est citée telle quelle, entre guillemets. */
const Officiel = ({ c }: { c: Controle }) => (
  <Ligne nom={c.nom} detail={<>{c.detail}{c.detail && c.citation && ". "}{c.citation && <q>{c.citation.replace(/\s*[.;]$/, "")}</q>}</>} article={c.article}><span className="etiquette" data-teinte={c.statut === "oui" ? "delit" : TEINTES[c.statut]}>{c.mot}</span></Ligne>
);

/** Ce que l'infraction permet : couleur et mot, avec l'article qui le fonde. */
function Mesures({ d, base, peine, r }: { d: Infraction; base: Base; peine: ReturnType<typeof usePeine>; r?: Redaction }) {
  const textes = useAsync(() => getTextesParCle(["C.P.P:706-55", "C.ROUTE:R121-6", "C.ROUTE:L232-3", "C.P.P:706-73"]), []).data;
  const cites = useAsync(() => getTextes(`${d.definition} ${d.repression}`), [d.natinf]).data;
  if (d.nature === "autre" || peine === undefined || !textes || !cites) return null;
  const points = Number(r?.controles.find(([nom]) => /points/i.test(nom))?.[1]) || undefined;
  const lus = [...cites, textes[2]].map((a) => ({ key: a.key, texte: a.texte?.texte ?? "" })), route = controles(d, lus, points), afd = forfaitaire(d, lus);
  const notes = [r?.observations, r?.mesures].map((t) => noteSure(t ?? "")).filter(Boolean);
  const liste = mesures(d, peine?.peine, { adn: textes[0]?.texte?.texte, sansInterception: textes[1]?.texte?.texte, organisee: textes[3]?.texte?.texte, repression: lus });
  const refus = (d.nature === "delit" || d.nature === "crime") && !personneMorale(d) ? ([[25639, "Refus des relevés signalétiques", "Empreintes et photographies"], [23955, "Refus du prélèvement externe", "Comparaison avec les traces relevées"]] as const).filter(([n]) => base.get(n)) : [];
  return (
    <section className="space-y-4">
      <h2>Mesures possibles</h2>
      <div className="panneau overflow-hidden">
        <ul className="divide-y divide-border">
          {liste.map((m) => <Ligne key={m.nom} nom={m.nom} detail={m.detail} article={m.article}><span className="etiquette" data-teinte={TEINTES[m.statut]}>{m.mot}</span></Ligne>)}
          {afd && <Officiel c={afd} />}
          {regles(d).map(([nom, detail, article]) => <Ligne key={nom} nom={nom} detail={<span className="text-foreground">{detail}</span>} article={article} />)}
        </ul>
      </div>
      {refus.length > 0 && (
        <Repli titre="Si la personne refuse" note={`${refus.length} délit${refus.length > 1 ? "s" : ""}`}>
          <ul className="divide-y divide-border">
            {refus.map(([n, nom, detail]) => { const f = base.get(n)!; return (
              <li key={n}><Link to={`/infraction/${n}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-6"><Cartouche n={n} nature={f.nature} classe={f.classe} /><span><span className="block font-semibold">{nom}</span><span className="text-sm text-muted-foreground">{detail}</span></span></Link></li>
            ); })}
          </ul>
          <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground sm:px-6">Un an d'emprisonnement et 15 000 € d'amende (art. 55-1 CPP). Prévenir la personne avant de constater le refus.</p>
        </Repli>
      )}
      {route.length > 0 && (
        <div className="panneau overflow-hidden">
          <h3 className="border-b border-border px-5 py-3 font-semibold sm:px-6">Contrôles routiers</h3>
          <ul className="divide-y divide-border">
            {route.map((c) => <Officiel key={c.nom} c={c} />)}
          </ul>
        </div>
      )}
      {notes.length > 0 && (
        <Repli titre="Notes pratiques" note="Conseils sans article de loi">
          {notes.map((t) => <p key={t} className="max-w-[80ch] whitespace-pre-line px-5 py-4 text-sm leading-relaxed sm:px-6 [&+p]:border-t [&+p]:border-border">{t}</p>)}
        </Repli>
      )}
    </section>
  );
}

function LignesVoisins({ n, items, differences }: { n: number; items: Voisin[]; differences?: boolean }) {
  return (
    <ul className="divide-y divide-border">
      {items.map(({ r, differe }) => (
        <li key={r[0]} className="flex items-center"><Link to={`/infraction/${r[0]}`} className="flex min-w-0 flex-1 flex-col gap-2 px-4 py-4 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:flex-row sm:gap-5 sm:px-6">
          <span className="shrink-0"><Cartouche n={r[0]} nature={r[1]} classe={r[2]} /></span>
          <span className="min-w-0 flex-1 space-y-2 sm:pt-1"><span className="libelle block">{r[3]}</span>
            {differences && differe.length > 0 && <span className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">En plus : {differe.slice(0, 4).map((m) => <span key={m} className="etiquette" data-teinte="c5">{m.toLowerCase()}</span>)}</span>}</span>
        </Link><Link to={`/comparer/${n}/${r[0]}`} aria-label={`Comparer avec ${r[0]}`} title="Comparer" className="mr-3 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"><GitCompareArrows className="size-4" /></Link></li>
      ))}
    </ul>
  );
}
function ListeVoisins({ n, titre, note, items, differences }: { n: number; titre: string; note: string; items: Voisin[]; differences?: boolean }) {
  if (!items.length) return null;
  return (
    <section className="space-y-3">
      <h2>{titre}</h2>
      <p className="text-sm text-muted-foreground">{note}</p>
      <div className="panneau overflow-hidden"><LignesVoisins n={n} items={items} differences={differences} /></div>
    </section>
  );
}
/** `children` : autres blocs repliés, groupés avec les infractions proches. */
function Voisins({ d, base, children }: { d: Infraction; base: Base; children: ReactNode }) {
  const [v, setV] = useState<ReturnType<typeof voisins>>();
  // Première comparaison de toute la liste : environ 0,3 s, donc après l'affichage de la fiche.
  useEffect(() => { const t = setTimeout(() => setV(voisins(base.rows, d.natinf)), 60); return () => clearTimeout(t); }, [base, d]);
  return <>
    {v && <ListeVoisins n={d.natinf} titre="À ne pas confondre" note="Libellés presque identiques : vérifiez la circonstance qui change." items={v.confondre} differences />}
    <div className="space-y-3">
      {v && v.proches.length > 0 && <Repli titre="Infractions proches" note={v.proches.length}><LignesVoisins n={d.natinf} items={v.proches} /></Repli>}
      {children}
    </div>
  </>;
}

function Textes({ titre, brut, jour, ancre }: { titre: string; brut: string; jour: string; ancre?: boolean }) {
  const { data } = useAsync(() => (jour ? getTextesAu(brut, jour) : getTextes(brut)), [brut, jour]);
  return (
    <section className="space-y-3">
      <h2>{titre}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{brut || "Non précisé dans la liste officielle"}</p>
      {data && data.length > 0 && <div className="panneau divide-y divide-border overflow-hidden">{data.map((a) => <Article key={a.key} a={a} ancre={ancre} />)}</div>}
    </section>
  );
}
