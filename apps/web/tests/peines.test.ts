import assert from "node:assert/strict";
import { test } from "node:test";
import { peineRelevee } from "../src/lib/peines.ts";

const delit = { nature: "delit" as const, qualification: "VOL" };
const vol = { key: "C.PENAL:311-3", texte: "Le vol est puni de trois ans d'emprisonnement et de 45 000 euros d'amende." };

test("relève une peine unique, avec la phrase exacte", () => {
  const p = peineRelevee(delit, [vol, { key: "C.PENAL:131-30", texte: "Étranger coupable d'un délit puni d'une peine d'emprisonnement de trois ans." }]);
  assert.deepEqual([p?.duree, p?.amende?.replace(/\s/g, ""), p?.phrase], ["3 ans", "45000€", vol.texte]);
  assert.equal(peineRelevee(delit, [{ key: "a", texte: "Est puni d'un emprisonnement de deux ans et d'une amende de 300 000 euros le fait de tromper." }])?.duree, "2 ans");
});

test("ignore l'amende forfaitaire", () => {
  const texte = `${vol.texte} L'action publique peut être éteinte par le versement d'une amende forfaitaire d'un montant de 300 euros.`;
  assert.equal(peineRelevee(delit, [{ key: "a", texte }])?.duree, "3 ans");
});

test("ne dit rien au moindre doute", () => {
  const rien = (texte: string, q = "VOL", nature: "delit" | "crime" = "delit") => assert.equal(peineRelevee({ nature, qualification: q }, [{ key: "a", texte }]), undefined);
  rien(`${vol.texte} Les peines sont portées à cinq ans d'emprisonnement et 75 000 euros d'amende en réunion.`);
  rien(vol.texte, "VOL EN RECIDIVE");
  rien(vol.texte, "VOL PAR PERSONNE MORALE");
  rien(vol.texte, "VOL", "crime");
  rien("Le fait est puni de deux ans d'emprisonnement et d'une amende égale au double du profit.");
  rien("Le fait est puni de l'emprisonnement prévu à l'article 441-1.");
  assert.equal(peineRelevee(delit, [vol, { key: "b", texte: "Est puni de cinq ans d'emprisonnement et de 75 000 euros d'amende le recel." }]), undefined);
});
