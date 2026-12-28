import { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

GlobalWorkerOptions.workerSrc = worker;

/** Lecteur de PDF de l'app : le même sur ordinateur, Android et iPhone, y compris sans réseau. */
export default function PdfLecteur({ url, titre, langue }: { url: string; titre: string; langue?: string }) {
  const boite = useRef<HTMLDivElement>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy>(), [erreur, setErreur] = useState(false), [zoom, setZoom] = useState(1), [largeur, setLargeur] = useState(0);
  useEffect(() => {
    setErreur(false); setDoc(undefined);
    const t = getDocument({ url, useSystemFonts: true });
    let on = true;
    t.promise.then((d) => on && setDoc(d), () => on && setErreur(true));
    return () => { on = false; void t.destroy(); };
  }, [url]);
  useEffect(() => { const o = new ResizeObserver(([e]) => setLargeur(Math.round(e.contentRect.width))); o.observe(boite.current!); return () => o.disconnect(); }, []);
  return (
    <div className="panneau overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
        <span className="px-2 text-sm text-muted-foreground">{doc ? `${doc.numPages} page${doc.numPages > 1 ? "s" : ""}` : erreur ? "" : "Ouverture"}</span>
        <span className="flex items-center gap-1">
          <Button size="icon" variant="ghost" className="size-10" aria-label="Réduire" disabled={zoom <= 1} onClick={() => setZoom(Math.max(1, zoom - 0.25))}><Minus className="size-4" /></Button>
          <span className="w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)} %</span>
          <Button size="icon" variant="ghost" className="size-10" aria-label="Agrandir" disabled={zoom >= 3} onClick={() => setZoom(Math.min(3, zoom + 0.25))}><Plus className="size-4" /></Button>
        </span>
      </div>
      <div ref={boite} tabIndex={0} role="region" aria-label={titre} lang={langue} className="h-[70dvh] min-h-80 space-y-2 overflow-auto bg-muted focus-visible:-outline-offset-2">
        {erreur ? <p className="p-6" lang="fr">Ce document n'est pas encore sur l'appareil. Reconnectez-vous, puis ouvrez-le de nouveau.</p>
          : doc && largeur > 0 && Array.from({ length: doc.numPages }, (_, k) => <Page key={`${url}-${k}`} doc={doc} n={k + 1} largeur={largeur * zoom} />)}
      </div>
    </div>
  );
}

function Page({ doc, n, largeur }: { doc: PDFDocumentProxy; n: number; largeur: number }) {
  const toile = useRef<HTMLCanvasElement>(null), [texte, setTexte] = useState("");
  useEffect(() => {
    let on = true, tache: { cancel: () => void } | undefined;
    void (async () => {
      const p = await doc.getPage(n), v1 = p.getViewport({ scale: 1 }), c = toile.current;
      if (!on || !c) return;
      const v = p.getViewport({ scale: (largeur / v1.width) * Math.min(devicePixelRatio || 1, 2) });
      c.width = v.width; c.height = v.height;
      const t = p.render({ canvas: c, viewport: v }); tache = t;
      await t.promise;
      const contenu = await p.getTextContent();
      if (on) setTexte(contenu.items.map((i) => ("str" in i ? i.str : "")).join(" "));
    })().catch(() => undefined); // rendu annulé par un changement de taille
    return () => { on = false; tache?.cancel(); };
  }, [doc, n, largeur]);
  // Le texte du PDF sert d'équivalent pour les lecteurs d'écran
  return <canvas ref={toile} role="img" aria-label={texte || `Page ${n}`} style={{ width: largeur }} className="block bg-white" />;
}
