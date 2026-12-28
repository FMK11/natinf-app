import { useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, GripVertical, Plus, TriangleAlert, X } from "lucide-react";
import { Cartouche, Etat } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { Champ } from "@/components/formulaire";
import { Vide } from "@/components/tableau";
import { Button } from "@/components/ui/button";
import type { Memento } from "@/data/contenus";
import { enregistrerSelection, lireSelections, ordonnerSelections, supprimerSelection, type Selection } from "@/lib/compte";
import type { Base } from "@/lib/data";
import { placer, useGlisser } from "@/lib/glisser";
import { useAsync, useBase } from "@/lib/hooks";
import { identifiant } from "@/lib/mementos";

const MAX = 80;
/** Codes retirés du fichier officiel depuis leur ajout au mémento. */
export const disparus = (m: Memento, base: Base) => m.natinfs.filter((n) => !base.get(n));

const Icone = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30">{children}</button>
);

const MOTS = {
  mementos: { page: (id: string) => `/mementos/${id}`, nouveau: "Nouveau mémento", dans: "Dans ce mémento", vide: "Aucun mémento. Créez le premier.", etape: "Pour modifier les mémentos ici", attente: "En attendant, les visiteurs voient les mémentos livrés avec l'app.", supprime: "Il disparaîtra pour tous les visiteurs." },
  listes: { page: (id: string) => `/listes/commune-${id}`, nouveau: "Nouvelle liste commune", dans: "Dans cette liste", vide: "Aucune liste commune. Créez la première.", etape: "Pour proposer des listes à tous", attente: "Les listes personnelles restent sur l'appareil de chacun : vous ne les voyez pas.", supprime: "Elle disparaîtra pour tous les visiteurs, sauf pour ceux qui l'ont copiée." },
} as const;

const Poignee = ({ label, ...p }: { label: string } & Pick<ComponentProps<"button">, "onPointerDown" | "onKeyDown" | "disabled">) => (
  <button type="button" aria-label={`Déplacer ${label}`} title="Glisser pour déplacer" {...p} className="grid h-11 w-8 shrink-0 cursor-grab touch-none select-none place-items-center rounded-lg text-muted-foreground hover:text-foreground active:cursor-grabbing disabled:pointer-events-none disabled:opacity-30"><GripVertical className="size-4" /></button>
);
const SAISIE = "rounded-xl bg-background shadow-lg";

