import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { X } from "lucide-react";
import { TexteArticle } from "@/components/commun";
import { Button } from "@/components/ui/button";
import { getTextes, getTextesAu, type ArticleTexte } from "@/lib/data";
import { useAsync } from "@/lib/hooks";
import { usePresence, useTirer } from "@/lib/mouvement";

interface Props { brut: string; jour: string; cle: string; fermer: () => void }

function Panneau({ brut, jour, cle, fermer, boite }: Props & { boite: RefObject<HTMLDialogElement> }) {
  const { data, error, reload } = useAsync(() => (jour ? getTextesAu(brut, jour) : getTextes(brut)), [brut, jour]);
  const a: (ArticleTexte & { ancien?: boolean }) | undefined = data?.find((x) => x.key === cle), tirer = useTirer(boite, fermer);
  useLayoutEffect(() => {
    const el = boite.current!;
    el.showModal();
    return () => el.close(); // rend le focus au lien qui l'a ouvert
  }, [boite]);
  return (
    <dialog ref={boite} aria-labelledby="panneau-article" onCancel={(e) => { e.preventDefault(); fermer(); }} onClick={(e) => { if (e.target === e.currentTarget) fermer(); }}
      className="no-print fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none flex-col overflow-hidden rounded-t-3xl border-t border-border bg-card p-0 text-foreground backdrop:bg-black/45 open:flex">
      <div {...tirer} className="shrink-0 cursor-grab touch-none select-none border-b border-border pb-2 pl-5 pr-2 pt-2.5 active:cursor-grabbing">
        <span aria-hidden="true" className="mx-auto mb-1 block h-1 w-10 rounded-full bg-(--champ)" />
        <div className="flex items-center justify-between gap-3">
          <h2 id="panneau-article" className="min-w-0 font-sans text-base">{a ? <>Article {a.numero} <span className="font-normal text-muted-foreground">{a.codeName}</span></> : "Article de loi"}</h2>
          <Button variant="ghost" size="icon" onClick={fermer} aria-label="Fermer l'article"><X className="size-5" /></Button>
        </div>
      </div>
      <div className="min-h-40 space-y-3 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 text-sm">
        {a ? <>{a.ancien && a.texte && <p><span className="etiquette" data-teinte="c5">Rédaction d'époque</span></p>}<TexteArticle a={a} /></>
          : error ? <div role="alert" className="space-y-3"><p>{error}</p><Button size="sm" variant="outline" onClick={reload}>Réessayer</Button></div>
          : data ? <p>Cet article n'est pas dans les textes gardés par l'app.</p> : <p role="status" className="text-muted-foreground">Chargement de l'article</p>}
      </div>
    </dialog>
  );
}

/** Téléphone : article de loi par-dessus la fiche, sur fond opaque. Se ferme en glissant l'en-tête vers le bas, avec la croix, Échap ou en touchant la fiche. */
export function PanneauArticle(p: Props) {
  // L'article reste affiché pendant la fermeture
  const [vu, setVu] = useState(p.cle);
  if (p.cle && p.cle !== vu) setVu(p.cle);
  const { ref, monte } = usePresence<HTMLDialogElement>(Boolean(p.cle), { opacity: 1, transform: "translateY(100%)" }, [320, 220]);
  // Téléphone tourné ou fenêtre agrandie : la fiche a la place d'ouvrir l'article elle-même
  useEffect(() => {
    const m = matchMedia("(max-width: 767px)"), f = () => { if (!m.matches) p.fermer(); };
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  });
  return monte ? <Panneau {...p} cle={vu} boite={ref} /> : null;
}
