import { Link, useParams } from "react-router-dom";
import { Download, Printer } from "lucide-react";
import { ARevoir, Article, Etat, Fiches, Liens, Retour } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { icone } from "@/data/icones";
import { SUITES, ajouts, croissant, grouper, reglesAu, sources, type Groupe, type Regle } from "@/data/regles";
import { exporter } from "@/lib/exports";
import { reference } from "@/lib/articles";
import { useAsync, useBase } from "@/lib/hooks";
import { jourLocal } from "@/lib/carnet";
import { useMementos } from "@/lib/mementos";
import { getTextesParCle, type Base, type Infraction } from "@/lib/data";

/** Du plus petit au plus grand numéro, quel que soit l'ordre enregistré. */
const fiches = (base: Base, natinfs: number[]) => croissant(natinfs).map((n) => base.get(n)).filter((x): x is Infraction => Boolean(x));

function Regles({ regles }: { regles: Regle[] }) {
  return (
    <section className="space-y-3">
      <h2>Ce que dit la loi</h2>
      <dl className="panneau divide-y divide-border overflow-hidden">
        {regles.map((r) => (
          <div key={r.titre} className="grid gap-x-6 gap-y-1 px-5 py-4 sm:grid-cols-[8rem_1fr]">
            <dt className="text-2xl font-bold tracking-tight tabular-nums">{r.valeur}</dt>
            <dd className="max-w-prose space-y-1.5 text-sm leading-relaxed">
              <p className="font-semibold">{r.titre}</p>
              <p className="text-muted-foreground"><q>{r.citation}</q> ({reference(r.article)})</p>
              {r.note && <p>{r.note}</p>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Textes({ id }: { id: string }) {
  const { data } = useAsync(() => getTextesParCle(sources(id)), [id]);
  return data && <section className="no-print space-y-3"><h2>Textes appliqués</h2><div className="panneau divide-y divide-border overflow-hidden">{data.map((a) => <Article key={a.key} a={a} />)}</div></section>;
}

function Groupes({ groupes, base }: { groupes: Groupe[]; base: Base }) {
  const aller = (i: number) => { const e = document.getElementById(`groupe-${i}`); e?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); e?.focus({ preventScroll: true }); };
  return (
    <>
      <nav aria-label="Rubriques du mémento" className="no-print panneau divide-y divide-border overflow-hidden text-sm">
        {groupes.map((g, i) => <button key={g.titre} type="button" onClick={() => aller(i)} className="flex min-h-12 w-full items-center justify-between gap-4 px-5 py-2.5 text-left hover:bg-muted/60 focus-visible:-outline-offset-2"><span>{g.titre}</span><span className="tabular-nums text-muted-foreground">{g.natinfs.length}</span></button>)}
      </nav>
      {groupes.map((g, i) => <section key={g.titre} className="space-y-3"><h2 id={`groupe-${i}`} tabIndex={-1} className="scroll-mt-28 outline-none">{g.titre}</h2><Fiches items={fiches(base, g.natinfs)} /></section>)}
    </>
  );
}

export function MementosPage() {
  const { id } = useParams();
  const { data: base, ...etat } = useBase();
  const { items: mementos, charge } = useMementos();
  const m = mementos.find((x) => x.id === id), jour = jourLocal();
  const total = (x: (typeof mementos)[number]) => x.natinfs.length + (base ? ajouts(x.id, x.natinfs, base.rows, jour).length : 0);
  // Un lien direct vers un mémento récent attend la réponse de la base
  if (!m && id && !charge) return <Etat loading reload={() => undefined} />;
  if (!m) return (
    <div className="space-y-6">
      <h1>Mémentos</h1>
      <p className="text-muted-foreground">{id ? "Ce mémento n'existe plus. Voici les autres." : "Sélections à imprimer ou à emporter en PDF"}</p>
      <Liens colonnes items={mementos.map((x) => ({ to: `/mementos/${x.id}`, titre: x.title, detail: x.subtitle ? `${x.subtitle} (${total(x)})` : `${total(x)} infraction${total(x) > 1 ? "s" : ""}`, icon: icone(x.id) }))} />
    </div>
  );
  const nouveaux = base ? ajouts(m.id, m.natinfs, base.rows, jour) : [];
  const regles = reglesAu(m.id, jour), groupes = grouper(m.id, m.natinfs, nouveaux), suites = SUITES[m.id] ?? [];
  const items = !base ? [] : groupes ? groupes.flatMap((g) => fiches(base, g.natinfs)) : fiches(base, [...m.natinfs, ...nouveaux.map((a) => a.n)]);
  return (
    <div className="space-y-4">
      <Retour to="/mementos">Mémentos</Retour>
      <h1>{m.title}</h1>
      <p className="text-sm text-muted-foreground">{m.subtitle}</p>
      {base ? <>
        <ARevoir alertes={base.alertes(`memento:${m.id}`).filter((a) => a.type !== "natinf" || m.natinfs.includes(Number(a.ref)))} />
        <div className="no-print flex gap-2">
          <Button onClick={() => exporter(async () => (await import("@/lib/pdf")).pdfMemento(m.id, m.title, items, base.publieLe, regles, groupes))}><Download className="size-4" />PDF</Button>
          <Button variant="outline" onClick={() => print()}><Printer className="size-4" />Imprimer</Button>
        </div>
        {groupes && regles ? <div className="space-y-8 pt-2">
          <Regles regles={regles} />
          {suites.length > 0 && <p className="no-print flex flex-wrap gap-x-6 gap-y-2 text-sm">Voir aussi {suites.map((s) => <Link key={s.to} className="lien" to={s.to}>{s.titre}</Link>)}</p>}
          <Groupes groupes={groupes} base={base} />
          <Textes id={m.id} />
        </div> : <Fiches items={items} />}
      </> : <Etat {...etat} />}
    </div>
  );
}
