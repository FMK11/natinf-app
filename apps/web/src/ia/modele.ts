/** Modèle de sens multilingue (licence MIT), exécuté sur l'appareil. Révision figée : les vecteurs publiés en dépendent. */
export const MODELE = "Xenova/multilingual-e5-small";
export const REVISION = "761b726dd34fb83930e26aab4e9ac3899aa1fa78";
export const DIM = 384;
export const TAILLE_MO = 135;

/** Le modèle attend ces préfixes. Libellés en minuscules : il lit mal les textes tout en capitales. */
export const passage = (qualification: string) => `passage: ${qualification.toLowerCase()}`;
export const question = (faits: string) => `query: ${faits.toLowerCase()}`;

/** Un récit mêle plusieurs faits : chaque phrase est cherchée seule, en plus du texte entier. */
export function decouper(faits: string): string[] {
  const t = faits.replace(/\s+/g, " ").trim();
  const phrases = t.split(/(?<=[.;!?])\s+|\s*(?:, puis|, ensuite|, avant de)\s+/i).map((p) => p.trim()).filter((p) => p.length > 12);
  return phrases.length > 1 ? [t, ...phrases.slice(0, 11)] : [t];
}