export function SelectionsAdmin({ table }: { table: Selection }) {
  const mots = MOTS[table];
  const { data, ...etat } = useAsync(() => lireSelections(table), [table]);
  const { data: base, ...etatBase } = useBase();
  const [edite, setEdite] = useState<{ m: Memento; ordre: number; nouveau: boolean } | null>(null);
  const [erreur, setErreur] = useState(""), [ordre, setOrdre] = useState<string[]>([]);
  const g = useGlisser<HTMLUListElement>((de, vers) => void ranger(de, vers));
  if (!base) return <Etat {...etatBase} />;
  if (data === undefined) return <Etat {...etat} />;
  if (data === null) return (
    <div className="panneau space-y-2 p-5">
      <h2>Une étape dans Supabase</h2>
      <p>{mots.etape}, collez le fichier <code>supabase/{table}.sql</code> dans SQL Editor, puis Run. {mots.attente}</p>
    </div>
  );
  // Le nouvel ordre s'affiche aussitôt, sans attendre la base
  const rang = (id: string) => { const k = ordre.indexOf(id); return k < 0 ? ordre.length : k; };
  const items = ordre.length ? [...data].sort((a, b) => rang(a.id) - rang(b.id)) : data;
  const ids = items.map((m) => m.id);
  if (edite) return <Editeur table={table} {...edite} base={base} pris={ids} onFin={(change) => { setEdite(null); if (change) etat.reload(); }} />;
  async function ranger(de: number, vers: number) {
    const voulu = placer(ids, de, vers);
    setErreur(""); setOrdre(voulu);
    try { await ordonnerSelections(table, voulu); etat.reload(); } catch (e) { setErreur((e as Error).message); setOrdre([]); }
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Une modification est visible par tous dès l'enregistrement.</p>
        <Button size="sm" onClick={() => setEdite({ m: { id: "", title: "", subtitle: "", natinfs: [] }, ordre: data.length, nouveau: true })}><Plus className="size-4" />{mots.nouveau}</Button>
      </div>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
      {data.length ? (
        <ul ref={g.liste} className="panneau divide-y divide-border px-3 sm:px-5">
          {items.map((m, i) => { const morts = disparus(m, base); return (
            <li key={m.id} style={g.style(i)} className={`flex flex-wrap items-center gap-x-2 gap-y-1 py-3 ${g.saisi === i ? SAISIE : ""}`}>
              <Poignee label={m.title} disabled={etat.loading} {...g.poignee(i)} />
              <div className="min-w-0 flex-1 basis-52">
                <Link to={mots.page(m.id)} className="font-medium hover:underline">{m.title}</Link>
                <p className="text-sm text-muted-foreground">{m.natinfs.length} infraction{m.natinfs.length > 1 ? "s" : ""}</p>
                {morts.length > 0 && <p className="flex items-center gap-1.5 text-sm text-alerte"><TriangleAlert className="size-4 shrink-0" />Retiré du fichier officiel : {morts.join(", ")}</p>}
              </div>
              <div className="flex items-center">
                <Icone label={`Monter ${m.title}`} disabled={!i || etat.loading} onClick={() => ranger(i, i - 1)}><ArrowUp className="size-4" /></Icone>
                <Icone label={`Descendre ${m.title}`} disabled={i === items.length - 1 || etat.loading} onClick={() => ranger(i, i + 1)}><ArrowDown className="size-4" /></Icone>
                <Button size="sm" variant="outline" className="ml-2" onClick={() => setEdite({ m, ordre: i, nouveau: false })}>Modifier</Button>
              </div>
            </li>
          ); })}
        </ul>
      ) : <div className="panneau"><Vide>{mots.vide}</Vide></div>}
    </div>
  );
}

