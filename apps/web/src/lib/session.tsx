import { createContext, useContext, type ReactNode } from "react";
import { messagesATraiter, session } from "./compte";
import { useAsync } from "./hooks";

const lire = async () => {
  const s = await session();
  return s && { ...s, aTraiter: s.admin ? await messagesATraiter() : 0 };
};
type Etat = ReturnType<typeof useAsync<Awaited<ReturnType<typeof lire>>>>;

const Contexte = createContext<Etat | null>(null);
/** Une seule lecture de la session pour l'en-tête et les pages. */
export const SessionProvider = ({ children }: { children: ReactNode }) => <Contexte.Provider value={useAsync(lire, [])}>{children}</Contexte.Provider>;
export const useSession = () => useContext(Contexte)!;
