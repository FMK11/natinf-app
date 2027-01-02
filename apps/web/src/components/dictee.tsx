import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Mic, Square } from "lucide-react";
import { demander } from "@/components/dialogue";
import { Champ, Reste } from "@/components/formulaire";
import { Button } from "@/components/ui/button";
import type { ReponseDictee } from "@/ia/dictee.worker";

const DEJA = "natinf-dictee", MAX_S = 180;
/** Un seul travailleur pour toute l'app, arrêté après une minute sans dictée pour rendre la mémoire. */
let agent: Worker | null = null, repos = 0;
const POSSIBLE = typeof navigator !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia) && "MediaRecorder" in window;

function transcrire(son: Float32Array | null, avance: (pct: number) => void): Promise<string> {
  clearTimeout(repos);
  agent ??= new Worker(new URL("../ia/dictee.worker.ts", import.meta.url), { type: "module" });
  return new Promise<string>((ok, ko) => {
    agent!.onmessage = ({ data }: MessageEvent<ReponseDictee>) => {
      if (data.type === "avance") avance(data.pct);
      else if (data.type === "pret") { localStorage.setItem(DEJA, "1"); if (!son) ok(""); }
      else if (data.type === "texte") ok(data.texte);
      else ko(new Error(data.message));
    };
    agent!.onerror = () => { agent = null; ko(new Error("La dictée n'a pas pu démarrer sur cet appareil. Vous pouvez taper le texte.")); };
    if (son) agent!.postMessage(son, [son.buffer]); else agent!.postMessage(null);
  }).finally(() => { repos = window.setTimeout(() => { agent?.terminate(); agent = null; }, 60_000); });
}

async function enSon(morceaux: Blob[]) {
  const ctx = new AudioContext({ sampleRate: 16_000 });
  try { return new Float32Array((await ctx.decodeAudioData(await new Blob(morceaux, { type: morceaux[0].type }).arrayBuffer())).getChannelData(0)); }
  finally { void ctx.close(); }
}

export function Dictee({ onTexte }: { onTexte: (t: string) => void }) {
  const [etat, setEtat] = useState<"" | "ecoute" | "charge" | "ecrit">(""), [pct, setPct] = useState(0), [s, setS] = useState(0), [message, setMessage] = useState("");
  const enregistreur = useRef<MediaRecorder | null>(null), jeter = useRef(false), dire = useRef(onTexte);
  dire.current = onTexte;
  useEffect(() => {
    if (etat !== "ecoute") return;
    const t0 = Date.now(), t = setInterval(() => { const x = Math.floor((Date.now() - t0) / 1000); setS(x); if (x >= MAX_S) enregistreur.current?.stop(); }, 250);
    return () => clearInterval(t);
  }, [etat]);
  useEffect(() => { jeter.current = false; return () => { jeter.current = true; if (enregistreur.current?.state === "recording") enregistreur.current.stop(); }; }, []);
  if (!POSSIBLE) return null;

  const commencer = async () => {
    setMessage("");
    try {
      if (!localStorage.getItem(DEJA)) {
        if (!(await demander({ titre: "Dictée sur l'appareil", texte: "Un téléchargement unique de 80 Mo, de préférence en Wi-Fi.\n\nVotre voix est transcrite par l'appareil, sans envoi ni enregistrement. Vous pourrez supprimer ce modèle dans Espace de stockage.", action: "Télécharger" }))) return;
        setPct(0); setEtat("charge"); await transcrire(null, setPct); setEtat("");
        setMessage("Dictée prête, touchez Dicter pour parler"); return;
      }
      const flux = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true } });
      const r = new MediaRecorder(flux), morceaux: Blob[] = [];
      enregistreur.current = r;
      r.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
      r.onstop = async () => {
        flux.getTracks().forEach((t) => t.stop());
        if (jeter.current || !morceaux.length) return;
        setPct(0); setEtat("ecrit");
        try {
          const son = await enSon(morceaux);
          let max = 0; for (const x of son) max = Math.max(max, Math.abs(x));
          // Sur un silence, Whisper invente des phrases : rien n'est transcrit.
          const texte = max < 0.01 ? "" : await transcrire(son, setPct);
          if (jeter.current) return;
          if (texte) dire.current(texte);
          setMessage(texte ? "Relisez, surtout les chiffres et les noms" : "Aucune parole entendue");
        } catch (e) { if (!jeter.current) setMessage((e as Error).message); }
        finally { if (!jeter.current) setEtat(""); }
      };
      r.start(); setS(0); setEtat("ecoute");
    } catch (e) {
      setEtat("");
      const n = (e as DOMException).name;
      setMessage(n === "NotAllowedError" ? "Micro refusé. Autorisez-le dans les réglages du navigateur." : n === "NotFoundError" ? "Aucun micro trouvé" : (e as Error).message);
    }
  };
  const occupe = etat === "charge" || etat === "ecrit";
  return (
    <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <Button type="button" size="sm" variant={etat === "ecoute" ? "destructif" : "outline"} disabled={occupe} onClick={() => (etat === "ecoute" ? enregistreur.current?.stop() : void commencer())}>
        {occupe ? <LoaderCircle className="size-4 motion-safe:animate-spin" /> : etat === "ecoute" ? <Square className="size-4 fill-current" /> : <Mic className="size-4" />}
        {etat === "ecoute" ? <span className="tabular-nums">Arrêter {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</span> : occupe ? (pct ? `Chargement ${pct} %` : etat === "ecrit" ? "Transcription" : "Chargement") : "Dicter"}
      </Button>
      <span role="status" className="text-sm font-normal text-muted-foreground">{message}</span>
    </span>
  );
}

export const ajouterTexte = (avant: string, t: string) => (avant.trim() ? `${avant.trimEnd()}${/[.!?]$/.test(avant.trimEnd()) ? " " : ". "}${t}` : t);

/** Zone de texte avec dictée. Le bouton est hors du label, sinon toucher le libellé lancerait le micro. */
export function ZoneTexte({ label, value, onChange, rows = 5, max = 8000, aide }: { label: string; value: string; onChange: (v: string) => void; rows?: number; max?: number; aide?: string }) {
  const texte = useRef(value); texte.current = value;
  return (
    <div className="space-y-2">
      <Champ label={label} aide={aide}><textarea className="champ h-auto py-3 leading-relaxed" rows={rows} maxLength={max} value={value} onChange={(e) => onChange(e.target.value)} /></Champ>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2"><Dictee onTexte={(t) => onChange(ajouterTexte(texte.current, t).slice(0, max))} />{value.length > max * 0.8 && <Reste n={value.length} max={max} />}</div>
    </div>
  );
}
