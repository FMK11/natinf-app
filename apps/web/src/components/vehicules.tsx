import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ZoomIn } from "lucide-react";
import { Cartouche } from "@/components/commun";
import { Visionneuse } from "@/components/visionneuse";
import { CATEGORIES, CONTROLES, image, photo, type IdPhoto } from "@/data/vehicules";
import { useBase } from "@/lib/hooks";
import { cn } from "@/lib/utils";

export function Photo({ id, className = "aspect-[3/2]" }: { id: IdPhoto; className?: string }) {
  const p = photo(id), [grande, setGrande] = useState(false);
  const legende = <>{p.modele}. Photo : <a className="underline underline-offset-2" href={p.url} target="_blank" rel="noreferrer">{p.auteur}</a>, {p.licence}</>;
  return (
    <figure className="min-w-0 flex-1">
      <button type="button" onClick={() => setGrande(true)} aria-label={`Agrandir la photo : ${p.modele}`} className="relative block w-full cursor-zoom-in focus-visible:-outline-offset-2">
        <img src={image(id)} alt="" loading="lazy" decoding="async" className={cn("w-full bg-muted object-cover", className)} />
        <span aria-hidden="true" className="no-print absolute bottom-2 right-2 grid size-9 place-items-center rounded-full border border-border bg-card"><ZoomIn className="size-4" /></span>
      </button>
      <figcaption className="px-5 pt-2 text-xs leading-relaxed text-muted-foreground">{legende}</figcaption>
      {grande && <Visionneuse src={image(id)} titre={p.modele} legende={legende} fermer={() => setGrande(false)} />}
    </figure>
  );
}


/** Codes NATINF du véhicule : plaque et libellé, vers la fiche. */
export function Codes({ codes }: { codes: number[] }) {
  const { data: base } = useBase();
  return (
    <ul className="space-y-1">
      {codes.map((n) => { const f = base?.get(n); return f && <li key={n}><Link to={`/infraction/${n}`} className="-mx-2 flex min-h-11 flex-col gap-2 rounded-xl px-2 py-2 hover:bg-muted/60"><span><Cartouche n={n} nature={f.nature} classe={f.classe} /></span><span className="libelle text-sm">{f.qualification}</span></Link></li>; })}
    </ul>
  );
}
export const Rubrique = ({ titre, children }: { titre: string; children: ReactNode }) => <section className="space-y-3"><h2>{titre}</h2>{children}</section>;
const Table = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="panneau divide-y divide-border overflow-hidden text-sm">
    {items.map(([k, v]) => <div key={k} className="grid gap-x-4 gap-y-1 px-5 py-3.5 sm:grid-cols-[14rem_1fr]"><dt className="font-semibold">{k}</dt><dd className="max-w-prose leading-relaxed text-muted-foreground">{v}</dd></div>)}
  </dl>
);
const Delai = ({ nom, valeur }: { nom: string; valeur: string }) => <div><dt className="text-sm text-muted-foreground">{nom}</dt><dd className="text-2xl font-bold tracking-tight tabular-nums">{valeur}</dd></div>;

/** Les délais d'un coup d'œil. Une ligne mène à la carte du véhicule, avec sa photo et ses codes. */
const EnBref = () => {
  const aller = (i: number) => { const c = document.getElementById(`ct-${i}`); c?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); c?.focus({ preventScroll: true }); };
  return (
    <div className="panneau overflow-hidden text-sm">
      <div aria-hidden className="grid grid-cols-[1fr_4.5rem_4rem] gap-x-3 px-5 py-3 text-muted-foreground"><span>Véhicule</span><span>Premier</span><span>Puis</span></div>
      <ul className="divide-y divide-border border-t border-border">
        {CONTROLES.map((c, i) => <li key={c.nom}><button type="button" onClick={() => aller(i)} className="grid min-h-12 w-full grid-cols-[1fr_4.5rem_4rem] items-center gap-x-3 px-5 py-2.5 text-left hover:bg-muted/60 focus-visible:-outline-offset-2"><span>{c.nom}</span><span className="font-semibold tabular-nums"><span className="sr-only">premier contrôle : </span>{c.premier}</span><span className="font-semibold tabular-nums"><span className="sr-only">puis tous les </span>{c.ensuite}</span></button></li>)}
      </ul>
    </div>
  );
};

