import { useMemo } from "react";
import { useParams } from "react-router-dom";
import { Etat, Fiches, Liens, Retour } from "@/components/commun";
import { CATEGORIES, PROFILS, THEMES } from "@/data/contenus";
import { icone } from "@/data/icones";
import { parseRefs } from "@/lib/articles";
import { toInfraction } from "@/lib/data";
import { useBase } from "@/lib/hooks";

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
    <div className="space-y-10">
      <h1>Parcourir</h1>
      <section className="space-y-4"><h2>Par métier</h2><Liens colonnes items={PROFILS.map((p) => ({ to: `/?profil=${p.id}`, titre: p.name, detail: p.description, icon: icone(p.id) }))} /></section>
      <section className="space-y-4"><h2>Par thème</h2><Liens colonnes items={THEMES.map((t) => ({ to: `/parcourir/theme/${t.slug}`, titre: t.label, detail: t.groupe, icon: icone(t.slug) }))} /></section>
      <section className="space-y-4"><h2>Par catégorie</h2><Liens colonnes items={[...CATEGORIES.map((c) => ({ to: `/parcourir/categorie/${c.id}`, titre: c.name, detail: c.description, icon: icone(c.id) })), { to: "/parcourir/tout", titre: "Toutes les infractions", detail: "Liste complète par numéro", icon: icone("tout") }]} /></section>
    </div>
  );
}
