import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Plus, TriangleAlert, X } from "lucide-react";
import { Cartouche, Etat } from "@/components/commun";
import { demander } from "@/components/dialogue";
import { Champ } from "@/components/formulaire";
import { Vide } from "@/components/tableau";
import { Button } from "@/components/ui/button";
import type { Memento } from "@/data/contenus";
import { enregistrerMemento, lireMementos, ordonnerMementos, supprimerMemento } from "@/lib/compte";
import type { Base } from "@/lib/data";
import { useAsync, useBase } from "@/lib/hooks";
import { identifiant } from "@/lib/mementos";

const MAX = 80;
const deplacer = <T,>(l: T[], i: number, d: number) => { const x = [...l]; [x[i], x[i + d]] = [x[i + d], x[i]]; return x; };
/** Codes retirés du fichier officiel depuis leur ajout au mémento. */
export const disparus = (m: Memento, base: Base) => m.natinfs.filter((n) => !base.get(n));

const Icone = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30">{children}</button>
);

export function MementosAdmin() {
  const { data, ...etat } = useAsync(lireMementos, []);
  const { data: base, ...etatBase } = useBase();
  const [edite, setEdite] = useState<{ m: Memento; ordre: number; nouveau: boolean } | null>(null);
  const [erreur, setErreur] = useState("");
  if (!base) return <Etat {...etatBase} />;
  if (data === undefined) return <Etat {...etat} />;
  if (data === null) return (
    <div className="panneau space-y-2 p-5">
      <h2>Une étape dans Supabase</h2>
      <p>Pour modifier les mémentos ici, collez le fichier <code>supabase/mementos.sql</code> dans SQL Editor, puis Run. En attendant, les visiteurs voient les mémentos livrés avec l'app.</p>
    </div>
  );
  const ids = data.map((m) => m.id);
  if (edite) return <Editeur {...edite} base={base} pris={ids} onFin={(change) => { setEdite(null); if (change) etat.reload(); }} />;
  const ranger = async (i: number, d: number) => {
    setErreur("");
    try { await ordonnerMementos(deplacer(ids, i, d)); etat.reload(); } catch (e) { setErreur((e as Error).message); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Une modification est visible par tous dès l'enregistrement.</p>
        <Button size="sm" onClick={() => setEdite({ m: { id: "", title: "", subtitle: "", natinfs: [] }, ordre: data.length, nouveau: true })}><Plus className="size-4" />Nouveau mémento</Button>
      </div>
      {erreur && <p role="alert" className="text-sm text-erreur">{erreur}</p>}
      {data.length ? (
        <ul className="panneau divide-y divide-border px-5">
          {data.map((m, i) => { const morts = disparus(m, base); return (
            <li key={m.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 py-3">
              <div className="min-w-0 flex-1 basis-52">
                <Link to={`/mementos/${m.id}`} className="font-medium hover:underline">{m.title}</Link>
                <p className="text-sm text-muted-foreground">{m.natinfs.length} infraction{m.natinfs.length > 1 ? "s" : ""}</p>
                {morts.length > 0 && <p className="flex items-center gap-1.5 text-sm text-alerte"><TriangleAlert className="size-4 shrink-0" />Retiré du fichier officiel : {morts.join(", ")}</p>}
              </div>
              <div className="flex items-center">
                <Icone label={`Monter ${m.title}`} disabled={!i || etat.loading} onClick={() => ranger(i, -1)}><ArrowUp className="size-4" /></Icone>
                <Icone label={`Descendre ${m.title}`} disabled={i === data.length - 1 || etat.loading} onClick={() => ranger(i, 1)}><ArrowDown className="size-4" /></Icone>
                <Button size="sm" variant="outline" className="ml-2" onClick={() => setEdite({ m, ordre: i, nouveau: false })}>Modifier</Button>
              </div>
            </li>
          ); })}
        </ul>
      ) : <div className="panneau"><Vide>Aucun mémento. Créez le premier.</Vide></div>}
    </div>
  );
}

function Editeur({ m, ordre, nouveau, base, pris, onFin }: { m: Memento; ordre: number; nouveau: boolean; base: Base; pris: string[]; onFin: (change: boolean) => void }) {
  const [titre, setTitre] = useState(m.title), [sous, setSous] = useState(m.subtitle), [codes, setCodes] = useState(m.natinfs);
  const [q, setQ] = useState(""), [erreur, setErreur] = useState(""), [occupe, setOccupe] = useState(false);
  const trouves = useMemo(() => (q.trim().length > 1 ? base.search(q).slice(0, 8) : []), [q, base]);
  const change = titre !== m.title || sous !== m.subtitle || codes.join() !== m.natinfs.join();
  const agir = async (f: () => Promise<void>) => {
    setOccupe(true); setErreur("");
    try { await f(); onFin(true); } catch (e) { setErreur((e as Error).message); setOccupe(false); }
  };
  const enregistrer = () => {
    if (titre.trim().length < 2) return setErreur("Donnez un titre d'au moins 2 caractères");
    if (!codes.length) return setErreur("Ajoutez au moins une infraction");
    void agir(() => enregistrerMemento({ id: m.id || identifiant(titre, pris), title: titre.trim(), subtitle: sous.trim(), natinfs: codes }, ordre, nouveau));
  };
  const annuler = async () => { if (!change || (await demander({ titre: "Quitter sans enregistrer ?", texte: "Vos modifications seront perdues.", action: "Quitter", danger: true }))) onFin(false); };
  const supprimer = async () => { if (await demander({ titre: `Supprimer « ${m.title} » ?`, texte: "Il disparaîtra pour tous les visiteurs. Cette suppression est définitive.", action: "Supprimer", danger: true })) void agir(() => supprimerMemento(m.id)); };
  return (
    <div className="space-y-4">
      <h2>{nouveau ? "Nouveau mémento" : `Modifier « ${m.title} »`}</h2>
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
        <h2 className="mb-2">Dans ce mémento ({codes.length})</h2>
        {codes.length ? (
          <ol className="divide-y divide-border">
            {codes.map((n, i) => { const f = base.get(n); return (
              <li key={n} className="flex flex-wrap items-center gap-x-3 py-2">
                <Cartouche n={n} nature={f?.nature ?? "autre"} classe={f?.classe ?? 0} />
                <span className={`min-w-0 flex-1 basis-40 leading-tight ${f ? "libelle line-clamp-2" : "text-sm text-alerte"}`}>{f?.qualification ?? "Retirée du fichier officiel, à remplacer"}</span>
                <span className="ml-auto flex">
                  <Icone label={`Monter ${n}`} disabled={!i} onClick={() => setCodes(deplacer(codes, i, -1))}><ArrowUp className="size-4" /></Icone>
                  <Icone label={`Descendre ${n}`} disabled={i === codes.length - 1} onClick={() => setCodes(deplacer(codes, i, 1))}><ArrowDown className="size-4" /></Icone>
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
