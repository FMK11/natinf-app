import { ChevronDown, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { Cartouche, Etat, Repli } from "@/components/commun";
import { NOUVELLES_LOIS, type Changement, type NouvelleLoi } from "@/data/nouvelles-lois";
import { reference } from "@/lib/articles";
import { plusMois } from "@/lib/calculs";
import { jourLocal } from "@/lib/carnet";
import { dateFr, type Base } from "@/lib/data";
import { useBase } from "@/lib/hooks";

function Point({ c, base }: { c: Changement; base: Base }) {
  const fiches = c.codes.flatMap((n) => base.get(n) ?? []);
  return (
    <li className="space-y-2 px-5 py-4 text-sm leading-relaxed sm:px-6">
      <h3 className="text-base font-semibold leading-snug">{c.titre}</h3>
      <dl className="grid max-w-prose grid-cols-[3.5rem_1fr] gap-x-3 gap-y-1">
        {c.avant && <><dt className="text-muted-foreground">Avant</dt><dd className="text-muted-foreground"><q>{c.avant}</q></dd></>}
        <dt className="font-semibold">{c.avant ? "Après" : "Ajouté"}</dt><dd><q>{c.apres.replace(/ ;$/, "")}</q></dd>
      </dl>
      <p className="text-muted-foreground">{reference(c.article)}</p>
      {fiches.length > 0 && <ul className="flex flex-wrap gap-x-3">{fiches.map((f) => <li key={f.natinf}><Link to={`/infraction/${f.natinf}`} aria-label={`${f.natinf} ${f.qualification}`} className="inline-flex min-h-11 items-center rounded-lg"><Cartouche n={f.natinf} nature={f.nature} classe={f.classe} /></Link></li>)}</ul>}
      {c.memento && <p><Link className="lien inline-flex min-h-11 items-center" to={`/mementos/${c.memento}`}>Voir les infractions dans le mémento</Link></p>}
    </li>
  );
}

function Texte({ l, base, ouvert }: { l: NouvelleLoi; base: Base; ouvert?: boolean }) {
  return (
    <Repli titre={dateFr(l.vigueur)} detail={`${l.nature} n° ${l.numero} du ${dateFr(l.date)} ${l.objet}`} ouvert={ouvert}>
      <ul className="divide-y divide-border">{l.points.map((c) => <Point key={c.titre} c={c} base={base} />)}</ul>
      {l.jorf && <p className="border-t border-border px-5 py-2 text-sm sm:px-6"><a className="lien inline-flex min-h-11 items-center gap-1.5" href={`https://www.legifrance.gouv.fr/jorf/id/${l.jorf}`} target="_blank" rel="noreferrer">Texte complet sur Légifrance<ExternalLink className="size-3.5" /></a></p>}
    </Repli>
  );
}

export function NouvellesLoisPage() {
  const { data: base, ...etat } = useBase();
  if (!base) return <Etat {...etat} />;
  const jour = jourLocal(), limite = plusMois(jour, -6), venir = NOUVELLES_LOIS.filter((l) => l.vigueur > jour).reverse(), passees = NOUVELLES_LOIS.filter((l) => l.vigueur <= jour);
  const recentes = passees.filter((l) => l.vigueur > limite), anciennes = passees.filter((l) => l.vigueur <= limite);
  const liste = (textes: NouvelleLoi[], ouvert?: boolean) => <div className="space-y-3">{textes.map((l) => <Texte key={l.numero + l.vigueur} l={l} base={base} ouvert={ouvert} />)}</div>;
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1>Nouvelles lois</h1>
        <p className="max-w-prose text-sm text-muted-foreground">Sélection des changements utiles à la police depuis juin 2025, classés par date d'entrée en vigueur. Les codes créés, modifiés ou supprimés sont dans <Link className="lien" to="/changements">Derniers changements</Link>.</p>
      </div>
      {venir.length > 0 && <section className="space-y-3"><h2>À venir</h2>{liste(venir, true)}</section>}
      <section className="space-y-3">
        <div><h2>En vigueur</h2><p className="text-sm text-muted-foreground">Depuis moins de 6 mois</p></div>
        {recentes.length ? liste(recentes) : <p className="panneau p-5 text-sm text-muted-foreground">Aucun changement depuis 6 mois.</p>}
      </section>
      {anciennes.length > 0 && <details className="group/anciennes space-y-3">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg font-semibold [&::-webkit-details-marker]:hidden">Plus anciennes ({anciennes.length})<ChevronDown className="size-4 text-muted-foreground transition-transform duration-200 group-open/anciennes:rotate-180 motion-reduce:transition-none" /></summary>
        {liste(anciennes)}
      </details>}
    </div>
  );
}
