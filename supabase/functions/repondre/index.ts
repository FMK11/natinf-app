// Fonction Supabase « repondre » : envoie par Gmail la réponse d'un administrateur à un message de contact.
// Deux voies, une seule suffit :
// - relais Google Apps Script (relais-gmail.gs), sans validation en deux étapes : secrets MAIL_RELAIS (adresse /exec) et MAIL_CLE ;
// - SMTP de Gmail : secrets MAIL_ADRESSE et MAIL_MOT_DE_PASSE (mot de passe d'application Google).
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const rendre = (status: number, corps: unknown) => new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const ERREURS_RELAIS: Record<string, string> = {
  cle: "Le relais refuse la clé : MAIL_CLE doit être celle affichée par « preparer »",
  quota: "Limite d'envoi Gmail atteinte pour aujourd'hui, la réponse n'est pas partie. Réessayez demain",
  contenu: "Le relais refuse ce message, la réponse n'est pas partie",
  envoi: "Gmail a refusé l'envoi, la réponse n'est pas partie. Réessayez dans quelques minutes",
};

/** Rend un message d'erreur, ou `null` si Google confirme l'envoi. */
async function parRelais(url: string, cle: string, a: string, sujet: string, texte: string): Promise<string | null> {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return "MAIL_RELAIS doit être l'adresse du déploiement Google, qui finit par /exec";
  try {
    const r = await fetch(url, { method: "POST", body: JSON.stringify({ cle, a, sujet, texte }), signal: AbortSignal.timeout(30000) });
    const x = await r.json();
    if (x.ok === true) return null;
    if (ERREURS_RELAIS[x.erreur]) return ERREURS_RELAIS[x.erreur];
  } catch (e) {
    console.error((e as Error).message);
  }
  // Ni accord ni refus : le message est peut-être parti, ne pas inviter à le renvoyer à l'aveugle.
  return "Google n'a pas confirmé l'envoi. Regardez les messages envoyés de Gmail avant de réessayer, et vérifiez que le déploiement est ouvert à « Tout le monde »";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    // Le client agit avec les droits de l'appelant : les règles SQL s'appliquent, aucune clé secrète n'est utilisée.
    const c = createClient(Deno.env.get("SUPABASE_URL")!, req.headers.get("apikey") ?? Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } }, auth: { persistSession: false },
    });
    const { data: admin } = await c.rpc("est_admin");
    if (admin !== true) return rendre(403, { erreur: "Compte administrateur requis" });

    const { id, reponse } = await req.json();
    const texte = String(reponse ?? "").trim();
    if (!Number.isInteger(id) || texte.length < 2 || texte.length > 5000) return rendre(400, { erreur: "Réponse vide ou trop longue" });

    // Le destinataire vient de la base, jamais de la requête : la fonction ne peut pas servir à écrire à n'importe qui.
    const { data: m } = await c.from("messages").select("email,message,created_at").eq("id", id).maybeSingle();
    if (!m) return rendre(404, { erreur: "Message introuvable, il a peut-être été effacé" });

    const date = new Date(m.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" }), sujet = "Réponse à votre message à NAT-INF";
    const corps = `${texte}\n\n---\nVotre message du ${date} :\n${m.message.split("\n").map((l: string) => `> ${l}`).join("\n")}`;
    const relais = Deno.env.get("MAIL_RELAIS")?.trim(), cle = Deno.env.get("MAIL_CLE")?.trim();
    if (relais && cle) {
      const erreur = await parRelais(relais, cle, m.email, sujet, corps);
      if (erreur) return rendre(502, { erreur });
    } else {
      const user = Deno.env.get("MAIL_ADRESSE"), pass = Deno.env.get("MAIL_MOT_DE_PASSE")?.replace(/\s/g, "");
      if (!user || !pass) return rendre(500, { erreur: "Secrets MAIL_RELAIS et MAIL_CLE à créer dans Supabase" });
      const poste = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 });
      try {
        await poste.sendMail({
          from: { name: "NAT-INF", address: user }, to: { name: "", address: m.email }, subject: sujet, text: corps,
        });
      } catch (e) {
        console.error((e as Error).message);
        return rendre(502, { erreur: (e as { code?: string }).code === "EAUTH" ? "Gmail refuse la connexion : vérifiez MAIL_ADRESSE et le mot de passe d'application" : "Gmail ne répond pas, la réponse n'est pas partie. Réessayez dans quelques minutes" });
      }
    }
    const { error } = await c.from("messages").update({ reponse: texte, repondu_le: new Date().toISOString() }).eq("id", id);
    if (error) return rendre(500, { erreur: "Réponse envoyée, mais non enregistrée. Ne la renvoyez pas ; relancez contact.sql dans Supabase" });
    return rendre(200, { ok: true });
  } catch (e) {
    console.error((e as Error).message);
    return rendre(500, { erreur: "Erreur inattendue, la réponse n'est pas partie" });
  }
});
