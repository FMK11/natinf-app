import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookMarked, BookOpen, CalendarClock, ChartColumn, ChevronDown, CircleUserRound, Compass, FileText, FolderOpen, GitCompareArrows, HardDrive, History, List, Mail, NotebookPen, Scale, Search, ShieldCheck, Sparkles, Timer, WholeWord, type LucideIcon } from "lucide-react";
import { COMPTES_ACTIFS } from "@/lib/compte";
import { usePresence } from "@/lib/mouvement";
import { cn } from "@/lib/utils";
import { LIENS_OUTILS } from "@/pages/ToolsPage";

interface Entree { to: string; titre: string; detail?: string; icon: LucideIcon }
/** Toutes les pages, rangées une seule fois : menu de l'ordinateur et page « Plus » du téléphone. */
export const GROUPES: { titre: string; items: Entree[] }[] = [
  { titre: "Chercher", items: [
    { to: "/", titre: "Recherche", detail: "Numéro, mots ou article", icon: Search },
    { to: "/?mode=faits", titre: "Décrire les faits", detail: "L'IA propose les infractions, sur l'appareil", icon: Sparkles },
    { to: "/parcourir", titre: "Parcourir", detail: "Par métier, thème ou catégorie", icon: Compass },
    { to: "/comparer", titre: "Comparer deux infractions", detail: "Mots, peine, articles et mesures", icon: GitCompareArrows },
    { to: "/stats", titre: "Statistiques", detail: "Répartition de la nomenclature", icon: ChartColumn },
  ] },
  { titre: "Textes de loi", items: [
    { to: "/nouvelles-lois", titre: "Nouvelles lois", detail: "Ce qui a changé depuis juin 2025 et ce qui arrive", icon: Scale },
    { to: "/changements", titre: "Derniers changements", detail: "Infractions créées, modifiées, supprimées", icon: History },
    { to: "/mementos", titre: "Mémentos", detail: "Les infractions rangées par situation", icon: BookOpen },
    { to: "/codes", titre: "Codes en PDF", detail: "Code pénal, de la route, de procédure pénale et 75 autres", icon: FileText },
    { to: "/glossaire", titre: "Glossaire", detail: "Mots et abréviations, avec leurs codes NATINF", icon: WholeWord },
    { to: "/dictionnaire", titre: "Dictionnaire juridique", detail: "Définitions des termes de droit", icon: BookMarked },
    { to: "/sources", titre: "Sources et veille", detail: "Dates de contrôle et points à revérifier", icon: ShieldCheck },
  ] },
  { titre: "Mon espace", items: [
    { to: "/listes", titre: "Mes listes", detail: "Favoris et infractions par thème", icon: List },
    { to: "/dossiers", titre: "Dossiers d'intervention", detail: "Une fiche par intervention", icon: FolderOpen },
    { to: "/gav", titre: "Garde à vue", detail: "Droits, délais, prolongations et actions", icon: Timer },
    { to: "/astreintes", titre: "Notes d'astreinte", detail: "Notes rapides, intervention par intervention", icon: CalendarClock },
    { to: "/notes", titre: "Notes par fiche", detail: "Vos remarques sur une infraction", icon: NotebookPen },
    { to: "/stockage", titre: "Espace de stockage", detail: "Voir et supprimer ce que l'app garde", icon: HardDrive },
    ...(COMPTES_ACTIFS ? [{ to: "/compte", titre: "Mon compte", detail: "Connexion, suggestions et réponses", icon: CircleUserRound }] : []),
    { to: "/contact", titre: "Contact", detail: "Question ou demande sur vos données", icon: Mail },
  ] },
  // Le détail de chaque outil est dans l'onglet Outils
  { titre: "Outils", items: LIENS_OUTILS.map(({ to, titre, icon }) => ({ to, titre, icon })) },
];

function Groupe({ titre, items, compact, ouvrir }: { titre: string; items: Entree[]; compact?: boolean; ouvrir?: () => void }) {
  const { pathname, search } = useLocation(), id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={compact ? "px-3 pb-2 font-sans text-sm font-semibold text-muted-foreground" : "px-3 pb-2 pt-1"}>{titre}</h2>
      <ul>
        {items.map(({ to, titre: t, detail, icon: Icon }) => (
          <li key={to}>
            <Link to={to} onClick={ouvrir} aria-current={pathname + (pathname === "/" && search.includes("mode=faits") ? "?mode=faits" : "") === to ? "page" : undefined}
              className={cn("flex items-center gap-3 rounded-xl px-3 hover:bg-muted focus-visible:-outline-offset-2 aria-[current=page]:bg-muted", compact ? "min-h-10 py-1.5 text-[0.9375rem]" : "min-h-12 py-2")}>
              <Icon className="size-5 shrink-0 text-accent" strokeWidth={1.75} />
              <span className="min-w-0"><span className="block font-medium leading-snug">{t}</span>{!compact && detail && <span className="block text-sm leading-normal text-muted-foreground">{detail}</span>}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Page « Plus » : les mêmes groupes, avec leur description. */
export function GroupesDuMenu() {
  return <div className="grid items-start gap-4 md:grid-cols-2">{GROUPES.map((g) => <div key={g.titre} className="panneau p-3 sm:p-4"><Groupe {...g} /></div>)}</div>;
}

/** Ordinateur : bouton de la barre du haut et son panneau. S'ouvre au clic, se ferme avec Échap, un clic ou le focus au-dehors. */
export function MenuGroupe({ className }: { className?: string }) {
  const [ouvert, setOuvert] = useState(false), id = useId(), { key } = useLocation();
  const bouton = useRef<HTMLButtonElement>(null), zone = useRef<HTMLDivElement>(null);
  const { ref, monte } = usePresence<HTMLDivElement>(ouvert, { opacity: 0, transform: "translateY(-8px) scale(0.985)" });
  useEffect(() => setOuvert(false), [key]);
  useEffect(() => {
    if (!ouvert) return;
    const touche = (e: KeyboardEvent) => { if (e.key === "Escape") { setOuvert(false); bouton.current?.focus(); } };
    const dehors = (e: Event) => { if (!zone.current?.contains(e.target as Node)) setOuvert(false); };
    addEventListener("keydown", touche); addEventListener("pointerdown", dehors); addEventListener("focusin", dehors);
    return () => { removeEventListener("keydown", touche); removeEventListener("pointerdown", dehors); removeEventListener("focusin", dehors); };
  }, [ouvert]);
  return (
    <div ref={zone} className={className}>
      <button ref={bouton} type="button" aria-expanded={ouvert} aria-controls={monte ? id : undefined} onClick={() => setOuvert(!ouvert)}
        className="flex h-10 items-center gap-1 rounded-full pl-2.5 pr-2 text-[0.9375rem] font-medium text-foreground/75 hover:bg-foreground/8 hover:text-foreground aria-expanded:bg-foreground/10 aria-expanded:text-foreground xl:pl-3.5 xl:pr-2.5">
        Menu<ChevronDown className={cn("size-4 transition-transform duration-200 ease-out motion-reduce:transition-none", ouvert && "rotate-180")} />
      </button>
      {monte && (
        <div ref={ref} id={id} className="absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-7rem)] origin-top overflow-y-auto overscroll-contain rounded-3xl border border-border bg-card p-5 shadow-(--verre-ombre)">
          <nav aria-label="Toutes les pages" className="grid grid-cols-4 gap-x-3">{GROUPES.map((g) => <Groupe key={g.titre} {...g} compact ouvrir={() => setOuvert(false)} />)}</nav>
        </div>
      )}
    </div>
  );
}
