import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as Touche, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, BookOpen, Search } from "lucide-react";
import { Cartouche } from "@/components/commun";
import { GROUPES } from "@/components/menu";
import type { Infraction } from "@/lib/data";
import { useBase } from "@/lib/hooks";
import { useMementos } from "@/lib/mementos";
import { parTitre } from "@/lib/palette";
import { useRecentes } from "@/lib/recentes";

const PAGES = GROUPES.flatMap((g) => g.items);
interface Choix { to: string; contenu: ReactNode }
const ligne = (icone: ReactNode, titre: string) => <>{icone}<span className="min-w-0 truncate font-medium">{titre}</span></>;
const fiche = (d: Infraction): Choix => ({ to: `/infraction/${d.natinf}`, contenu: <><Cartouche n={d.natinf} nature={d.nature} classe={d.classe} /><span className="line-clamp-2 min-w-0 text-sm leading-snug">{d.qualification}</span></> });

function Boite({ fermer }: { fermer: () => void }) {
  const { data: base, error } = useBase(), { items: mementos } = useMementos(), recentes = useRecentes(), navigate = useNavigate();
  const [q, setQ] = useState(""), [i, setI] = useState(0);
  const boite = useRef<HTMLDialogElement>(null), liste = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = boite.current!; el.showModal(); return () => el.close(); }, []);

  const r = q.trim(), hits = r && base ? base.search(r) : [];
  const infractions = { titre: "Infractions", choix: hits.slice(0, 6).map(fiche) };
  const autres = [
    { titre: "Pages et outils", choix: parTitre(PAGES, (p) => p.titre, r, 3).map(({ to, titre, icon: Icon }): Choix => ({ to, contenu: ligne(<Icon className="size-5 shrink-0 text-accent" strokeWidth={1.75} />, titre) })) },
    { titre: "Mémentos", choix: parTitre(mementos, (m) => m.title, r, 3).map((m): Choix => ({ to: `/mementos/${m.id}`, contenu: ligne(<BookOpen className="size-5 shrink-0 text-accent" strokeWidth={1.75} />, m.title) })) },
  ];
  if (hits.length > 6) infractions.choix.push({ to: `/?q=${encodeURIComponent(r)}`, contenu: ligne(<ArrowRight className="size-5 shrink-0 text-accent" strokeWidth={1.75} />, `Voir les ${hits.length.toLocaleString("fr-FR")} infractions`) });
  const groupes = (r ? [...autres, infractions] : [{ titre: "Vues récemment", choix: recentes.flatMap((n) => { const d = base?.get(n); return d ? [fiche(d)] : []; }).slice(0, 5) }]).filter((g) => g.choix.length);
  const tous = groupes.flatMap((g) => g.choix), actif = Math.min(i, tous.length - 1);

  useEffect(() => { liste.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" }); }, [actif, q]);
  const ouvrir = (c?: Choix) => { if (c) { fermer(); navigate(c.to); } };
  const touche = (e: Touche) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") { e.preventDefault(); ouvrir(tous[actif]); }
    else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && tous.length) { e.preventDefault(); setI((actif + (e.key === "ArrowDown" ? 1 : tous.length - 1)) % tous.length); }
  };
  let k = -1;
  return (
    <dialog ref={boite} aria-label="Rechercher partout" onCancel={(e) => { e.preventDefault(); fermer(); }} onClick={(e) => { if (e.target === e.currentTarget) fermer(); }}
      className="no-print fixed inset-x-0 top-[max(1rem,10dvh)] mx-auto my-0 max-h-[min(38rem,80dvh)] w-[min(40rem,calc(100%-2rem))] max-w-none flex-col overflow-hidden rounded-3xl border border-border bg-card p-0 text-foreground shadow-(--verre-ombre) backdrop:bg-black/45 open:flex">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b border-border pl-5 pr-4">
        <Search className="size-5 shrink-0 text-accent" />
        <input autoFocus type="text" role="combobox" aria-expanded={tous.length > 0} aria-controls="palette-liste" aria-autocomplete="list" aria-activedescendant={tous.length ? `palette-${actif}` : undefined}
          aria-label="Infraction, page, outil ou mémento" placeholder="Infraction, page, outil ou mémento" autoComplete="off" spellCheck={false} enterKeyHint="go"
          value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} onKeyDown={touche} className="h-full min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground" />
        <button type="button" onClick={fermer} className="h-9 shrink-0 rounded-md border border-border px-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground">Échap<span className="sr-only">, fermer</span></button>
      </div>
      <div ref={liste} id="palette-liste" role="listbox" aria-label="Résultats" className="overflow-y-auto overscroll-contain p-2 empty:hidden">
        {groupes.map((g) => (
          <div key={g.titre} role="group" aria-label={g.titre} className="pb-1">
            <p aria-hidden="true" className="px-3 pb-1 pt-2 text-sm text-muted-foreground">{g.titre}</p>
            {g.choix.map((c) => { k += 1; const n = k; return (
              <div key={c.to} id={`palette-${n}`} role="option" aria-selected={n === actif} onPointerMove={() => { if (n !== actif) setI(n); }} onClick={() => ouvrir(c)}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 aria-selected:bg-muted aria-selected:outline-1 aria-selected:-outline-offset-1 aria-selected:outline-(--champ)">{c.contenu}</div>
            ); })}
          </div>
        ))}
      </div>
      <p role="status" className={tous.length ? "sr-only" : "px-5 py-5 text-sm text-muted-foreground"}>
        {error ?? (!base ? "Chargement de la liste" : !r ? (tous.length ? "" : "Tapez un numéro, un mot ou un article, par exemple R412-6-1") : tous.length ? `${tous.length} choix` : `Rien pour « ${r} ». Essayez un mot plus court ou le numéro d'article.`)}
      </p>
    </dialog>
  );
}

/** Ctrl+K, ou ⌘K : recherche depuis toutes les pages. Sur la page Recherche, le raccourci va au champ déjà affiché. */
export function Palette() {
  const [ouverte, setOuverte] = useState(false), { key } = useLocation();
  useEffect(() => setOuverte(false), [key]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || e.defaultPrevented) return;
      e.preventDefault(); // le navigateur s'en sert pour sa barre d'adresse
      if (ouverte) setOuverte(false); else if (!document.querySelector("dialog[open]")) setOuverte(true);
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [ouverte]);
  return ouverte ? <Boite fermer={() => setOuverte(false)} /> : null;
}
