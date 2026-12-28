import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Download, ExternalLink, ListPlus, Star } from "lucide-react";
import { ARevoir, Article, Cartouche, Etat } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { compterConsultation } from "@/lib/compte";
import { ChefDePrevention, useCirconstances } from "@/components/prevention";
import { peineRelevee } from "@/lib/peines";
import { texteDuChef } from "@/lib/prevention";
import { AMENDE_MAX, getTextes, libelleNature, type Infraction } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { getUserLists, toggleInList } from "@/lib/lists";

export function InfractionPage() {
  const n = Number(useParams().natinf);
  const { data: base, ...etat } = useBase();
  const navigate = useNavigate();
  useEffect(() => { if (n) compterConsultation(n); }, [n]);
  if (!base) return <Etat {...etat} />;
  const d = base.get(n);
  return (
    <div className="space-y-4">
      <button onClick={() => (history.state?.idx ? navigate(-1) : navigate("/"))} className="no-print -ml-1 inline-flex h-10 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Retour</button>
      {d ? <Fiche key={n} d={d} alertes={<ARevoir alertes={base.alertes(`natinf:${n}`)} />} /> : <p>Le code {n || ""} ne figure pas dans la liste officielle en vigueur.</p>}
    </div>
  );
}

function Fiche({ d, alertes }: { d: Infraction; alertes: React.ReactNode }) {
  const [copie, setCopie] = useState<"" | "ok" | "ko">("");
  const [c, setC] = useCirconstances();
  const [ouvert, setOuvert] = useState(false);
  const listes = useAsync(getUserLists, [d.natinf]);
  const favori = listes.data?.find((l) => l.id === "favoris")?.natinfs.includes(d.natinf);
  const basculer = async (id: string) => { await toggleInList(id, d.natinf); listes.reload(); };
  const copier = () => navigator.clipboard.writeText(texteDuChef(d, c)).then(() => setCopie("ok"), () => setCopie("ko")).then(() => setTimeout(() => setCopie(""), 2000));

  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-8">
      <header className="space-y-5 rounded-[2rem] bg-panneau p-5 text-white ring-border dark:ring-1 sm:p-8">
        <div className="flex flex-wrap items-center gap-4">
          <Cartouche n={d.natinf} nature={d.nature} classe={d.classe} grand />
          <span className="font-medium text-white/80">{libelleNature(d.nature, d.classe)}</span>
        </div>
        <h1 className="max-w-[60ch] font-sans text-lg leading-normal sm:text-xl">{d.qualification}</h1>
        <Sanction d={d} />
        {alertes}
      </header>
      <aside className="no-print relative z-[1] space-y-2 lg:sticky lg:top-28 lg:row-span-2 lg:self-start">
        <div className="flex flex-wrap gap-2">
          <Button className="flex-1 basis-full" onClick={copier}>{copie === "ok" ? <Check className="size-4" /> : <Copy className="size-4" />}{copie === "ok" ? "Copié" : copie === "ko" ? "Copie refusée" : "Copier le chef de prévention"}</Button>
          <Button variant="outline" size="icon" className="flex-1" aria-label="Favori" aria-pressed={favori} onClick={() => basculer("favoris")}><Star className={favori ? "size-4 fill-current text-primary" : "size-4"} /></Button>
          <Button variant="outline" size="icon" className="flex-1" aria-label="Ajouter à une liste" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}><ListPlus className="size-4" /></Button>
          <Button variant="outline" size="icon" className="flex-1" aria-label="Télécharger en PDF" onClick={async () => (await import("@/lib/pdf")).pdfInfraction(d)}><Download className="size-4" /></Button>
        </div>
        {ouvert && (
          <ul className="verre verre-dense absolute inset-x-0 z-10 divide-y divide-border rounded-3xl motion-safe:animate-montee">
            {listes.data?.map((l) => (
              <li key={l.id}><label className="flex h-12 items-center gap-3 px-4 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={l.natinfs.includes(d.natinf)} onChange={() => basculer(l.id)} />{l.name}</label></li>
            ))}
          </ul>
        )}
        <p className="hidden pt-4 text-sm text-muted-foreground lg:block">Une erreur sur cette fiche ? <Link className="lien" to={`/compte?natinf=${d.natinf}`}>La signaler</Link></p>
      </aside>
      <div className="min-w-0 space-y-10">
      <ChefDePrevention d={d} c={c} set={setC} copier={copier} etat={copie} />
      <Textes titre="Définie par" brut={d.definition} />
      <Textes titre="Réprimée par" brut={d.repression} />
      <section className="space-y-2 text-sm">
        <h2>Jurisprudence</h2>
        <a className="lien inline-flex items-center gap-1.5" target="_blank" rel="noreferrer" href={`https://www.courdecassation.fr/recherche-judilibre?search_api_fulltext=${encodeURIComponent(d.qualification.split(/[:,-]/)[0].trim().toLowerCase())}`}>Chercher les arrêts sur Judilibre<ExternalLink className="size-3.5" /></a>
      </section>
      <p className="no-print text-sm text-muted-foreground lg:hidden">Une erreur sur cette fiche ? <Link className="lien" to={`/compte?natinf=${d.natinf}`}>La signaler</Link></p>
      </div>
    </article>
  );
}

