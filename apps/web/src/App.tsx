import { useEffect, useState, type ReactNode } from "react";
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { BookOpen, Calculator, CircleUserRound, Inbox, LayoutGrid, List, Moon, Search, Sun, WifiOff } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { COMPTES_ACTIFS } from "@/lib/compte";
import { useEnLigne } from "@/lib/hooks";
import { SessionProvider, useSession } from "@/lib/session";
import { SearchPage } from "@/pages/SearchPage";
import { InfractionPage } from "@/pages/InfractionPage";
import { ParcourirPage } from "@/pages/ParcourirPage";
import { MementosPage } from "@/pages/MementosPage";
import { ToolsPage } from "@/pages/ToolsPage";
import { ListsPage } from "@/pages/ListsPage";
import { PlusPage } from "@/pages/PlusPage";
import { ContactPage } from "@/pages/ContactPage";
import { ConfidentialitePage } from "@/pages/ConfidentialitePage";
import { SourcesPage } from "@/pages/SourcesPage";
import { ChangementsPage } from "@/pages/ChangementsPage";
import { StatsPage } from "@/pages/StatsPage";
import { AccountPage } from "@/pages/AccountPage";
import { AdminPage } from "@/pages/AdminPage";

const ONGLETS = [
  { to: "/", label: "Recherche", icon: Search },
  { to: "/mementos", label: "Mémentos", icon: BookOpen },
  { to: "/outils", label: "Outils", icon: Calculator },
  { to: "/listes", label: "Listes", icon: List },
  { to: "/plus", label: "Plus", icon: LayoutGrid },
];

function Navigation() {
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0">
      <ul className="flex md:gap-1">
        {ONGLETS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1 md:flex-none">
            <NavLink to={to} className="group flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 aria-[current=page]:text-primary md:h-10 md:rounded-lg md:px-3 md:text-[0.9375rem] md:hover:bg-muted md:aria-[current=page]:bg-muted md:aria-[current=page]:text-foreground">
              <span className="grid h-7 w-14 place-items-center rounded-full transition-colors duration-150 group-aria-[current=page]:bg-primary/12 md:hidden"><Icon className="size-5" strokeWidth={1.75} /></span>
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Toujours visible : inviter à se connecter, ou montrer qui est connecté. */
function BoutonCompte() {
  const { data: s, loading } = useSession();
  if (!COMPTES_ACTIFS || (loading && s === undefined)) return null;
  if (!s) return (
    <>
      <Button size="sm" variant="outline" className="hidden lg:inline-flex" asChild><Link to="/compte?creer=1">Créer un compte</Link></Button>
      <Button size="sm" variant="or" asChild><Link to="/compte"><CircleUserRound className="size-4 max-[359px]:hidden" />Connexion</Link></Button>
    </>
  );
  const nom = s.profil?.pseudo ?? s.user.email ?? "Compte";
  return (
    <>
      {s.admin && (
        <Link to="/admin" aria-label={s.aTraiter ? `Administration, ${s.aTraiter} message${s.aTraiter > 1 ? "s" : ""} à traiter` : "Administration"} className="relative grid size-10 place-items-center rounded-lg hover:bg-muted">
          <Inbox className="size-5" strokeWidth={1.75} />
          {s.aTraiter > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-(--delit) px-1 text-xs font-semibold tabular-nums text-(--delit-texte)">{s.aTraiter}</span>}
        </Link>
      )}
      <Link to="/compte" aria-label={`Connecté : ${nom}. Ouvrir mon compte`} className="flex h-10 items-center gap-2 rounded-lg pl-1 pr-1 hover:bg-muted sm:pr-3">
        <span className="relative grid size-8 place-items-center rounded-full bg-bouton text-sm font-semibold uppercase text-white">
          {nom[0]}<span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-background bg-ok" />
        </span>
        <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{nom}</span>
      </Link>
    </>
  );
}

/** Remonte en haut et rejoue une courte entrée quand on change de rubrique. */
function Rubrique({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return <main key={pathname.split("/")[1]} className="flex-1 pt-6 motion-safe:animate-entree sm:pt-10">{children}</main>;
}

export default function App() {
  const [dark, setDark] = useState(() => (localStorage.getItem("natinf-theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark");
  const enLigne = useEnLigne();
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const basculer = () => { localStorage.setItem("natinf-theme", dark ? "light" : "dark"); setDark(!dark); };

  return (
    <HashRouter>
      <SessionProvider>
        <header className="no-print sticky top-0 z-10 border-b border-border bg-card pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex items-center gap-6">
              <Link to="/" aria-label="NAT-INF, accueil" className="flex items-center gap-2 whitespace-nowrap font-titre text-lg font-semibold min-[360px]:gap-2.5 min-[360px]:text-xl"><Logo className="size-9 min-[360px]:size-10" />NAT-INF</Link>
              <Navigation />
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              {!enLigne && <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><WifiOff className="size-4" /><span className="max-sm:sr-only">Hors ligne</span></span>}
              <Button variant="ghost" size="icon" className="size-10" onClick={basculer} aria-label={dark ? "Passer en thème clair" : "Passer en thème sombre"}>
                {dark ? <Sun className="size-5" strokeWidth={1.75} /> : <Moon className="size-5" strokeWidth={1.75} />}
              </Button>
              <BoutonCompte />
            </div>
          </div>
        </header>
        <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-6xl flex-col px-4 sm:px-6">
          <Contenu />
          <footer className="no-print mt-16 flex flex-col gap-3 border-t border-border pt-6 pb-28 text-sm text-muted-foreground md:flex-row md:justify-between md:pb-8">
            <p>Information non officielle, seul Légifrance fait foi</p>
            <p className="flex flex-wrap gap-x-5 gap-y-2"><Link to="/sources" className="hover:text-foreground">Sources et veille</Link><Link to="/confidentialite" className="hover:text-foreground">Confidentialité</Link><Link to="/contact" className="hover:text-foreground">Contact</Link></p>
          </footer>
        </div>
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
      <Route path="/plus" element={<PlusPage />} />
      <Route path="/sources" element={<SourcesPage />} />
      <Route path="/changements" element={<ChangementsPage />} />
      <Route path="/stats" element={<StatsPage />} />
      <Route path="/confidentialite" element={<ConfidentialitePage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/compte" element={<AccountPage />} />
      <Route path="/admin" element={<AdminPage />} />
      <Route path="*" element={<p>Page introuvable. <Link className="lien" to="/">Retour à la recherche</Link></p>} />
    </Routes>
  </Rubrique>
);
