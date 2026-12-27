/**
 * Prévient le propriétaire du dépôt d'un nouveau message de contact : un ticket lui est attribué, GitHub lui envoie l'e-mail.
 * Le dépôt est public : le ticket ne contient jamais l'adresse ni le texte du visiteur.
 */
const { SUPABASE_URL, SUPABASE_ANON_KEY, GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_API_URL = "https://api.github.com" } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) { console.log("Comptes non activés : rien à vérifier"); process.exit(0); }

const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/etat_contact`, { method: "POST", headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" }, body: "{}" });
if (res.status === 404) { console.log("contact.sql pas encore lancé dans Supabase"); process.exit(0); }
if (!res.ok) throw new Error(`Supabase : HTTP ${res.status}`);
const { dernier, total } = await res.json();

const [owner, repo] = GITHUB_REPOSITORY.split("/");
const gh = async (method, path, body) => {
  const r = await fetch(`${GITHUB_API_URL}/repos/${GITHUB_REPOSITORY}/issues${path}`, {
    method, headers: { Authorization: `Bearer ${GITHUB_TOKEN}`, Accept: "application/vnd.github+json" }, body: body && JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`GitHub ${method} ${path} : HTTP ${r.status}`);
  return r.json();
};

const TITRE = "Nouveau message de contact";
const BOT = "github-actions[bot]";
const tickets = (await gh("GET", `?state=all&per_page=50&creator=${encodeURIComponent(BOT)}`)).filter((t) => t.title === TITRE && t.user.login === BOT);
const signale = Math.max(0, ...tickets.map((t) => Number(/dernier:(\d+)/.exec(t.body ?? "")?.[1] ?? 0)));
const ouvert = tickets.find((t) => t.state === "open");
const page = `https://${owner.toLowerCase()}.github.io/${repo}/#/admin`;
const body = `Un message attend une réponse. À lire dans l'app : ${page}\n\nCe ticket se ferme tout seul quand tous les messages ont une réponse ou sont effacés.\n\n<!-- dernier:${dernier} -->`;

if (dernier > signale) {
  if (ouvert) {
    await gh("POST", `/${ouvert.number}/comments`, { body: `@${owner} un autre message est arrivé : ${page}` });
    await gh("PATCH", `/${ouvert.number}`, { body });
  } else await gh("POST", "", { title: TITRE, body, assignees: [owner] });
  console.log("Nouveau message signalé");
} else if (!total && ouvert) {
  await gh("PATCH", `/${ouvert.number}`, { state: "closed" });
  console.log("Plus aucun message en attente : ticket fermé");
} else console.log("Rien de nouveau");
