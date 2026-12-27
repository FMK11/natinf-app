import { useEffect, useState } from "react";
import { HashRouter, Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { BookOpen, Calculator, List, Menu, Moon, Search, Sun, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEnLigne } from "@/lib/hooks";
import { cn } from "@/lib/utils";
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
  { to: "/plus", label: "Plus", icon: Menu },
];

function Navigation() {
  return (
    <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-10 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] sm:static sm:border-0 sm:bg-transparent sm:pb-0">
      <ul className="flex sm:gap-1">
        {ONGLETS.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex-1 sm:flex-none">
            <NavLink to={to} className={({ isActive }) => cn("flex h-14 flex-col items-center justify-center gap-1 text-xs sm:h-9 sm:rounded-lg sm:px-3 sm:text-sm", isActive ? "font-semibold text-primary sm:bg-muted" : "text-muted-foreground hover:text-foreground")}>
              <Icon className="size-5 sm:hidden" strokeWidth={1.75} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function HautDePage() {
  const { pathname } = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  const [dark, setDark] = useState(() => (localStorage.getItem("natinf-theme") ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark");
  const enLigne = useEnLigne();
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const basculer = () => { localStorage.setItem("natinf-theme", dark ? "light" : "dark"); setDark(!dark); };

  return (
    <HashRouter>
      <HautDePage />
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <header className="no-print mb-6 flex h-11 items-center justify-between gap-4">
          <Link to="/" className="text-lg font-semibold tracking-tight">NAT-INF</Link>
          <Navigation />
          <div className="flex items-center gap-2">
            {!enLigne && <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><WifiOff className="size-4" />Hors ligne</span>}
            <Button variant="ghost" size="icon" onClick={basculer} aria-label={dark ? "Passer en thème clair" : "Passer en thème sombre"}>
              {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </div>
        </header>
        <main className="flex-1">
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
        </main>
        <footer className="mt-12 pb-24 text-sm text-muted-foreground sm:pb-8">
          Information non officielle, seul Légifrance fait foi. <Link to="/sources" className="lien">Sources et veille</Link> · <Link to="/confidentialite" className="lien">Confidentialité</Link> · <Link to="/contact" className="lien">Contact</Link>
        </footer>
      </div>
    </HashRouter>
  );
}
