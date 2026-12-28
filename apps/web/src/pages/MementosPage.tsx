import { Link, useParams } from "react-router-dom";
import { Download, Printer } from "lucide-react";
import { ARevoir, Article, Etat, Fiches, Liens, Retour } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { icone } from "@/data/icones";
import { REGLES, SOURCES_POINTS, grouper, type Groupe, type Regle } from "@/data/points";
import { exporter } from "@/lib/exports";
import { useAsync, useBase } from "@/lib/hooks";
import { useMementos } from "@/lib/mementos";
import { getTextesParCle, type Base, type Infraction } from "@/lib/data";

const numero = (cle: string) => cle.replace("C.ROUTE:", "").replace(/^([LR])/, "$1. ");
const fiches = (base: Base, natinfs: number[]) => natinfs.map((n) => base.get(n)).filter((x): x is Infraction => Boolean(x));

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
              <p className="text-muted-foreground"><q>{r.citation}</q> (art. {numero(r.article)})</p>
              {r.note && <p>{r.note}</p>}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Le retrait n'est pas immédiat : le moment vient de l'article L. 223-1, ouvert sous la liste. */
function TextesPoints() {
  const { data } = useAsync(() => getTextesParCle(SOURCES_POINTS), []);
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
  const m = mementos.find((x) => x.id === id);
  // Un lien direct vers un mémento récent attend la réponse de la base
  if (!m && id && !charge) return <Etat loading reload={() => undefined} />;
  if (!m) return (
    <div className="space-y-6">
      <h1>Mémentos</h1>
      <p className="text-muted-foreground">{id ? "Ce mémento n'existe plus. Voici les autres." : "Sélections à imprimer ou à emporter en PDF"}</p>
      <Liens colonnes items={mementos.map((x) => ({ to: `/mementos/${x.id}`, titre: x.title, detail: x.subtitle ? `${x.subtitle} (${x.natinfs.length})` : `${x.natinfs.length} infraction${x.natinfs.length > 1 ? "s" : ""}`, icon: icone(x.id) }))} />
    </div>
  );
  const regles = REGLES[m.id], groupes = grouper(m.id, m.natinfs), voisin = mementos.find((x) => regles && x.id !== m.id && REGLES[x.id]);
  const items = base ? fiches(base, groupes?.flatMap((g) => g.natinfs) ?? m.natinfs) : [];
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
          {voisin && <p className="no-print text-sm">Autre mémento : <Link className="lien" to={`/mementos/${voisin.id}`}>{voisin.title}</Link></p>}
          <Groupes groupes={groupes} base={base} />
          <TextesPoints />
        </div> : <Fiches items={items} />}
      </> : <Etat {...etat} />}
    </div>
  );
}
