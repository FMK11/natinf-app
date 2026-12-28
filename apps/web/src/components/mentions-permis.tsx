import { useState } from "react";
import { Delais, Lignes, versItems } from "@/components/carte-grise";
import { Repli } from "@/components/commun";
import { Champ } from "@/components/formulaire";
import { Codes, Rubrique } from "@/components/vehicules";
import { chercherPermis, CODES_PERMIS, INFRACTIONS_PERMIS, LETTRES_PERMIS, NON_RESPECT, NOTES_PERMIS, VALIDITE } from "@/data/mentions-permis";

export function MentionsPermis() {
  const [q, setQ] = useState("");
  const cherche = q.trim() !== "", trouves = chercherPermis(q);
  return (
    <>
      <div className="space-y-3">
        <Champ label="Chercher une mention" aide="Un code (78), plusieurs à la suite (01.06, 78) ou un mot (automatique)"><input className="champ" type="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" spellCheck={false} /></Champ>
        <p role="status" className={cherche ? "text-sm text-muted-foreground" : "sr-only"}>{cherche && (trouves.length ? `${trouves.length} résultat${trouves.length > 1 ? "s" : ""}` : "Aucun résultat. Essayez le code seul, par exemple 78, ou un seul mot.")}</p>
        {trouves.length > 0 && <div className="panneau overflow-hidden"><Lignes items={trouves} notes={NOTES_PERMIS} /></div>}
      </div>
      {!cherche && <>
        <Rubrique titre="Codes">
          <div className="space-y-3">
            {CODES_PERMIS.map((r) => <Repli key={r.titre} titre={r.titre} detail={r.titre.startsWith("Codes") ? undefined : `${r.lignes[0][0]} à ${r.lignes[r.lignes.length - 1][0]}`}><Lignes items={versItems(r.lignes)} notes={NOTES_PERMIS} /></Repli>)}
            <Repli titre="Lettres après un code" detail="De a à g, pour préciser les codes 01 à 44"><Lignes items={versItems(LETTRES_PERMIS)} /></Repli>
          </div>
        </Rubrique>
        <Rubrique titre="Mention non respectée"><Delais items={NON_RESPECT} /></Rubrique>
        <Rubrique titre="Validité du permis"><Delais items={VALIDITE} /></Rubrique>
        <Rubrique titre="Infractions">
          <div className="space-y-3">{INFRACTIONS_PERMIS.map((g) => <Repli key={g.titre} titre={g.titre} note={g.codes.length}><div className="px-5 py-3 sm:px-6"><Codes codes={g.codes} /></div></Repli>)}</div>
        </Rubrique>
      </>}
    </>
  );
}
