/**
 * Faits courants et code de référence. Le modèle classe mal les libellés très courts (« VOL ») et ne lit pas les nombres :
 * ces repères les placent en tête. Une phrase peut en déclencher plusieurs.
 */
const nombre = (s: string) => Number(s.replace(",", "."));
const a = (re: RegExp, ...codes: number[]) => (p: string) => (re.test(p) ? codes : []);

const CONJOINT = /\b(conjointe?|concubine?|compagn(e|on)|[ée]pou(x|se)|mari|sa femme|ex[- ](mari|femme|compagn\w+|conjointe?))\b/i;
const AGENT = /\b(polici|gendarme|agent|asvp|douanier|fonctionnaire)/i;
const COUPS = /\b(gifl|frapp[ée]|cogn[ée]|tabass|coups? de (poing|pied|t[êe]te)|port[ée] des coups|donn[ée] un coup|violences?\b)/i;

function alcool(p: string): number[] {
  if (/refus\w* .{0,40}(souffler|[ée]thylo|d[ée]pistage|v[ée]rification)/i.test(p)) return [51];
  const m = /(\d[.,]\d+)\s*(mg|milligrammes?|g\b|grammes?)/i.exec(p);
  if (!m || !/alcool|[ée]thyl|air expir|sang|taux|mg\s*\/\s*l/i.test(p)) return [];
  const v = nombre(m[1]), air = /^m/i.test(m[2]);
  return v >= (air ? 0.4 : 0.8) ? [1247] : v >= (air ? 0.25 : 0.5) ? [13322] : [];
}
function violences(p: string): number[] {
  if (!COUPS.test(p)) return [];
  const j = /(\d+)\s*jours?\s*(d['’ ]?\s*)?(itt|incapacit)|(?:itt|incapacit[ée])\D{0,25}(\d+)\s*jours?/i.exec(p);
  const t = j ? (Number(j[1] ?? j[4]) > 8 ? 2 : 1) : 0;
  const choix = (sans: number, court: number, long: number) => [sans, court, long][t];
  if (AGENT.test(p)) return [choix(20727, 9846, 9845)];
  if (/\b(deux|trois|quatre|plusieurs|groupe|[2-9]) (individus|hommes|personnes|jeunes|auteurs)|en r[ée]union/i.test(p)) return [choix(20731, 10873, 10864)];
  if (CONJOINT.test(p) && !t) return [20730];
  return [choix(227, 23, 7183)];
}
function vitesse(p: string): number[] {
  const m = /(\d{2,3})\s*(?:km\/?h)?\s*(?:au lieu de|pour|limit[ée]e? [àa])\s*(\d{2,3})/i.exec(p);
  if (!m || !/vitesse|km|roul|circul|flash|radar/i.test(p)) return [];
  const e = Number(m[1]) - Number(m[2]);
  return e >= 50 ? [21526] : e >= 40 ? [21527] : e >= 30 ? [11301] : e >= 20 ? [11302] : [];
}

const REGLES: ((p: string) => number[])[] = [
  alcool, violences, vitesse,
  a(/\b(vol[ée]e?s?|d[ée]rob[ée]e?s?|vol [àa] l['’][ée]talage)\b(?!.{0,12}(plan[ée]|arriv))/i, 7151),
  a(/cambriol|effraction.{0,60}(maison|appartement|domicile|pavillon|logement)|(maison|appartement|domicile|pavillon|logement).{0,60}effraction/i, 7154),
  a(/feu( tricolore)? (au )?rouge|gril\w+ (le|un) feu/i, 210), a(/(panneau|marqu\w+|arr[êe]t\w* au|grill\w+ (le|un)|respect\w* (le|un)) .{0,12}stop\b/i, 203),
  a(/(t[ée]l[ée]phon\w*|smartphone|portable).{0,60}(condui|volant|roul|main|circul)|(condui|volant|roul).{0,60}(t[ée]l[ée]phon|smartphone|portable)/i, 23800),
  a(/([ée]couteurs?|oreillettes?|casque audio)/i, 31063), a(/sans (sa |la )?ceinture|ceinture.{0,20}(pas|non)|(pas|non).{0,20}ceinture/i, 12929),
  a(/refus\w* (de s['’ ]arr[êe]ter|d['’ ]obtemp[ée]rer)|refus d['’ ]obtemp|ne s['’ ]est pas arr[êe]t[ée]/i, 50),
  a(/(pris|prend|prenait) la fuite.{0,80}(bless|victime|accident)|(accident|percut|renvers|accroch|collision|heurt).{0,120}(fuite|enfui|sans s['’ ]arr[êe]ter|quitt\w* les lieux|(parti|reparti|sans laisser).{0,40}(coordonn|identit|adresse|s['’ ]arr[êe]ter))|d[ée]lit de fuite/i, 42),
  a(/sans (avoir (le |son )?)?permis|n['’ ](a|avait|est|[ée]tait) (pas|jamais).{0,25}permis|jamais (eu|pass[ée]).{0,15}permis/i, 7536),
  a(/permis.{0,25}suspen|suspension.{0,20}permis/i, 5707), a(/permis.{0,25}annul|annulation.{0,20}permis/i, 5708),
  a(/(pas|non|sans|plus|d[ée]faut).{0,20}(assur[ée]e?\b|assurance)/i, 6163), a(/sens interdit|contresens/i, 256), a(/franchi\w*.{0,20}ligne continue/i, 11325),
  a(/(ivre|ivresse|titub).{0,60}(rue|voie publique|trottoir|bar)|(rue|voie publique|trottoir).{0,60}(ivre|ivresse|titub)/i, 6252),
  (p) => (/\b(insult|outrag|trait[ée]\w* (de|le|la|les|l['’])|injuri)/i.test(p) ? [AGENT.test(p) ? 7886 : 6034] : []),
  (p) => (/(menac\w+.{0,30}(mort|tuer)|menaces? de mort|je vais te tuer)/i.test(p) ? (CONJOINT.test(p) ? [27754, 7173] : [7900, 7173]) : []),
  (p) => (/\b(cannabis|r[ée]sine|coca[ïi]ne|h[ée]ro[ïi]ne|drogue|shit|joint|stup[ée]fiants?|ecstasy|mdma)\b/i.test(p)
    ? (/condui|volant|roul(ait|er)|circul/i.test(p) ? [23761] : [...(/consomm|fum|usage/i.test(p) ? [180] : []), ...(/d[ée]ten|poss[ée]d|trouv|grammes?|sachet/i.test(p) ? [7991] : []), ...(/vend|vent|c[ée]d[ée]|deal/i.test(p) ? [7992] : [])]) : []),
  a(/\b(couteau|matraque|poing am[ée]ricain|bombe lacrymog[èe]ne)\b.{0,60}(poche|sac|port|ceinture|sur lui|voiture)|(port|poche|sac|trouv).{0,60}\b(couteau|matraque|poing am[ée]ricain|bombe lacrymog[èe]ne)\b/i, 90),
  a(/(musique|bruit|f[êe]te|tapage|cri).{0,60}(nuit|nocturne|\b(22|23|0|1|2|3|4) ?h)|(nuit|nocturne).{0,60}(musique|bruit|tapage|cri)/i, 6068),
  a(/\b(tags?|tagu[ée]|graffitis?)\b/i, 10000), a(/(cass[ée]|bris[ée]|d[ée]truit|incendi[ée]).{0,40}(vitr|voiture|porte|v[ée]hicule|bien|mobilier|r[ée]troviseur)/i, 9492),
  a(/(poubelle|gravats|ordures|d[ée]chets|encombrants).{0,60}(for[êe]t|bois)\b|(for[êe]t|bois)\b.{0,60}(poubelle|gravats|ordures|d[ée]chets|encombrants)/i, 7916),
  a(/(jet|abandon|d[ée]pos|d[ée]charg)\w*.{0,40}(poubelle|gravats|ordures|d[ée]chets|encombrants)/i, 22661, 98),
  (p) => (/chien/i.test(p) ? [...(/musel/i.test(p) ? [22160] : []), ...(/laisse\b/i.test(p) && /cat[ée]gorie/i.test(p) ? [22161] : [])] : []),
  a(/r[ée]bell|d[ée]battu.{0,40}(interpell|menott|polici|gendarme)|(interpell|menott).{0,40}d[ée]battu/i, 7887),
  a(/escroqu/i, 7875), a(/abus de confiance/i, 58), a(/exhib|montr[ée] (son|ses) (sexe|parties)/i, 61),
];

/** Sans accents ni apostrophes courbes : « \\b » de JavaScript ne reconnaît pas la fin d'un mot après « é ». */
export const plat = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/’/g, "'");
export const reperes = (phrase: string): number[] => { const p = plat(phrase); return [...new Set(REGLES.flatMap((r) => r(p)))]; };
