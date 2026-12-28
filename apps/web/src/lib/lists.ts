import { get, set } from "idb-keyval";
import { modifie } from "./modifs";
import { LISTES_DEFAUT } from "@/data/contenus";

export interface CustomList { id: string; name: string; description?: string; natinfs: number[] }
const KEY = "natinf-listes";

export async function getUserLists(): Promise<CustomList[]> {
  return (await get<CustomList[]>(KEY)) ?? structuredClone(LISTES_DEFAUT);
}
const garder = async (l: CustomList[]) => { await set(KEY, l); modifie(); };
export async function createList(name: string, natinfs: number[] = []): Promise<CustomList> {
  const l = { id: `l${Date.now()}`, name: name.trim(), natinfs };
  await garder([...(await getUserLists()), l]);
  return l;
}
export const deleteList = async (id: string) => garder((await getUserLists()).filter((l) => l.id !== id));
export async function toggleInList(id: string, n: number) {
  await garder((await getUserLists()).map((l) => l.id !== id ? l : { ...l, natinfs: l.natinfs.includes(n) ? l.natinfs.filter((x) => x !== n) : [...l.natinfs, n] }));
}
export async function importLists(text: string) {
  const data: unknown = JSON.parse(text);
  const ok = Array.isArray(data) && data.every((l) => typeof l?.id === "string" && typeof l?.name === "string" && Array.isArray(l?.natinfs) && l.natinfs.every(Number.isInteger));
  if (!ok) throw new Error("Ce fichier n'est pas un export de listes NAT-INF");
  const cur = await getUserLists(), ids = new Set((data as CustomList[]).map((l) => l.id));
  // Une liste présente des deux côtés garde ses codes et reçoit ceux du fichier
  const avant = new Map(cur.map((l) => [l.id, l.natinfs]));
  await garder([...cur.filter((l) => !ids.has(l.id)), ...(data as CustomList[]).map((l) => ({ ...l, natinfs: [...new Set([...(avant.get(l.id) ?? []), ...l.natinfs])] }))]);
}
