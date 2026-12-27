import { useState } from "react";
import { Link } from "react-router-dom";
import { Champ, Formulaire, val } from "@/components/formulaire";
import { COMPTES_ACTIFS, envoyerMessage } from "@/lib/compte";

export function ContactPage() {
  const [envoye, setEnvoye] = useState(false);
  if (!COMPTES_ACTIFS) return <div className="space-y-3"><h1>Contact</h1><p className="max-w-prose text-sm leading-relaxed">Le formulaire n'est pas encore ouvert sur cette version.</p></div>;
  if (envoye) return (
    <div role="status" className="space-y-3">
      <h1>Message envoyé</h1>
      <p className="max-w-prose text-sm leading-relaxed">La réponse arrivera à l'adresse que vous avez indiquée.</p>
      <Link to="/" className="lien text-sm">Retour à la recherche</Link>
    </div>
  );
  return (
    <div className="mx-auto max-w-md space-y-8 sm:pt-6">
      <div className="space-y-2">
        <h1>Contact</h1>
        <p className="text-muted-foreground">Pour une question ou une demande sur vos données. Aucun conseil juridique n'est donné.</p>
      </div>
      <Formulaire large envoi="Envoyer" action={async (f) => {
        // Champ invisible : seul un robot le remplit
        if (!val(f, "site")) await envoyerMessage(val(f, "email"), val(f, "message"));
        setEnvoye(true); return "";
      }}>
        <Champ label="Votre adresse e-mail"><input className="champ" type="email" name="email" required maxLength={254} autoComplete="email" /></Champ>
        <Champ label="Message"><textarea className="champ h-auto py-3" name="message" rows={6} required minLength={10} maxLength={3000} /></Champ>
        <div className="hidden" aria-hidden="true"><input name="site" tabIndex={-1} autoComplete="off" /></div>
        <p className="text-sm text-muted-foreground">N'indiquez aucun élément de procédure. Adresse et message servent à vous répondre et sont effacés au bout d'un an. <Link className="lien" to="/confidentialite">Confidentialité</Link></p>
      </Formulaire>
    </div>
  );
}
