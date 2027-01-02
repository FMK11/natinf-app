import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Download, LoaderCircle, Sparkles } from "lucide-react";
import { Cartouche } from "@/components/commun";
import { ajouterTexte, Dictee } from "@/components/dictee";
import { Reste } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import type { Proposition } from "@/ia/classer";
import { TAILLE_MO } from "@/ia/modele";
import type { Demande, Reponse } from "@/ia/worker";
import { libelleNature, type Base } from "@/lib/data";

const DEJA = "natinf-ia";
type Etat = { nom: "repos" | "pret" | "calcul" } | { nom: "charge"; pct: number } | { nom: "erreur"; message: string };

/** Gardé hors du composant : le modèle reste en mémoire et le récit survit à l'ouverture d'une fiche. Rien n'est enregistré. */
let agent: Worker | null = null, agentPret = false, dernier: { faits: string; items: Proposition[] } = { faits: "", items: [] };

export function RechercheParFaits({ base }: { base: Base }) {
  const [faits, setFaits] = useState(dernier.faits);
  const [items, setItems] = useState(dernier.items);
  const [etat, setEtat] = useState<Etat>({ nom: agentPret ? "pret" : "repos" });
  const connu = useRef(localStorage.getItem(DEJA) !== null);
  const demande = useRef(0), texte = useRef(faits);
  texte.current = faits;

  const envoyer = (d: Demande) => agent!.postMessage(d);
  const chercher = () => { setEtat({ nom: "calcul" }); envoyer({ type: "chercher", id: ++demande.current, faits: texte.current }); };

  const brancher = () => {
    agent!.onmessage = ({ data }: MessageEvent<Reponse>) => {
      if (data.type === "avance") setEtat({ nom: "charge", pct: data.pct });
      else if (data.type === "pret") {
        agentPret = true; connu.current = true; localStorage.setItem(DEJA, "1");
        if (texte.current.trim().length > 7) chercher(); else setEtat({ nom: "pret" });
      } else if (data.type === "resultat") {
        if (data.id !== demande.current) return;
        dernier = { faits: texte.current, items: data.propositions };
        setItems(data.propositions); setEtat({ nom: "pret" });
      } else {
        if (!agentPret) { agent?.terminate(); agent = null; }
        setEtat({ nom: "erreur", message: data.message });
      }
    };
    agent!.onerror = () => { agent?.terminate(); agent = null; agentPret = false; setEtat({ nom: "erreur", message: "L'IA n'a pas pu démarrer sur cet appareil. La recherche par mots reste disponible." }); };
  };
  // Retour depuis une fiche : le travailleur tourne déjà, on rebranche ses réponses sur ce nouvel écran.
  useEffect(() => { if (agent) brancher(); return () => { dernier = { ...dernier, faits: texte.current }; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lancer = () => {
    if (agentPret) return chercher();
    if (!agent) agent = new Worker(new URL("../ia/worker.ts", import.meta.url), { type: "module" });
    brancher();
    setEtat({ nom: "charge", pct: 0 });
    envoyer({ type: "charger", rows: base.rows, vecteurs: new URL(`${import.meta.env.BASE_URL}data/vecteurs.bin?v=${base.publieLe}`, document.baseURI).href });
  };
  const occupe = etat.nom === "charge" || etat.nom === "calcul";

  return (
    <div className="space-y-6">
      <form className="verre recherche p-3" onSubmit={(e) => { e.preventDefault(); if (faits.trim().length > 7 && !occupe) lancer(); }}>
        <textarea value={faits} onChange={(e) => setFaits(e.target.value)} rows={5} maxLength={4000} aria-label="Faits à qualifier" placeholder="Décrivez les faits, en une phrase ou un paragraphe"
          className="block w-full resize-y bg-transparent px-2 py-1 text-lg leading-relaxed outline-none placeholder:text-muted-foreground" />
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-2 pb-1"><Dictee onTexte={(t) => setFaits(ajouterTexte(texte.current, t).slice(0, 4000))} />{faits.length > 3200 && <Reste n={faits.length} max={4000} />}</div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border px-2 pt-3">
          <p className="max-w-[46ch] text-sm text-muted-foreground">L'IA tourne sur votre appareil : le texte n'est ni envoyé, ni enregistré.</p>
          <Button type="submit" disabled={faits.trim().length < 8 || occupe}>
            {occupe ? <LoaderCircle className="size-4 motion-safe:animate-spin" /> : connu.current ? <Sparkles className="size-4" /> : <Download className="size-4" />}
            {etat.nom === "charge" ? (etat.pct ? `Chargement ${etat.pct} %` : "Chargement") : etat.nom === "calcul" ? "Recherche" : connu.current ? "Proposer des NATINF" : `Télécharger l'IA et chercher (${TAILLE_MO} Mo)`}
          </Button>
        </div>
      </form>
      {!connu.current && etat.nom === "repos" && <p className="text-sm text-muted-foreground">Un seul téléchargement, de préférence en Wi-Fi. L'IA marche ensuite sans réseau.</p>}
      {etat.nom === "erreur" && <p role="alert" className="rounded-2xl border border-erreur/40 bg-erreur/10 px-4 py-3 text-sm text-erreur">{etat.message}</p>}
      {items.length > 0 && (
        <section aria-live="polite" className="space-y-3">
          <h2>Infractions proposées</h2>
          <p className="max-w-prose text-sm text-muted-foreground">Classées par proximité avec votre texte, pas par certitude. Lisez la définition avant de retenir un code.</p>
          <ul className="panneau divide-y divide-border overflow-hidden">
            {items.map((p) => { const d = base.get(p.natinf)!; return (
              <li key={p.natinf}><Link to={`/infraction/${p.natinf}`} className="block space-y-2 px-4 py-4 hover:bg-muted/60 focus-visible:-outline-offset-2 sm:px-5">
                <span className="flex flex-wrap items-center gap-3"><Cartouche n={d.natinf} nature={d.nature} classe={d.classe} /><span className="text-sm font-medium text-muted-foreground">{libelleNature(d.nature, d.classe)}</span></span>
                <span className="libelle block">{d.qualification}</span>
                <span className="block text-sm text-muted-foreground">Rapproché de « {p.phrase.length > 110 ? `${p.phrase.slice(0, 110)}…` : p.phrase} »{p.communs.length > 0 && `, mots communs : ${p.communs.join(", ").toLowerCase()}`}</span>
              </Link></li>
            ); })}
          </ul>
        </section>
      )}
    </div>
  );
}
