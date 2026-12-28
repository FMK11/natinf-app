import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { COMPTES_ACTIFS, RESPONSABLE } from "@/lib/compte";

const Bloc = ({ titre, children }: { titre: string; children: ReactNode }) => <section className="space-y-2"><h2>{titre}</h2>{children}</section>;
const Lien = ({ href, children }: { href: string; children: ReactNode }) => <a className="lien" href={href} target="_blank" rel="noreferrer">{children}</a>;
const Liste = ({ children }: { children: ReactNode }) => <ul className="list-disc space-y-1 pl-5 marker:text-muted-foreground">{children}</ul>;

/** À tenir à jour avec supabase/schema.sql et supabase/purge.sql : chaque phrase décrit ce que fait réellement l'app. */
export function ConfidentialitePage() {
  const contact = RESPONSABLE && (/#\/contact$/.test(RESPONSABLE.contact)
    ? <Link className="lien" to="/contact">formulaire de contact</Link>
    : /^https?:/.test(RESPONSABLE.contact)
    ? <Lien href={RESPONSABLE.contact}>{RESPONSABLE.contact.replace(/^https?:\/\//, "")}</Lien>
    : <a className="lien" href={`mailto:${RESPONSABLE.contact}`}>{RESPONSABLE.contact}</a>);
  return (
    <article className="max-w-prose space-y-10 text-[0.9375rem] leading-relaxed">
      <header className="space-y-2">
        <h1>Confidentialité</h1>
        <p className="text-muted-foreground">Ni publicité, ni suivi des visiteurs, ni revente de données. L'app s'utilise sans compte.</p>
      </header>

      <Bloc titre="Responsable">
        {RESPONSABLE ? <p>{RESPONSABLE.nom}, joignable à : {contact}</p> : <p>Non renseigné. La création de compte reste fermée tant que cette information manque.</p>}
      </Bloc>

      <Bloc titre="Sans compte">
        <Liste>
          <li>Vos listes, votre thème et les fiches gardées hors ligne restent sur votre appareil. Effacer les données du site les supprime.</li>
          <li>Vos recherches ne sont pas envoyées : elles se font sur l'appareil.</li>
          <li>GitHub, qui héberge le site, enregistre l'adresse IP des visiteurs pour des raisons de sécurité.</li>
          {COMPTES_ACTIFS && <li>Ouvrir une fiche ajoute 1 au compteur du jour de cette fiche. Ce compteur ne contient ni compte, ni appareil, ni adresse IP. Supabase, qui le reçoit, traite l'adresse IP le temps de la connexion et dans ses journaux techniques.</li>}
        </Liste>
      </Bloc>

      {COMPTES_ACTIFS && <>
        <Bloc titre="Formulaire de contact">
          <p>Votre adresse e-mail et votre message servent à vous répondre, notre intérêt légitime (RGPD, art. 6.1.f). Les deux sont nécessaires. Seuls les administrateurs les lisent. La réponse part par Gmail : Google traite alors votre adresse et le texte échangé, y compris hors de l'Union européenne. Ils sont effacés au bout d'un an, ou plus tôt à votre demande.</p>
        </Bloc>
        <Bloc titre="Avec un compte">
          <p>Le compte est facultatif. Il sert seulement à envoyer et suivre des suggestions.</p>
          <Liste>
            <li><strong className="font-semibold">Nécessaires :</strong> adresse e-mail, mot de passe (jamais conservé en clair), pseudo, métier. Sans eux, le compte ne peut pas être créé.</li>
            <li><strong className="font-semibold">Facultatifs :</strong> nom et prénom.</li>
            <li><strong className="font-semibold">Ajoutés par l'usage :</strong> vos suggestions et leurs réponses, la date de votre dernier passage, l'adresse IP et le navigateur de vos connexions.</li>
          </Liste>
          <p>N'écrivez dans une suggestion ni nom, ni plaque, ni élément de procédure.</p>
        </Bloc>
        <Bloc titre="Pourquoi nous y sommes autorisés">
          <Liste>
            <li>Compte et suggestions : fournir le service que vous demandez (RGPD, art. 6.1.b).</li>
            <li>Adresse IP et navigateur : protéger les comptes, notre intérêt légitime (RGPD, art. 6.1.f).</li>
          </Liste>
        </Bloc>
        <Bloc titre="Qui y a accès">
          <Liste>
            <li>Vous, et les administrateurs de l'app.</li>
            <li>Supabase, prestataire qui héberge la base dans l'Union européenne. Société américaine, elle peut intervenir depuis un pays hors de l'Union, dans le cadre de <Lien href="https://supabase.com/legal/dpa">son contrat de protection des données</Lien>.</li>
          </Liste>
          <p>Aucune décision automatisée n'est prise à partir de vos données.</p>
        </Bloc>
        <Bloc titre="Combien de temps">
          <p>Jusqu'à la suppression du compte, ou 2 ans après votre dernier passage : le compte, le profil et les suggestions sont alors effacés automatiquement.</p>
        </Bloc>
      </>}

      <Bloc titre="Chef de prévention">
        <p>Le lieu, la date et les faits que vous saisissez ne sont ni envoyés ni enregistrés. Ils s'effacent à la fermeture de l'app.</p>
      </Bloc>

      <Bloc titre="Cookies">
        <p>Aucun cookie publicitaire ni de suivi. Le stockage de l'appareil sert uniquement au fonctionnement : thème, listes, hors-ligne{COMPTES_ACTIFS && ", session du compte"}.</p>
      </Bloc>

      <Bloc titre="Vos droits">
        {COMPTES_ACTIFS && <p>Dans <Link className="lien" to="/compte">votre compte</Link>, vous pouvez corriger votre profil, télécharger vos données et supprimer votre compte.</p>}
        <p>Vous pouvez aussi demander l'accès, la rectification, l'effacement, la limitation ou la portabilité de vos données, et vous opposer aux traitements fondés sur l'intérêt légitime{contact && <>, par ce moyen : {contact}</>}. Réponse sous un mois.</p>
        <p>En cas de désaccord, vous pouvez saisir la <Lien href="https://www.cnil.fr/fr/plaintes">CNIL</Lien>.</p>
      </Bloc>
      <p className="text-muted-foreground">Mise à jour le 28 décembre 2026</p>
    </article>
  );
}
