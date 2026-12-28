import { useMemo, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeftRight } from "lucide-react";
import { ChoisirInfractions } from "@/components/choisir";
import { Cartouche, Etat, Retour } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { parseRefs } from "@/lib/articles";
import { libelleNature, type Base, type Infraction } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { mots } from "@/lib/proches";
import { resumer } from "@/lib/resume";

export function ComparerPage() {
  const { a, b } = useParams();
  const { data: base, ...etat } = useBase();
  const navigate = useNavigate();
  if (!base) return <Etat {...etat} />;
  const choix = [a, b].map(Number).filter((n) => n && base.get(n));
  const aller = (c: number[]) => navigate(`/comparer${c.map((n) => `/${n}`).join("")}`, { replace: true });
  return (
    <div className="space-y-6">
      <Retour to="/carnet">Carnet</Retour>
      <div className="flex flex-wrap items-center justify-between gap-3"><h1>Comparer deux infractions</h1>{choix.length === 2 && <Button size="sm" variant="outline" onClick={() => aller([choix[1], choix[0]])}><ArrowLeftRight className="size-4" />Inverser</Button>}</div>
      <section className="panneau p-5 sm:p-6"><ChoisirInfractions base={base} codes={choix} onChange={aller} max={2} label={choix.length ? "Deuxième infraction" : "Première infraction"} /></section>
      {choix.length === 2 && <Tableau x={base.get(choix[0])!} y={base.get(choix[1])!} base={base} />}
    </div>
  );
}

/** Libellé officiel, avec les mots absents de l'autre mis en évidence. */
function Differences({ texte, autre }: { texte: string; autre: string }) {
  const la = useMemo(() => new Set(mots(autre)), [autre]);
  return <p className="libelle">{texte.split(/([^\p{L}\p{N}]+)/u).map((m, i) => { const [c] = i % 2 ? [] : mots(m); return c && !la.has(c) ? <mark key={i} className="rounded bg-accent-fond px-0.5 font-semibold text-accent">{m}</mark> : m; })}</p>;
}

function Ligne({ nom, x, y, egal }: { nom: string; x: ReactNode; y: ReactNode; egal?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-4 sm:grid-cols-[9rem_1fr_1fr] sm:gap-x-6 sm:px-6">
      <dt className="col-span-2 flex items-baseline gap-2 text-sm text-muted-foreground sm:col-span-1 sm:block"><span className="font-semibold">{nom}</span>{egal && <span className="sm:mt-1 sm:block">Identique</span>}</dt>
      <dd className="min-w-0 break-words">{x}</dd><dd className="min-w-0 break-words">{y}</dd>
    </div>
  );
}

function Articles({ brut, autre }: { brut: string; autre: string }) {
  const la = new Set(parseRefs(autre).map((r) => r.key)), refs = parseRefs(brut);
  if (!refs.length) return <span className="text-sm text-muted-foreground">Non précisé</span>;
  return <ul className="space-y-1 text-sm">{refs.map((r) => <li key={r.key} className={la.has(r.key) ? "text-muted-foreground" : "font-semibold"}>{r.numero} <span className="font-normal text-muted-foreground">{r.codeName.toLowerCase()}</span></li>)}</ul>;
}

function Tableau({ x, y, base }: { x: Infraction; y: Infraction; base: Base }) {
  const { data, ...etat } = useAsync(() => Promise.all([resumer(x), resumer(y)]), [x.natinf, y.natinf, base.publieLe]);
  if (!data) return <Etat {...etat} />;
  const [p, q] = data, noms = [...new Set([...p.mesures, ...q.mesures].map((m) => m.nom))];
  const plaque = (i: Infraction) => <span className="block space-y-2"><Cartouche n={i.natinf} nature={i.nature} classe={i.classe} /><span className="block font-medium">{libelleNature(i.nature, i.classe)}</span></span>;
  const mesure = (r: typeof p, nom: string) => { const m = r.mesures.find((z) => z.nom === nom); return <span className="etiquette" data-teinte={m ? "c14" : "abroge"}>{m ? m.mot : "Non relevé"}</span>; };
  return (
    <section className="space-y-3">
      <p className="text-sm text-muted-foreground">En couleur ou en gras : ce que l'autre n'a pas</p>
      <dl className="panneau divide-y divide-border">
        <Ligne nom="Code" x={plaque(x)} y={plaque(y)} />
        <Ligne nom="Libellé" x={<Differences texte={x.qualification} autre={y.qualification} />} y={<Differences texte={y.qualification} autre={x.qualification} />} />
        <Ligne nom="Peine" egal={p.peine === q.peine} x={<span className="font-semibold">{p.peine}</span>} y={<span className="font-semibold">{q.peine}</span>} />
        <Ligne nom="Définie par" egal={x.definition === y.definition} x={<Articles brut={x.definition} autre={y.definition} />} y={<Articles brut={y.definition} autre={x.definition} />} />
        <Ligne nom="Réprimée par" egal={x.repression === y.repression} x={<Articles brut={x.repression} autre={y.repression} />} y={<Articles brut={y.repression} autre={x.repression} />} />
        {noms.map((nom) => <Ligne key={nom} nom={nom} x={mesure(p, nom)} y={mesure(q, nom)} />)}
      </dl>
    </section>
  );
}
