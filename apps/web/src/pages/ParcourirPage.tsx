import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { Etat, Fiches, Retour } from "@/components/commun";
import { CATEGORIES, PROFILS, THEMES } from "@/data/contenus";
import { parseRefs } from "@/lib/articles";
import { toInfraction } from "@/lib/data";
import { useBase } from "@/lib/hooks";

export function Liens({ items }: { items: { to: string; titre: string; detail?: string }[] }) {
  return (
    <ul className="panneau divide-y divide-border overflow-hidden">
      {items.map((i) => (
        <li key={i.to}><Link to={i.to} className="flex min-h-14 items-center justify-between gap-4 px-4 py-2 hover:bg-muted">
          <span><span className="block font-medium">{i.titre}</span>{i.detail && <span className="block text-sm text-muted-foreground">{i.detail}</span>}</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link></li>
      ))}
    </ul>
  );
}

export function ParcourirPage() {
  const { type, id } = useParams();
  const { data: base, ...etat } = useBase();
  const theme = type === "theme" ? THEMES.find((t) => t.slug === id) : undefined;
  const cat = type === "categorie" ? CATEGORIES.find((c) => c.id === id) : undefined;
  const items = useMemo(() => {
    if (!base) return [];
    if (theme) return base.search("", undefined, theme.motifs);
    if (cat) return base.rows.filter((r) => cat.test(r, parseRefs(r[4]))).map(toInfraction);
    return type === "tout" ? base.rows.map(toInfraction) : [];
  }, [base, theme, cat, type]);

  if (type) return (
    <div className="space-y-4">
      <Retour to="/parcourir">Parcourir</Retour>
      <h1>{theme?.label ?? cat?.name ?? "Toutes les infractions"}</h1>
      {base ? <>
        <p className="text-sm text-muted-foreground">{items.length.toLocaleString("fr-FR")} infractions. {cat?.description ?? (theme && "Classement automatique d'après le libellé et les articles cités")}</p>
        <Fiches key={id} items={items} />
      </> : <Etat {...etat} />}
    </div>
  );
  return (
    <div className="space-y-8">
      <h1>Parcourir</h1>
      <section className="space-y-3"><h2>Par métier</h2><Liens items={PROFILS.map((p) => ({ to: `/?profil=${p.id}`, titre: p.name, detail: p.description }))} /></section>
      <section className="space-y-3"><h2>Par thème</h2><Liens items={THEMES.map((t) => ({ to: `/parcourir/theme/${t.slug}`, titre: t.label, detail: t.groupe }))} /></section>
      <section className="space-y-3"><h2>Par catégorie</h2><Liens items={[...CATEGORIES.map((c) => ({ to: `/parcourir/categorie/${c.id}`, titre: c.name, detail: c.description })), { to: "/parcourir/tout", titre: "Toutes les infractions", detail: "Liste complète par numéro" }]} /></section>
    </div>
  );
}
