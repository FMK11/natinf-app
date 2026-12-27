import { get, set } from "idb-keyval";
import { LISTES_DEFAUT } from "@/data/contenus";

export interface CustomList { id: string; name: string; description?: string; natinfs: number[] }
const KEY = "natinf-listes";

export async function getUserLists(): Promise<CustomList[]> {
  return (await get<CustomList[]>(KEY)) ?? structuredClone(LISTES_DEFAUT);
}
export async function createList(name: string): Promise<CustomList> {
  const l = { id: `l${Date.now()}`, name: name.trim(), natinfs: [] };
  await set(KEY, [...(await getUserLists()), l]);
  return l;
}
export const deleteList = async (id: string) => set(KEY, (await getUserLists()).filter((l) => l.id !== id));
export async function toggleInList(id: string, n: number) {
  await set(KEY, (await getUserLists()).map((l) => l.id !== id ? l : { ...l, natinfs: l.natinfs.includes(n) ? l.natinfs.filter((x) => x !== n) : [...l.natinfs, n] }));
}
export async function importLists(text: string) {
  const data: unknown = JSON.parse(text);
  const ok = Array.isArray(data) && data.every((l) => typeof l?.id === "string" && typeof l?.name === "string" && Array.isArray(l?.natinfs) && l.natinfs.every(Number.isInteger));
  if (!ok) throw new Error("Ce fichier n'est pas un export de listes NAT-INF");
  const cur = await getUserLists(), ids = new Set((data as CustomList[]).map((l) => l.id));
  await set(KEY, [...cur.filter((l) => !ids.has(l.id)), ...(data as CustomList[])]);
}
