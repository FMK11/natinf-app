import { ARevoir, Etat } from "@/components/commun";
import { dateFr } from "@/lib/data";
import { useBase } from "@/lib/hooks";

export function SourcesPage() {
  const { data: base, ...etat } = useBase();
  if (!base) return <Etat {...etat} />;
  const v = base.veille;
  const jours = Math.floor((Date.now() - +new Date(v.controleLe)) / 864e5);
  const lignes: [string, string][] = [
    ["Dernier contrôle automatique", dateFr(v.controleLe)],
    ["Liste NATINF publiée le", dateFr(v.natinfPublieLe)],
    ["Textes de loi à jour au", v.textesAu ? dateFr(v.textesAu) : "Non chargés"],
    ["Contenus relus le", dateFr(v.verifieLe)],
  ];
  return (
    <div className="max-w-3xl space-y-8">
      <h1>Sources et veille</h1>
      {jours > 14 && <p role="alert" className="rounded-2xl border border-alerte/50 bg-alerte/10 p-4 text-sm">Aucun contrôle depuis {jours} jours. Connectez-vous à internet pour actualiser. Si le message reste, vérifiez sur Légifrance.</p>}
      {v.pannes?.map((p) => <p key={p.source} role="status" className="panneau p-4 text-sm">Source « {p.source} » injoignable depuis le {dateFr(p.depuis)}. La dernière version valide reste affichée, le robot réessaie chaque heure.</p>)}
      <dl className="panneau divide-y divide-border text-sm">
        {lignes.map(([k, x]) => <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium tabular-nums">{x}</dd></div>)}
      </dl>
      {v.alertes.length ? <ARevoir alertes={v.alertes} /> : <p className="text-sm">Aucun écart entre les contenus de l'app et les sources officielles.</p>}
      <section className="max-w-prose space-y-3 text-sm leading-relaxed">
        <h2>Comment ça marche</h2>
        <p>Chaque jour, un robot compare les codes et les articles utilisés par les mémentos et les outils aux publications officielles. Si l'une change, le contenu concerné est signalé dans l'app jusqu'à sa relecture.</p>
        <p>Les calculateurs et les mesures ont été comparés aux articles cités. Ils n'ont pas été relus par un juriste : vérifiez le texte avant toute décision.</p>
        <h2>Sources</h2>
        <ul className="space-y-1">
          <li><a className="lien" href="https://www.data.gouv.fr/datasets/liste-des-infractions-en-vigueur-de-la-nomenclature-natinf" target="_blank" rel="noreferrer">Liste NATINF</a>, ministère de la Justice, Licence Ouverte 2.0</li>
          <li><a className="lien" href="https://echanges.dila.gouv.fr/OPENDATA/LEGI/" target="_blank" rel="noreferrer">Base LEGI de Légifrance</a>, DILA, Licence Ouverte 2.0</li>
          <li><a className="lien" href="https://www.courdecassation.fr/recherche-judilibre" target="_blank" rel="noreferrer">Judilibre</a>, Cour de cassation (lien de recherche)</li>
          <li><a className="lien" href="https://natinfo.app/" target="_blank" rel="noreferrer">natinfo.app et ses contributeurs</a> : rédactions, contrôles routiers, peines complémentaires. Une fiche est copiée quand vous l'ouvrez, puis redemandée après 30 jours</li>
          <li><a className="lien" href="https://www.justice.gouv.fr/documentation/ressources/formulaires-notification-droits" target="_blank" rel="noreferrer">Déclarations des droits</a>, ministère de la Justice, Licence Ouverte 2.0 : garde à vue, retenue et audition libre en plus de 30 langues, contrôlées chaque nuit</li>
          <li><a className="lien" href="https://codes.droit.org/" target="_blank" rel="noreferrer">codes.droit.org</a> : codes en PDF (liens directs)</li>
          <li><a className="lien" href="https://www.data.gouv.fr/datasets/fiches-pratiques-et-ressources-de-service-public-gouv-fr-particuliers" target="_blank" rel="noreferrer">Service-Public, Vos droits et démarches</a>, DILA, Licence Ouverte 2.0 : définitions du glossaire, relues chaque mois et reprises telles quelles</li>
          <li><a className="lien" href="https://www.justice.gouv.fr/documentation/ressources/liste-infractions-vigueur-nomenclature-natinf" target="_blank" rel="noreferrer">Glossaire NATINF</a>, ministère de la Justice, Licence Ouverte 2.0 : abréviations des codes et des textes, relues chaque mois</li>
          <li><a className="lien" href="https://statistiques.interieur.gouv.fr/ssmsi/sources-et-methodes-statistiques/glossaire-et-concepts-utilises" target="_blank" rel="noreferrer">Glossaire du SSMSI</a>, ministère de l'Intérieur (liens seulement)</li>
          <li><a className="lien" href="https://www.dictionnaire-juridique.com/" target="_blank" rel="noreferrer">Dictionnaire juridique</a> de Serge Braudo (index et liens)</li>
          <li><a className="lien" href="https://huggingface.co/intfloat/multilingual-e5-small" target="_blank" rel="noreferrer">multilingual-e5-small</a>, licence MIT : modèle de la recherche par IA</li>
          <li><a className="lien" href="https://huggingface.co/onnx-community/whisper-base" target="_blank" rel="noreferrer">Whisper base</a>, licence Apache 2.0 : modèle de la dictée</li>
        </ul>
      </section>
    </div>
  );
}
