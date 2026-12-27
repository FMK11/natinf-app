// Fonction Supabase « repondre » : envoie par Gmail la réponse d'un administrateur à un message de contact.
// Secrets à créer : MAIL_ADRESSE (adresse Gmail) et MAIL_MOT_DE_PASSE (mot de passe d'application Google).
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const rendre = (status: number, corps: unknown) => new Response(JSON.stringify(corps), { status, headers: { ...CORS, "Content-Type": "application/json" } });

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

    const user = Deno.env.get("MAIL_ADRESSE"), pass = Deno.env.get("MAIL_MOT_DE_PASSE")?.replace(/\s/g, "");
    if (!user || !pass) return rendre(500, { erreur: "Secrets MAIL_ADRESSE et MAIL_MOT_DE_PASSE à créer dans Supabase" });
    const poste = nodemailer.createTransport({ host: "smtp.gmail.com", port: 465, secure: true, auth: { user, pass }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000 });
    const date = new Date(m.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
    try {
      await poste.sendMail({
        from: { name: "NAT-INF", address: user }, to: { name: "", address: m.email }, subject: "Réponse à votre message à NAT-INF",
        text: `${texte}\n\n---\nVotre message du ${date} :\n${m.message.split("\n").map((l: string) => `> ${l}`).join("\n")}`,
      });
    } catch (e) {
      console.error((e as Error).message);
      return rendre(502, { erreur: (e as { code?: string }).code === "EAUTH" ? "Gmail refuse la connexion : vérifiez MAIL_ADRESSE et le mot de passe d'application" : "Gmail ne répond pas, la réponse n'est pas partie. Réessayez dans quelques minutes" });
    }
    const { error } = await c.from("messages").update({ reponse: texte, repondu_le: new Date().toISOString() }).eq("id", id);
    if (error) return rendre(500, { erreur: "Réponse envoyée, mais non enregistrée. Ne la renvoyez pas ; relancez contact.sql dans Supabase" });
    return rendre(200, { ok: true });
  } catch (e) {
    console.error((e as Error).message);
    return rendre(500, { erreur: "Erreur inattendue, la réponse n'est pas partie" });
  }
});