const Chiffre = ({ valeur, nom }: { valeur: string; nom: string }) => <span className="flex items-baseline gap-2"><strong className="text-3xl font-bold tracking-tight tabular-nums text-or sm:text-5xl">{valeur}</strong><span className="text-white/80">{nom}</span></span>;

/** Peine en gros : classe de la contravention, ou phrase unique relevée dans l'article officiel. Sinon, renvoi au texte. */
function Sanction({ d }: { d: Infraction }) {
  const { data } = useAsync(() => getTextes(d.repression), [d.natinf]);
  const bloc = "space-y-3 border-t border-white/15 pt-5", note = "max-w-[70ch] text-sm leading-relaxed text-white/75";
  if (d.nature === "contravention" && AMENDE_MAX[d.classe]) return (
    <div className={bloc}><Chiffre valeur={`${AMENDE_MAX[d.classe].toLocaleString("fr-FR")}\u00a0€`} nom="d'amende au maximum" /><p className={note}>Personne physique, article 131-13 du code pénal, sauf texte particulier</p></div>
  );
  if (d.nature !== "delit" && d.nature !== "crime") return null;
  if (!data) return <div className={`${bloc} h-32`} />;
  // Un article de répression absent de la base peut porter une autre peine : ne rien affirmer
  const p = data.every((a) => a.texte) ? peineRelevee(d, data.map((a) => ({ key: a.key, texte: a.texte!.texte }))) : undefined;
  if (!p) return <div className={bloc}><p className={note}>Peine à lire dans les articles de répression, plus bas : elle dépend des circonstances ou de plusieurs textes.</p></div>;
  const source = data.find((a) => a.key === p.cle)!;
  return (
    <div className={bloc}>
      <p className="flex flex-wrap gap-x-8 gap-y-2">{p.duree && <Chiffre valeur={p.duree} nom={p.prison!.replace(/^.*?(d'emp|de r|de d)/, "$1").replace(/ à perpétuité/, "")} />}{p.amende && <Chiffre valeur={p.amende} nom="d'amende" />}</p>
      <p className={note}>Relevée dans l'article {source.numero}, {source.codeName.toLowerCase()} : « {p.phrase.length > 260 ? `… ${p.phrase.slice(p.phrase.search(/\S+ puni|\S+ passible/i))}` : p.phrase} »</p>
    </div>
  );
}

function Textes({ titre, brut }: { titre: string; brut: string }) {
  const { data } = useAsync(() => getTextes(brut), [brut]);
  return (
    <section className="space-y-3">
      <h2>{titre}</h2>
      <p className="text-sm leading-relaxed text-muted-foreground">{brut || "Non précisé dans la liste officielle"}</p>
      {data && data.length > 0 && <div className="panneau divide-y divide-border overflow-hidden">{data.map((a) => <Article key={a.key} a={a} />)}</div>}
    </section>
  );
}
