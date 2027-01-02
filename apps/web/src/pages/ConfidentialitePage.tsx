import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Database, Globe, Scale, Share2, ShieldCheck, Smartphone, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COMPTES_ACTIFS, RESPONSABLE } from "@/lib/compte";

const SUJETS = {
  appareil: ["Ce qui reste sur votre appareil", Smartphone],
  usages: ["Quelles données, pourquoi, combien de temps", Database],
  destinataires: ["Qui reçoit des données", Share2],
  "hors-ue": ["Données hors de l'Union européenne", Globe],
  securite: ["Comment elles sont protégées", ShieldCheck],
  droits: ["Vos droits", Scale],
} satisfies Record<string, [string, LucideIcon]>;

function Bloc({ id, children }: { id: keyof typeof SUJETS; children: ReactNode }) {
  const [titre, Icone] = SUJETS[id];
  return (
    <section id={id} tabIndex={-1} aria-labelledby={`t-${id}`} className="panneau grid scroll-mt-28 gap-x-5 gap-y-4 p-5 outline-none sm:grid-cols-[2.75rem_minmax(0,1fr)] sm:p-7">
      <span aria-hidden="true" className="grid size-11 place-items-center rounded-xl border border-border bg-muted text-primary"><Icone className="size-5" strokeWidth={1.75} /></span>
      <div className="max-w-[75ch] space-y-4"><h2 id={`t-${id}`} className="sm:pt-1.5">{titre}</h2>{children}</div>
    </section>
  );
}
/** Pas de lien « #… » : l'adresse de l'app s'en sert déjà pour ses pages. */
const aller = (id: string) => { const e = document.getElementById(id)!; e.scrollIntoView({ block: "start" }); e.focus({ preventScroll: true }); };
const Lien = ({ href, children }: { href: string; children: ReactNode }) => <a className="lien" href={href} target="_blank" rel="noreferrer">{children}</a>;
const Liste = ({ children }: { children: ReactNode }) => <ul className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">{children}</ul>;

/** Une utilisation des données, avec les mentions exigées par l'article 13 du RGPD. */
function Usage({ titre, lignes }: { titre: string; lignes: [string, ReactNode][] }) {
  return (
    <section className="py-5 first:pt-2 last:pb-0">
      <h3 className="font-semibold">{titre}</h3>
      <dl className="mt-3 divide-y divide-border">
        {lignes.map(([nom, texte]) => <div key={nom} className="grid gap-x-6 gap-y-0.5 py-2.5 last:pb-0 sm:grid-cols-[8.5rem_1fr]"><dt className="text-sm text-muted-foreground sm:pt-0.5">{nom}</dt><dd>{texte}</dd></div>)}
      </dl>
    </section>
  );
}

/**
 * À tenir à jour avec supabase/*.sql, la fonction « repondre » et src/lib/natinfo.ts : chaque phrase décrit ce que fait réellement l'app.
 * Plan suivi : liste des informations à donner selon la CNIL (RGPD, articles 12 et 13).
 */
