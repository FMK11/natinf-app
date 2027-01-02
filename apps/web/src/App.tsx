import { useEffect, useRef, useState, type ReactNode } from "react";
import { HashRouter, Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { BookOpen, BookText, Calculator, CircleUserRound, Download, Inbox, LayoutGrid, Moon, Search, Sun, WholeWord, WifiOff } from "lucide-react";
import { BandeauMaj } from "@/components/maj";
import { VERSION } from "@/lib/maj";
import { Dialogue } from "@/components/dialogue";
import { DecompteEntete } from "@/components/gav";
import { Logo } from "@/components/Logo";
import { Palette } from "@/components/palette";
import { MenuGroupe } from "@/components/menu";
import { Button } from "@/components/ui/button";
import { useAlertes, verifierListes } from "@/lib/alertes";
import { COMPTES_ACTIFS } from "@/lib/compte";
import { dateFr } from "@/lib/data";
import { useBase, useEnLigne } from "@/lib/hooks";
import { useGavs, veillerGav } from "@/lib/gavs";
import { installer, useInstallable } from "@/lib/installation";
import { useListesCommunes, useMementos } from "@/lib/mementos";
import { SessionProvider, useSession } from "@/lib/session";
import { veillerSauvegarde } from "@/lib/sauvegarde";
import { proposerMenage } from "@/lib/stockage";
import { SearchPage } from "@/pages/SearchPage";
import { InfractionPage } from "@/pages/InfractionPage";
import { ParcourirPage } from "@/pages/ParcourirPage";
import { MementosPage } from "@/pages/MementosPage";
import { ToolsPage } from "@/pages/ToolsPage";
import { ListsPage } from "@/pages/ListsPage";
import { GlossairePage } from "@/pages/GlossairePage";
import { PlusPage } from "@/pages/PlusPage";
import { ContactPage } from "@/pages/ContactPage";
import { ConfidentialitePage } from "@/pages/ConfidentialitePage";
import { SourcesPage } from "@/pages/SourcesPage";
import { CarnetPage, NotesPage } from "@/pages/CarnetPages";
import { AstreintesPage, DossiersPage } from "@/pages/JourneesPages";
import { DroitsPage, GavPage } from "@/pages/GavPages";
import { ComparerPage } from "@/pages/ComparerPage";
import { StockagePage } from "@/pages/StockagePage";
import { CodePage, CodesPage, DefinitionPage, DictionnairePage } from "@/pages/DocumentsPages";
import { ChangementsPage } from "@/pages/ChangementsPage";
import { NouvellesLoisPage } from "@/pages/NouvellesLoisPage";
import { StatsPage } from "@/pages/StatsPage";
import { AccountPage } from "@/pages/AccountPage";
import { AdminPage } from "@/pages/AdminPage";

const ONGLETS = [
  { to: "/", label: "Recherche", icon: Search },
  { to: "/mementos", label: "Mémentos", icon: BookOpen },
  { to: "/outils", label: "Outils", icon: Calculator },
  { to: "/carnet", label: "Carnet", icon: BookText },
  { to: "/glossaire", label: "Glossaire", icon: WholeWord },
  { to: "/plus", label: "Plus", icon: LayoutGrid },
];

const DANS_CARNET = /^\/(carnet|listes|dossiers|astreintes|gav|droits|notes|comparer|stockage)/;
function Navigation() {
  const { pathname } = useLocation(), alertes = useAlertes().length;
  return (
    <nav aria-label="Navigation principale" className="max-lg:verre max-lg:voile-bas max-lg:mx-auto max-lg:max-w-xl fixed inset-x-3 max-[359px]:inset-x-1 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 rounded-full p-1 lg:static lg:p-0">
      <ul className="flex lg:gap-1">
        {ONGLETS.map(({ to, label, icon: Icon }) => (
          <li key={to} className={to === "/plus" ? "flex-1 lg:hidden" : "flex-1 lg:flex-none"}>
            <Link to={to} aria-label={to === "/carnet" && alertes ? `${label}, ${alertes} changement${alertes > 1 ? "s" : ""} à lire` : undefined} aria-current={(to === "/carnet" ? DANS_CARNET.test(pathname) : to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`)) ? "page" : undefined} className="relative group flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[0.6875rem] max-[359px]:tracking-[-0.03em] font-medium text-foreground/75 hover:text-foreground focus-visible:-outline-offset-2 aria-[current=page]:bg-foreground/10 aria-[current=page]:text-foreground lg:h-10 lg:px-2.5 xl:px-3.5 lg:text-[0.9375rem] lg:hover:bg-foreground/8 lg:aria-[current=page]:bg-bouton lg:aria-[current=page]:text-bouton-texte">
              <span className="grid place-items-center lg:hidden"><Icon className="size-5" strokeWidth={1.75} /></span>
              {label}
              {to === "/carnet" && alertes > 0 && <span aria-hidden="true" className="absolute right-[calc(50%-1.5rem)] top-1 size-2.5 rounded-full border-2 border-background bg-(--crime) lg:right-1.5 lg:top-1.5" />}
            </Link>
          </li>
        ))}
        <li className="hidden lg:block"><MenuGroupe /></li>
      </ul>
    </nav>
  );
}

/** Au lancement : changements officiels dans les listes, puis proposition de ménage. Rien ne s'affiche s'il n'y a rien à dire. */
function Veilleur() {
  const { data: s, loading } = useSession(), { items, charge } = useMementos(), { items: communes, charge: communesPretes } = useListesCommunes(), navigate = useNavigate();
  const admin = Boolean(s?.admin), pret = !loading && (!admin || (charge && communesPretes));
  useEffect(() => { if (pret) { const t = setTimeout(() => void verifierListes(admin ? items : [], admin ? communes : []).catch(() => undefined), 1500); return () => clearTimeout(t); } }, [pret, admin, items, communes]);
  useEffect(() => veillerGav((id) => navigate(`/gav/${id}`)), [navigate]);
  useEffect(() => { const t = setTimeout(() => void veillerSauvegarde().catch(() => undefined), 8000); return () => clearTimeout(t); }, []);
  useEffect(() => { const t = setTimeout(() => void proposerMenage(() => navigate("/stockage")).catch(() => undefined), 20_000); return () => clearTimeout(t); }, [navigate]);
  return null;
}

/** Dans l'en-tête tant que l'app n'est pas installée. */
function BoutonInstaller() {
  const { data: s } = useSession(), gav = useGavs().length > 0;
  if (!useInstallable()) return null;
  // Une garde à vue en cours prend sa place : l'installation reste proposée dans « Plus »
  if (gav) return <Button size="sm" className="max-xl:hidden" onClick={installer}><Download className="size-4" />Installer</Button>;
  // Un administrateur a une icône de plus : sur téléphone, le bouton se réduit à son icône pour tenir dans l'en-tête
  if (s?.admin) return <Button size="sm" className="max-sm:size-10 max-sm:px-0" onClick={installer} aria-label="Installer l'application"><Download className="size-4" /><span className="max-sm:hidden">Installer</span></Button>;
  return <Button size="sm" className="max-[430px]:px-3 max-[359px]:size-10 max-[359px]:px-0" onClick={installer} aria-label="Installer l'application"><Download className="size-4 min-[360px]:max-[430px]:hidden" /><span className="max-[359px]:hidden">Installer</span></Button>;
}

/** Le nom s'efface sur téléphone quand le décompte et une autre icône doivent tenir à côté. */
function Marque({ enLigne }: { enLigne: boolean }) {
  const n = useGavs().length, { data: s } = useSession(), serre = n > 0 && (n > 1 || !enLigne || Boolean(s?.admin));
  return (
    <Link to="/" aria-label="NAT-INF, accueil" className="flex items-center gap-2 whitespace-nowrap font-titre text-lg font-semibold min-[400px]:gap-2.5 min-[400px]:text-xl">
      <Logo className="size-9 min-[400px]:size-10" /><span className={serre ? "max-sm:hidden" : n ? "max-[375px]:hidden" : s?.admin ? "max-[359px]:hidden" : undefined}>NAT-INF</span>
    </Link>
  );
}

/** Version en ligne et année en cours, relue à chaque changement de page. */
function PiedDePage() {
  useLocation();
  const v = useBase().data?.veille, lien = "inline-flex min-h-10 items-center hover:text-foreground lg:min-h-8", titre = "pb-1 font-sans text-sm font-semibold text-foreground";
  return (
    <footer className="no-print mt-16 space-y-8 border-t border-border pb-32 pt-8 text-sm text-muted-foreground lg:pb-8">
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[1fr_2fr_1fr]">
        <nav aria-labelledby="pied-app"><h2 id="pied-app" className={titre}>L'application</h2>
          <ul>{[["/mementos", "Mémentos"], ["/outils", "Outils"], ["/glossaire", "Glossaire"], ["/nouvelles-lois", "Nouvelles lois"]].map(([to, t]) => <li key={to}><Link to={to} className={lien}>{t}</Link></li>)}</ul>
        </nav>
        <section aria-labelledby="pied-sources" className="col-span-2 row-start-2 md:col-span-1 md:row-start-auto"><h2 id="pied-sources" className={titre}>Sources officielles</h2>
          <ul>
            <li><a className={lien} href="https://www.data.gouv.fr/datasets/liste-des-infractions-en-vigueur-de-la-nomenclature-natinf" target="_blank" rel="noreferrer">Liste NATINF, ministère de la Justice{v && `, publiée le ${dateFr(v.natinfPublieLe)}`}</a></li>
            <li><a className={lien} href="https://www.legifrance.gouv.fr/" target="_blank" rel="noreferrer">Textes de loi, Légifrance{v?.textesAu && `, à jour au ${dateFr(v.textesAu)}`}</a></li>
            <li><Link to="/sources" className={lien}>Toutes les sources et la veille</Link></li>
          </ul>
        </section>
        <nav aria-labelledby="pied-infos"><h2 id="pied-infos" className={titre}>Informations</h2>
          <ul>{[["/confidentialite", "Confidentialité"], ["/contact", "Contact"]].map(([to, t]) => <li key={to}><Link to={to} className={lien}>{t}</Link></li>)}</ul>
        </nav>
      </div>
      <div className="flex flex-col gap-2 border-t border-border pt-5 md:flex-row md:justify-between">
        <p>Information non officielle, seul Légifrance fait foi</p>
        <p className="font-mono text-[0.9em]">NAT-INF v.{VERSION}, {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}

/** Toujours visible : inviter à se connecter, ou montrer qui est connecté. */
function BoutonCompte() {
  const { data: s, loading } = useSession(), gav = useGavs().length > 0;
  if (!COMPTES_ACTIFS || (loading && s === undefined)) return null;
  if (!s) return (
    <>
      {!gav && <Button size="sm" variant="ghost" className="hidden min-[1360px]:inline-flex" asChild><Link to="/compte?creer=1">Créer un compte</Link></Button>}
      <Button size="sm" variant="outline" className="max-sm:size-10 max-sm:border-transparent max-sm:bg-transparent max-sm:px-0" asChild><Link to="/compte" aria-label="Connexion"><CircleUserRound className="size-5 sm:size-4" strokeWidth={1.75} /><span className="max-sm:hidden">Connexion</span></Link></Button>
    </>
  );
  const nom = s.profil?.pseudo ?? s.user.email ?? "Compte";
  return (
    <>
      {s.admin && (
        <Link to="/admin" aria-label={s.aTraiter ? `Administration, ${s.aTraiter} message${s.aTraiter > 1 ? "s" : ""} à traiter` : "Administration"} className="relative grid size-10 place-items-center rounded-full hover:bg-foreground/8">
          <Inbox className="size-5" strokeWidth={1.75} />
          {s.aTraiter > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-(--crime) px-1 text-xs font-semibold tabular-nums text-background">{s.aTraiter}</span>}
        </Link>
      )}
      <Link to="/compte" aria-label={`Connecté : ${nom}. Ouvrir mon compte`} className="flex h-10 items-center gap-2 rounded-full pl-1 pr-1 hover:bg-foreground/8 sm:pr-3 lg:max-xl:pr-1">
        <span className="relative grid size-8 place-items-center rounded-full bg-bouton text-sm font-semibold uppercase text-bouton-texte">
          {nom[0]}<span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-ok" />
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium sm:block lg:max-xl:hidden">{nom}</span>
      </Link>
    </>
  );
}

/** Titre de l'onglet : celui de la page, le numéro d'une fiche ou la recherche en cours. */
function titreOnglet(pathname: string, search: string, h1?: string | null) {
  const q = pathname === "/" ? new URLSearchParams(search).get("q")?.trim() : "", n = pathname.match(/^\/infraction\/(\d+)/)?.[1];
  const titre = pathname === "/" ? (q ? `Recherche : ${q}` : "") : [n, h1].filter(Boolean).join(" ");
  return titre ? `${titre} | NAT-INF` : "NAT-INF";
}

/** À chaque page : remonte en haut, donne le focus au contenu et nomme l'onglet. Une courte entrée rejoue quand la rubrique change. */
function Rubrique({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation(), main = useRef<HTMLElement>(null), premiere = useRef(pathname);
  useEffect(() => {
    scrollTo(0, 0);
    if (premiere.current === pathname) return; // au lancement, le focus reste où le navigateur le met
    premiere.current = "";
    if (!main.current?.contains(document.activeElement)) main.current?.focus({ preventScroll: true });
  }, [pathname]);
  useEffect(() => {
    // Beaucoup de pages n'ont leur titre qu'une fois les données chargées
    const nommer = () => { const t = titreOnglet(pathname, search, main.current?.querySelector("h1")?.textContent); if (document.title !== t) document.title = t; };
    nommer();
    const o = new MutationObserver(nommer);
    o.observe(main.current!, { childList: true, subtree: true, characterData: true });
    return () => o.disconnect();
  }, [pathname, search]);
  return <main ref={main} tabIndex={-1} key={pathname.split("/")[1]} className="outline-none flex-1 pt-6 motion-safe:animate-entree sm:pt-10">{children}</main>;
}

export default function App() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const enLigne = useEnLigne();
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.querySelector('meta[name="theme-color"]')!.setAttribute("content", dark ? "#070B14" : "#E2E8F0");
  }, [dark]);
  const basculer = () => { localStorage.setItem("natinf-theme", dark ? "light" : "dark"); setDark(!dark); };

  return (
    <HashRouter>
      <SessionProvider>
        <header className="voile-haut no-print sticky top-0 z-10 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <div className="verre relative mx-auto flex h-16 max-w-[73rem] items-center justify-between gap-3 rounded-full pl-3 pr-3 sm:pl-4">
            <div className="flex items-center gap-3 xl:gap-6">
              <Marque enLigne={enLigne} />
              <Navigation />
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <DecompteEntete />
              {!enLigne && <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><WifiOff className="size-4" /><span className="max-sm:sr-only">Hors ligne</span></span>}
              <Button variant="ghost" size="icon" className="size-10" onClick={basculer} aria-label={dark ? "Passer en thème clair" : "Passer en thème sombre"}>
                {dark ? <Sun className="size-5" strokeWidth={1.75} /> : <Moon className="size-5" strokeWidth={1.75} />}
              </Button>
              <BoutonCompte />
              <BoutonInstaller />
            </div>
          </div>
          <BandeauMaj />
        </header>
        <div className="mx-auto flex min-h-[calc(100dvh-4.75rem)] max-w-6xl flex-col px-4 sm:px-6">
          <Contenu />
          <PiedDePage />
        </div>
        <Veilleur />
        <Dialogue />
        <Palette />
      </SessionProvider>
    </HashRouter>
  );
}

const Contenu = () => (
  <Rubrique>
    <Routes>
      <Route path="/" element={<SearchPage />} />
      <Route path="/infraction/:natinf" element={<InfractionPage />} />
      <Route path="/parcourir/:type?/:id?" element={<ParcourirPage />} />
      <Route path="/mementos/:id?" element={<MementosPage />} />
      <Route path="/outils/:outil?" element={<ToolsPage />} />
      <Route path="/listes/:id?" element={<ListsPage />} />
      <Route path="/carnet" element={<CarnetPage />} />
      <Route path="/dossiers/:id?" element={<DossiersPage />} />
      <Route path="/astreintes/:id?" element={<AstreintesPage />} />
      <Route path="/gav/:id?" element={<GavPage />} />
      <Route path="/droits" element={<DroitsPage />} />
      <Route path="/notes" element={<NotesPage />} />
      <Route path="/comparer/:a?/:b?" element={<ComparerPage />} />
      <Route path="/stockage" element={<StockagePage />} />
      <Route path="/codes" element={<CodesPage />} />
      <Route path="/codes/:nom" element={<CodePage />} />
      <Route path="/dictionnaire" element={<DictionnairePage />} />
      <Route path="/dictionnaire/:page" element={<DefinitionPage />} />
      <Route path="/glossaire" element={<GlossairePage />} />
      <Route path="/plus" element={<PlusPage />} />
      <Route path="/sources" element={<SourcesPage />} />
      <Route path="/changements" element={<ChangementsPage />} />
      <Route path="/nouvelles-lois" element={<NouvellesLoisPage />} />
      <Route path="/stats" element={<StatsPage />} />
      <Route path="/confidentialite" element={<ConfidentialitePage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/compte" element={<AccountPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<p>Page introuvable. <Link className="lien" to="/">Retour à la recherche</Link></p>} />
    </Routes>
  </Rubrique>
);