export function ControleTechnique() {
  return (
    <>
      <EnBref />
      <ul className="grid gap-4 sm:grid-cols-2">
        {CONTROLES.map((c, i) => (
          <li key={c.nom} id={`ct-${i}`} tabIndex={-1} className="scroll-mt-28 outline-none panneau flex flex-col overflow-hidden">
            {c.photo && <Photo id={c.photo} />}
            <div className="flex flex-1 flex-col gap-4 p-5">
              <div><h2 className="font-sans text-lg font-semibold leading-snug">{c.nom}</h2><p className="text-sm text-muted-foreground">{c.categorie}</p></div>
              <dl className="flex flex-wrap gap-x-8 gap-y-2"><Delai nom="Premier contrôle" valeur={c.premier} /><Delai nom="Puis tous les" valeur={c.ensuite} /></dl>
              <p className="text-sm leading-relaxed text-muted-foreground">{c.precision} (art. {c.article}){c.note && `. ${c.note}`}</p>
              <div className="mt-auto"><Codes codes={c.codes} /></div>
            </div>
          </li>
        ))}
      </ul>
      <Rubrique titre="Deux-roues et catégorie L : calendrier de départ">
        <Table items={[
          ["Immatriculé avant 2017", "Premier contrôle au plus tard le 31 décembre 2024"],
          ["Immatriculé de 2017 à 2019", "Premier contrôle en 2025"],
          ["Immatriculé en 2020 ou 2021", "Premier contrôle en 2026"],
          ["Immatriculé depuis 2022", "Règle normale : dans les 6 mois avant les 5 ans"],
          ["Date précise", "Dans les 4 mois après l'anniversaire de la première mise en circulation, sans dépasser le 31 décembre de l'année prévue (art. 43 de l'arrêté du 23 octobre 2023)"],
        ]} />
      </Rubrique>
      <Rubrique titre="Lire le résultat">
        <Table items={[
          ["A, favorable", "Aucune défaillance majeure ou critique"],
          ["S, défaillance majeure", "Contrôle valable 2 mois. Contre-visite dans ce délai"],
          ["R, défaillance critique", "Contrôle valable le jour même seulement. Contre-visite dans les 2 mois"],
          ["Vente du véhicule", "Contrôle de moins de 6 mois si le véhicule a dépassé l'âge du premier contrôle : 4 ans, ou 5 ans en catégorie L"],
          ["Véhicule de collection", "Contrôle tous les 5 ans, sauf vente"],
          ["Sanction", "Contravention de 4e classe. Immobilisation et mise en fourrière possibles (art. R. 323-1)"],
        ]} />
      </Rubrique>
      <Rubrique titre="Véhicules dispensés">
        <Table items={[
          ["Armées", "Véhicules et matériels spéciaux"],
          ["Séries diplomatiques", "Et séries assimilées, et série spéciale FFECSA"],
          ["Collection, 3,5 t au plus", "Seulement si la mise en circulation date d'avant le 1er janvier 1960"],
          ["Collection, plus de 3,5 t", "Tous"],
          ["Moto d'enduro ou de trial", "Si son propriétaire a une licence de la fédération sportive délégataire (art. R. 323-3)"],
        ]} />
      </Rubrique>
    </>
  );
}

export function CategoriesVehicules() {
  return (
    <>
      <Rubrique titre="La carte grise tranche">
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">Deux motos d'allure identique peuvent être en A2 et en A3 : la photo aide, le certificat d'immatriculation décide.</p>
        <Table items={[["Case J", "Catégorie du véhicule, par exemple L3e"], ["Case P.1", "Cylindrée, en cm³"], ["Case P.2", "Puissance, en kW"]]} />
        <Link className="lien inline-flex min-h-11 items-center text-sm" to="/outils/carteGrise">Toutes les cases de la carte grise</Link>
      </Rubrique>
      <ul className="grid gap-4 sm:grid-cols-2">
        {CATEGORIES.map((c) => (
          <li key={c.sigle} className="panneau flex flex-col overflow-hidden">
            {c.photos.length > 0 && <div className="flex gap-px">{c.photos.map((id) => <Photo key={id} id={id} />)}</div>}
            <div className="flex flex-1 flex-col gap-4 p-5">
              <div><p className="text-2xl font-bold tracking-tight">{c.sigle}</p><h2 className="font-sans text-base font-semibold leading-snug">{c.nom}</h2></div>
              <dl className="space-y-2 text-sm">{[...c.reperes, ...(c.permis ? [["Permis", c.permis] as [string, string]] : [])].map(([k, v]) => <div key={k} className="grid grid-cols-[8.5rem_1fr] gap-x-3"><dt className="text-muted-foreground">{k}</dt><dd>{v}</dd></div>)}</dl>
              <p className="mt-auto text-sm text-muted-foreground">Art. R. 311-1, {c.article}</p>
            </div>
          </li>
        ))}
      </ul>
      <Rubrique titre="Contrôle technique"><p className="max-w-prose text-sm leading-relaxed text-muted-foreground">Toutes ces catégories y sont soumises : à 5 ans, puis tous les 3 ans. <Link className="lien" to="/outils/controleTechnique">Voir les délais et les codes NATINF</Link></p></Rubrique>
    </>
  );
}
