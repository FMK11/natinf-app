import { useState } from "react";
import { Link } from "react-router-dom";
import { CircleCheck, Clock3, Scale, ShieldCheck } from "lucide-react";
import { Champ, Formulaire, val } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import { COMPTES_ACTIFS, envoyerMessage } from "@/lib/compte";

const REPERES = [
  [ShieldCheck, "Votre adresse reste privée", "Seuls les administrateurs la voient, pour vous répondre."],
  [Clock3, "Effacé au bout d'un an", "Ou avant, si vous le demandez."],
  [Scale, "Pas de conseil juridique", "N'indiquez aucun élément de procédure en cours."],
] as const;
const MAX = 3000;

export function ContactPage() {
  const [envoye, setEnvoye] = useState("");
  const [longueur, setLongueur] = useState(0);
  if (!COMPTES_ACTIFS) return <div className="space-y-3"><h1>Contact</h1><p className="max-w-prose leading-relaxed">Le formulaire n'est pas encore ouvert sur cette version.</p></div>;
  return (
    <div className="dark scene text-foreground grid gap-8 rounded-[2rem] p-5 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14 lg:p-14">
      <div className="space-y-8 text-white">
        <div className="space-y-4">
          <h1 className="text-4xl sm:text-5xl">Écrivez-nous</h1>
          <p className="max-w-[42ch] text-lg leading-relaxed text-white/80">Une question, une erreur sur une fiche ou une demande sur vos données</p>
        </div>
        <ul className="hidden space-y-5 sm:block">
          {REPERES.map(([Icon, titre, detail]) => (
            <li key={titre} className="flex gap-4"><Icon className="mt-0.5 size-5 shrink-0 text-or" strokeWidth={1.75} /><p><strong className="block font-semibold">{titre}</strong><span className="text-white/75">{detail}</span></p></li>
          ))}
        </ul>
      </div>
      <div className="verre relative self-center rounded-[1.75rem] p-5 sm:p-8">
        {envoye ? (
          <div role="status" className="space-y-5 py-6 text-center motion-safe:animate-apparition">
            <CircleCheck className="mx-auto size-12 text-ok" strokeWidth={1.5} />
            <div className="space-y-2"><h2 className="text-2xl">Message envoyé</h2><p>La réponse arrivera à <strong className="break-all font-semibold">{envoye}</strong></p></div>
            <Button asChild><Link to="/">Retour à la recherche</Link></Button>
          </div>
        ) : (
          <Formulaire large envoi="Envoyer le message" action={async (f) => {
            // Champ invisible : seul un robot le remplit
            if (!val(f, "site")) await envoyerMessage(val(f, "email"), val(f, "message"));
            setEnvoye(val(f, "email")); return "";
          }}>
            <Champ label="Votre adresse e-mail"><input className="champ" type="email" name="email" required maxLength={254} autoComplete="email" /></Champ>
            <Champ label="Message"><textarea className="champ h-auto resize-y py-3" name="message" rows={7} required minLength={10} maxLength={MAX} onChange={(e) => setLongueur(e.target.value.length)} /></Champ>
            <div className="hidden" aria-hidden="true"><input name="site" tabIndex={-1} autoComplete="off" /></div>
            <p className="flex justify-between gap-4 text-sm text-muted-foreground"><span><Link className="lien" to="/confidentialite">Confidentialité</Link><span className="sm:hidden">. Aucun élément de procédure, message effacé au bout d'un an.</span></span><span className="shrink-0 tabular-nums">{longueur.toLocaleString("fr-FR")} / {MAX.toLocaleString("fr-FR")}</span></p>
          </Formulaire>
        )}
      </div>
    </div>
  );
}
