import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Copy, Download, ExternalLink, ListPlus, Star } from "lucide-react";
import { ARevoir, Article, Cartouche, Etat, NatureLabel } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { compterConsultation } from "@/lib/compte";
import { AMENDE_MAX, formulePv, getTextes, type Infraction } from "@/lib/data";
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
  const [ouvert, setOuvert] = useState(false);
  const listes = useAsync(getUserLists, [d.natinf]);
  const favori = listes.data?.find((l) => l.id === "favoris")?.natinfs.includes(d.natinf);
  const basculer = async (id: string) => { await toggleInList(id, d.natinf); listes.reload(); };
  const copier = () => navigator.clipboard.writeText(formulePv(d)).then(() => setCopie("ok"), () => setCopie("ko")).then(() => setTimeout(() => setCopie(""), 2000));

  return (
    <article className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-x-12">
      <header className="space-y-5">
        <div className="flex items-center gap-4">
          <Cartouche n={d.natinf} nature={d.nature} grand />
          <NatureLabel nature={d.nature} classe={d.classe} />
        </div>
        <h1 className="max-w-[60ch] font-sans text-lg leading-normal sm:text-xl">{d.qualification}</h1>
        {d.nature === "contravention" && AMENDE_MAX[d.classe] && (
          <p className="text-sm text-muted-foreground">Amende maximale pour une personne physique : <strong className="font-semibold text-foreground">{AMENDE_MAX[d.classe].toLocaleString("fr-FR")}&nbsp;€</strong> (art. 131-13 du code pénal), sauf texte particulier</p>
        )}
        {alertes}
      </header>
      <aside className="no-print space-y-2 lg:sticky lg:top-6 lg:row-span-2 lg:self-start">
        <div className="flex gap-2 lg:flex-wrap">
          <Button className="flex-1 lg:basis-full" onClick={copier}>{copie === "ok" ? <Check className="size-4" /> : <Copy className="size-4" />}{copie === "ok" ? "Copié" : copie === "ko" ? "Copie refusée par le navigateur" : "Copier pour le PV"}</Button>
          <Button variant="outline" size="icon" className="lg:flex-1" aria-label="Favori" aria-pressed={favori} onClick={() => basculer("favoris")}><Star className={favori ? "size-4 fill-current text-primary" : "size-4"} /></Button>
          <Button variant="outline" size="icon" className="lg:flex-1" aria-label="Ajouter à une liste" aria-expanded={ouvert} onClick={() => setOuvert(!ouvert)}><ListPlus className="size-4" /></Button>
          <Button variant="outline" size="icon" className="lg:flex-1" aria-label="Télécharger en PDF" onClick={async () => (await import("@/lib/pdf")).pdfInfraction(d)}><Download className="size-4" /></Button>
        </div>
        {ouvert && (
          <ul className="panneau divide-y divide-border motion-safe:animate-apparition">
            {listes.data?.map((l) => (
              <li key={l.id}><label className="flex h-12 items-center gap-3 px-4 text-sm"><input type="checkbox" className="size-4 accent-primary" checked={l.natinfs.includes(d.natinf)} onChange={() => basculer(l.id)} />{l.name}</label></li>
            ))}
          </ul>
        )}
        <p className="hidden pt-4 text-sm text-muted-foreground lg:block">Une erreur sur cette fiche ? <Link className="lien" to={`/compte?natinf=${d.natinf}`}>La signaler</Link></p>
      </aside>
      <div className="min-w-0 space-y-10">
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