function Editeur({ table, m, ordre, nouveau, base, pris, onFin }: { table: Selection; m: Memento; ordre: number; nouveau: boolean; base: Base; pris: string[]; onFin: (change: boolean) => void }) {
  const [titre, setTitre] = useState(m.title), [sous, setSous] = useState(m.subtitle), [codes, setCodes] = useState(m.natinfs);
  const [q, setQ] = useState(""), [erreur, setErreur] = useState(""), [occupe, setOccupe] = useState(false);
  const g = useGlisser<HTMLOListElement>((de, vers) => setCodes((c) => placer(c, de, vers)));
  const trouves = useMemo(() => (q.trim().length > 1 ? base.search(q).slice(0, 8) : []), [q, base]);
  const change = titre !== m.title || sous !== m.subtitle || codes.join() !== m.natinfs.join();
  const agir = async (f: () => Promise<void>) => {
    setOccupe(true); setErreur("");
    try { await f(); onFin(true); } catch (e) { setErreur((e as Error).message); setOccupe(false); }
  };
  const enregistrer = () => {
    if (titre.trim().length < 2) return setErreur("Donnez un titre d'au moins 2 caractères");
    if (!codes.length) return setErreur("Ajoutez au moins une infraction");
    void agir(() => enregistrerSelection(table, { id: m.id || identifiant(titre, pris), title: titre.trim(), subtitle: sous.trim(), natinfs: codes }, ordre, nouveau));
  };
  const annuler = async () => { if (!change || (await demander({ titre: "Quitter sans enregistrer ?", texte: "Vos modifications seront perdues.", action: "Quitter", danger: true }))) onFin(false); };
  const supprimer = async () => { if (await demander({ titre: `Supprimer « ${m.title} » ?`, texte: `${MOTS[table].supprime} Cette suppression est définitive.`, action: "Supprimer", danger: true })) void agir(() => supprimerSelection(table, m.id)); };
  return (
    <div className="space-y-4">
      <h2>{nouveau ? MOTS[table].nouveau : `Modifier « ${m.title} »`}</h2>
      <div className="panneau grid gap-5 p-5 sm:grid-cols-2">
        <Champ label="Titre"><input className="champ" value={titre} maxLength={60} onChange={(e) => setTitre(e.target.value)} /></Champ>
        <Champ label="Sous-titre (facultatif)"><input className="champ" value={sous} maxLength={120} onChange={(e) => setSous(e.target.value)} /></Champ>
      </div>
      <section className="panneau space-y-3 p-5">
        <Champ label="Ajouter une infraction" aide="Numéro, mots ou article"><input className="champ" type="search" value={q} onChange={(e) => setQ(e.target.value)} disabled={codes.length >= MAX} /></Champ>
        {trouves.length > 0 && (
          <ul className="divide-y divide-border">
            {trouves.map((f) => { const deja = codes.includes(f.natinf); return (
              <li key={f.natinf} className="flex items-center gap-3 py-2">
                <Cartouche n={f.natinf} nature={f.nature} classe={f.classe} />
                <span className="libelle line-clamp-2 min-w-0 flex-1 leading-tight">{f.qualification}</span>
                <Button size="sm" variant="outline" disabled={deja || codes.length >= MAX} onClick={() => setCodes((c) => (c.includes(f.natinf) ? c : [...c, f.natinf]))}>{deja ? "Ajoutée" : "Ajouter"}</Button>
              </li>
            ); })}
          </ul>
        )}
        {q.trim().length > 1 && !trouves.length && <p className="text-sm text-muted-foreground">Aucune infraction trouvée</p>}
      </section>
      <section className="panneau p-5">
        <h2 className="mb-2">{MOTS[table].dans} ({codes.length})</h2>
        {codes.length ? (
          <ol ref={g.liste} className="divide-y divide-border">
            {codes.map((n, i) => { const f = base.get(n); return (
              <li key={n} style={g.style(i)} className={`flex flex-wrap items-center gap-x-3 py-2 ${g.saisi === i ? SAISIE : ""}`}>
                <Poignee label={String(n)} {...g.poignee(i)} />
                <Cartouche n={n} nature={f?.nature ?? "autre"} classe={f?.classe ?? 0} />
                <span className={`min-w-0 flex-1 basis-40 leading-tight ${f ? "libelle line-clamp-2" : "text-sm text-alerte"}`}>{f?.qualification ?? "Retirée du fichier officiel, à remplacer"}</span>
                <span className="ml-auto flex">
                  <Icone label={`Monter ${n}`} disabled={!i} onClick={() => setCodes(placer(codes, i, i - 1))}><ArrowUp className="size-4" /></Icone>
                  <Icone label={`Descendre ${n}`} disabled={i === codes.length - 1} onClick={() => setCodes(placer(codes, i, i + 1))}><ArrowDown className="size-4" /></Icone>
                  <Icone label={`Retirer ${n}`} onClick={() => setCodes((c) => c.filter((x) => x !== n))}><X className="size-4" /></Icone>
                </span>
              </li>
            ); })}
          </ol>
        ) : <Vide>Cherchez une infraction ci-dessus pour commencer</Vide>}
      </section>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={occupe || !change} onClick={enregistrer}>{occupe ? "Enregistrement" : "Enregistrer"}</Button>
        <Button variant="outline" disabled={occupe} onClick={annuler}>Annuler</Button>
        {!nouveau && <Button variant="danger" className="sm:ml-auto" disabled={occupe} onClick={supprimer}>Supprimer</Button>}
      </div>
    </div>
  );
}
