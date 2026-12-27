import { useSyncExternalStore } from "react";

interface PromptEvent extends Event { prompt(): Promise<void> }
let invite: PromptEvent | null = null;
const subs = new Set<() => void>();
const notify = () => subs.forEach((f) => f());
// L'événement arrive avant le premier rendu : il est retenu ici.
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); invite = e as PromptEvent; notify(); });
addEventListener("appinstalled", () => { invite = null; notify(); });

export const estInstallee = () => matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
export const estIos = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export function useInvite() {
  const e = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => invite);
  return e && (async () => { await e.prompt(); invite = null; notify(); });
}