export function ConfidentialitePage() {
  const contact = RESPONSABLE && (/#\/contact$/.test(RESPONSABLE.contact)
    ? <Link className="lien" to="/contact">formulaire de contact</Link>
    : /^https?:/.test(RESPONSABLE.contact)
    ? <Lien href={RESPONSABLE.contact}>{RESPONSABLE.contact.replace(/^https?:\/\//, "")}</Lien>
    : <a className="lien" href={`mailto:${RESPONSABLE.contact}`}>{RESPONSABLE.contact}</a>);
  return (
    <article className="space-y-4 text-[0.9375rem] leading-relaxed">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <header className="panneau space-y-5 p-5 sm:p-8">
          <h1>Protection des données</h1>
          <p className="max-w-[65ch] text-muted-foreground">Ce que NAT-INF fait de vos données, au sens du règlement européen (RGPD) et de la loi Informatique et Libertés.</p>
      <section aria-labelledby="t-responsable" className="max-w-[65ch] space-y-1.5"><h2 id="t-responsable" className="font-sans text-base">Qui est responsable</h2>
      {RESPONSABLE ? <p>{RESPONSABLE.nom} décide de l'utilisation de vos données. Pour toute question ou demande : {contact}.</p> : <p>Non renseigné. La création de compte reste fermée tant que cette information manque.</p>}
      </section>
          <nav aria-labelledby="t-sommaire" className="border-t border-border pt-5">
            <h2 id="t-sommaire" className="font-sans text-base">Sur cette page</h2>
            <ul className="mt-2 grid sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-1">
              {Object.entries(SUJETS).map(([id, [titre, Icone]]) => <li key={id}><button type="button" onClick={() => aller(id)} className="flex min-h-11 w-full items-center gap-3 text-left hover:text-primary"><Icone className="size-4 shrink-0 text-muted-foreground" />{titre}</button></li>)}
            </ul>
          </nav>
        </header>
        <aside className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <section aria-labelledby="t-bref" className="panneau space-y-4 p-5 sm:p-6">
            <p className="flex items-center gap-3 border-b border-border pb-4"><CalendarDays className="size-5 shrink-0 text-primary" strokeWidth={1.75} /><span><span className="block text-sm text-muted-foreground">Dernière mise à jour</span><strong className="font-semibold">2 janvier 2027</strong></span></p>
            <h2 id="t-bref" className="font-sans text-base">En bref</h2>
            <Liste>
              <li>L'app s'utilise en entier sans compte.</li>
              <li>Vos recherches, vos listes, vos notes, vos dossiers et votre voix restent sur votre appareil.</li>
              <li>Ni publicité, ni suivi des visiteurs, ni revente de données.</li>
              {COMPTES_ACTIFS && <li>Vous pouvez télécharger ou effacer votre compte vous-même, à tout moment.</li>}
            </Liste>
          </section>
          <section aria-labelledby="t-agir" className="panneau space-y-4 p-5 sm:p-6">
            <h2 id="t-agir" className="font-sans text-base">Agir sur vos données</h2>
            <p>Voyez ce qui est gardé sur l'appareil et supprimez-le{COMPTES_ACTIFS && ", ou gérez votre compte"}.</p>
            <p className="flex flex-wrap gap-2"><Button size="sm" className="h-11" asChild><Link to="/stockage">Espace de stockage</Link></Button>{COMPTES_ACTIFS && <Button size="sm" className="h-11" variant="outline" asChild><Link to="/compte">Votre compte</Link></Button>}</p>
            {contact && <p className="text-sm text-muted-foreground">Une question ou une demande : {contact}</p>}
          </section>
        </aside>
      </div>

      <Bloc id="appareil">
        <Liste>
          <li><strong className="font-semibold">Recherches :</strong> elles se font sur l'appareil et ne sont pas envoyées.</li>
          <li><strong className="font-semibold">Fiches vues récemment :</strong> les numéros des 10 dernières fiches ouvertes restent sur l'appareil, visibles sur l'accueil par toute personne qui utilise votre session. Le bouton Effacer les supprime.</li>
          <li><strong className="font-semibold">Recherche par IA :</strong> le modèle tourne sur l'appareil. Les faits décrits ne sont ni envoyés ni enregistrés, et s'effacent à la fermeture de l'app.</li>
          <li><strong className="font-semibold">Dictée :</strong> le micro ne s'ouvre que si vous touchez Dicter. Le son est transcrit par l'appareil, gardé en mémoire le temps de la transcription, puis oublié. Il n'est ni envoyé ni enregistré.</li>
          <li><strong className="font-semibold">Gardes à vue :</strong> la fiche ne demande jamais l'identité de la personne. Elle reste sur l'appareil, comme son décompte. Les alarmes d'agenda ne contiennent que l'heure et un numéro de personne ; si votre agenda est synchronisé, elles le suivent.</li>
          {COMPTES_ACTIFS && <li><strong className="font-semibold">Alertes app fermée, seulement si vous les activez :</strong> notre serveur chez Supabase reçoit l'adresse technique de notification de votre appareil et les heures d'alerte, sans compte ni contenu. Le signal passe par le service de votre navigateur (Google, Apple, Mozilla ou Microsoft) et ne contient aucun texte. Base légale : votre accord (art. 6.1.a), que vous retirez avec le bouton Arrêter. Chaque heure est effacée après l'alerte, au plus tard une heure après.</li>}
          <li><strong className="font-semibold">Dossiers, notes d'astreinte et notes par fiche :</strong> enregistrés sur l'appareil seulement, sans chiffrement par l'app. Toute personne qui utilise votre session peut les lire. Ils restent jusqu'à ce que vous les supprimiez.</li>
          <li><strong className="font-semibold">Exports PDF :</strong> écrits dans le dossier que vous choisissez. L'app ne lit et ne supprime que les fichiers qu'elle y a créés. Elle y tient aussi une copie, non chiffrée, de vos listes, dossiers et notes, pour les retrouver après une désinstallation. Si ce dossier est synchronisé avec un service en ligne, ce service les reçoit.</li>
          <li><strong className="font-semibold">Chef de prévention :</strong> le lieu, la date et les faits saisis s'effacent aussi à la fermeture.</li>
          <li><strong className="font-semibold">Enregistrés sur l'appareil :</strong> vos listes, votre thème, les fiches, mémentos et textes gardés hors ligne, les codes déjà ouverts{COMPTES_ACTIFS && ", la session de votre compte"}.</li>
        </Liste>
        <p>Si vous notez des informations sur des personnes dans un cadre professionnel, les règles de votre service s'appliquent : évitez les noms, adresses et plaques.</p>
        <p>L'app n'utilise aucun cookie publicitaire ni de mesure d'audience. Ce stockage est nécessaire à son fonctionnement et ne demande donc pas votre accord. La page <Link className="lien" to="/stockage">Espace de stockage</Link> montre ce qui est gardé et permet de le supprimer. Effacer les données du site dans votre navigateur supprime tout.</p>
      </Bloc>

      <Bloc id="usages">
        <div className="divide-y divide-border">
          <Usage titre="Consulter l'app" lignes={[
            ["Données", "Votre adresse IP, transmise par toute connexion à internet."],
            ["But", "Afficher le site et le protéger contre les attaques."],
            ["Base légale", "Notre intérêt légitime à fournir un service sûr (art. 6.1.f)."],
            ["Durée", "Celle des journaux techniques de nos prestataires. Nous n'y ajoutons rien."],
            ...(COMPTES_ACTIFS ? [["Compteur", "Ouvrir une fiche ajoute 1 au total du jour de cette fiche. Ce total ne contient ni compte, ni appareil, ni adresse IP : il ne permet pas de vous reconnaître."] as [string, string]] : []),
          ]} />
          {COMPTES_ACTIFS && <>
            <Usage titre="Nous écrire" lignes={[
              ["Données", "Votre adresse e-mail, votre message, la date et notre réponse."],
              ["But", "Vous répondre."],
              ["Base légale", "Notre intérêt légitime à répondre aux messages reçus (art. 6.1.f)."],
              ["Obligatoire", "L'adresse et le message. Sans eux, nous ne pouvons pas répondre."],
              ["Durée", "Un an dans l'app, puis effacement automatique. La réponse envoyée reste dans la messagerie Gmail de l'app jusqu'à son effacement, que vous pouvez demander."],
            ]} />
            <Usage titre="Avoir un compte et proposer des améliorations" lignes={[
              ["Données", "Adresse e-mail, mot de passe (jamais conservé en clair), pseudo, métier, suggestions et réponses reçues, date de votre dernier passage. Nom et prénom si vous le souhaitez."],
              ["But", "Vous connecter, recevoir vos suggestions et vous montrer leur suite."],
              ["Base légale", "Le service que vous demandez en créant le compte (art. 6.1.b)."],
              ["Déblocage d'une journée", "Si vous demandez à rouvrir une journée close, l'administrateur reçoit votre pseudo, votre métier, le jour et votre motif. Vos notes ne sont jamais envoyées. La demande est effacée au bout de 90 jours."],
              ["Obligatoire", "Adresse, mot de passe, pseudo et métier. Sans eux, le compte ne peut pas être créé."],
              ["Durée", "Jusqu'à la suppression du compte, ou deux ans après votre dernier passage. Tout est alors effacé automatiquement."],
            ]} />
            <Usage titre="Protéger les comptes" lignes={[
              ["Données", "Adresse IP et navigateur de vos connexions."],
              ["But", "Repérer et bloquer les accès frauduleux."],
              ["Base légale", "Notre intérêt légitime à sécuriser les comptes (art. 6.1.f)."],
              ["Durée", "Tant que la session existe, et au plus tard jusqu'à la suppression du compte. Les journaux techniques suivent la durée fixée par Supabase."],
            ]} />
          </>}
        </div>
        <p>Aucune décision automatisée ni aucun profilage n'est fait à partir de vos données.</p>
      </Bloc>

      <Bloc id="destinataires">
        <Liste>
          {COMPTES_ACTIFS && <li><strong className="font-semibold">Les administrateurs de l'app</strong> lisent les messages, les profils et les suggestions.</li>}
          <li><strong className="font-semibold">GitHub</strong> héberge le site et enregistre l'adresse IP des visiteurs pour la sécurité.</li>
          {COMPTES_ACTIFS && <>
            <li><strong className="font-semibold">Supabase</strong> héberge, dans l'Union européenne, les comptes, les messages, les compteurs, les mémentos, les listes communes et les annonces de l'accueil.</li>
            <li><strong className="font-semibold">Google (Gmail)</strong> achemine nos réponses à vos messages.</li>
          </>}
          <li><strong className="font-semibold">natinfo.app</strong> reçoit votre adresse IP et le numéro de la fiche quand vous l'ouvrez, pour afficher sa rédaction détaillée. Ajouter une fiche à une liste demande aussi les autres fiches de cette liste. La copie reste 30 jours sur votre appareil.</li>
          <li><strong className="font-semibold">Hugging Face</strong> reçoit votre adresse IP si vous téléchargez le modèle de recherche par IA ou celui de dictée.</li>
          <li><strong className="font-semibold">codes.droit.org et dictionnaire-juridique.com</strong> reçoivent votre adresse IP quand vous ouvrez un code ou une définition : leur page s'affiche dans l'app, avec leurs propres règles et cookies éventuels.</li>
          <li><strong className="font-semibold">Les autres sites que vous ouvrez</strong> depuis l'app, comme Légifrance, appliquent leurs propres règles.</li>
        </Liste>
      </Bloc>

      <Bloc id="hors-ue">
        <p>GitHub{COMPTES_ACTIFS && ", Google, Supabase"} et Hugging Face ont des activités aux États-Unis ou y sont établis : des données peuvent y être traitées.</p>
        <Liste>
          <li>GitHub s'appuie sur les clauses types de la Commission européenne et sur le cadre de protection des données entre l'Union et les États-Unis : <Lien href="https://docs.github.com/fr/site-policy/privacy-policies/github-general-privacy-statement">sa déclaration</Lien>.</li>
          {COMPTES_ACTIFS && <>
            <li>Supabase s'engage par les mêmes clauses types : <Lien href="https://supabase.com/legal/dpa">son contrat de protection des données</Lien>.</li>
            <li>Google décrit ses garanties dans <Lien href="https://policies.google.com/privacy/frameworks?hl=fr">ses règles sur les transferts</Lien>.</li>
          </>}
          <li>Le téléchargement depuis Hugging Face est facultatif : <Lien href="https://huggingface.co/privacy">ses règles</Lien>.</li>
        </Liste>
      </Bloc>

      <Bloc id="securite">
        <p>Les échanges sont chiffrés (HTTPS).{COMPTES_ACTIFS && " La base vérifie les droits à chaque demande : vous n'accédez qu'à votre profil et à vos suggestions, et seuls les administrateurs lisent les messages."}</p>
        {COMPTES_ACTIFS && <p>N'écrivez dans un message ou une suggestion ni nom, ni plaque, ni élément de procédure : l'app n'est pas prévue pour les recevoir.</p>}
      </Bloc>

      <Bloc id="droits">
        <Liste>
          <li><strong className="font-semibold">Accès :</strong> savoir ce que nous avons sur vous et en recevoir une copie.</li>
          <li><strong className="font-semibold">Rectification :</strong> corriger une donnée fausse.</li>
          <li><strong className="font-semibold">Effacement :</strong> faire supprimer vos données.</li>
          <li><strong className="font-semibold">Limitation :</strong> geler leur utilisation le temps d'une vérification.</li>
          <li><strong className="font-semibold">Opposition :</strong> refuser les utilisations fondées sur notre intérêt légitime.</li>
          {COMPTES_ACTIFS && <li><strong className="font-semibold">Portabilité :</strong> récupérer les données de votre compte dans un fichier réutilisable.</li>}
          <li><strong className="font-semibold">Après votre décès :</strong> laisser des consignes sur le sort de vos données.</li>
        </Liste>
        {COMPTES_ACTIFS && <p>Dans <Link className="lien" to="/compte">votre compte</Link>, vous pouvez corriger votre profil, télécharger vos données et supprimer le compte sans nous écrire.</p>}
        <p>Pour le reste, {contact ? <>écrivez par ce moyen : {contact}</> : "le contact sera indiqué ici"}. C'est gratuit et vous aurez une réponse sous un mois. Nous ne demandons une preuve d'identité qu'en cas de doute sérieux.</p>
        <p>Si la réponse ne vous convient pas, vous pouvez <Lien href="https://www.cnil.fr/fr/plaintes">adresser une plainte à la CNIL</Lien>.</p>
      </Bloc>
    </article>
  );
}
