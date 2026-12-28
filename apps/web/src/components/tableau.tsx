import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Vue { id: string; label: string; icon: LucideIcon; nombre?: number }

/** Espace à rubriques : menu latéral sur ordinateur, barre défilante sur téléphone. La rubrique est dans l'adresse (?vue=). */
export function Espace({ titre, detail, actions, vues, children }: { titre: string; detail?: ReactNode; actions?: ReactNode; vues: Vue[]; children: (vue: string) => ReactNode }) {
  const [params] = useSearchParams();
  const vue = vues.find((v) => v.id === params.get("vue"))?.id ?? vues[0].id;
  return (
    <div className="space-y-6 lg:space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 space-y-1"><h1 className="truncate pb-1">{titre}</h1>{detail}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-6">
        <nav aria-label={titre} className="-mx-4 overflow-x-auto [scrollbar-width:none] border-b border-border px-4 sm:mx-0 sm:px-0 lg:sticky lg:top-28 lg:min-h-[26rem] lg:self-start lg:rounded-3xl lg:border-0 lg:bg-panneau lg:p-3 dark:lg:ring-1 dark:lg:ring-border">
          <ul className="flex gap-1 lg:flex-col">
            {vues.map(({ id, label, icon: Icon, nombre }) => (
              <li key={id}><Link to={`?vue=${id}`} replace aria-current={vue === id ? "page" : undefined}
                className="flex h-12 items-center gap-2.5 whitespace-nowrap border-b-2 border-transparent px-3 text-[0.9375rem] font-medium text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 aria-[current=page]:border-or aria-[current=page]:text-foreground lg:h-12 lg:rounded-full lg:px-4 lg:border-0 lg:text-white/75 lg:hover:bg-white/8 lg:hover:text-white lg:aria-[current=page]:bg-or lg:aria-[current=page]:text-or-texte">
                <Icon className="size-5 max-sm:hidden" strokeWidth={1.75} />{label}
                {nombre ? <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-(--crime) px-1.5 text-xs font-semibold tabular-nums text-(--crime-texte)">{nombre}</span> : null}
              </Link></li>
            ))}
          </ul>
        </nav>
        <div key={vue} className="min-w-0 motion-safe:animate-entree">{children(vue)}</div>
      </div>
    </div>
  );
}

export function Indicateur({ titre, valeur, note, to }: { titre: string; valeur: number; note?: string; to?: string }) {
  const corps = <><span className="block text-sm text-muted-foreground">{titre}</span><span className="mt-2 block text-4xl font-semibold leading-none tracking-tight tabular-nums sm:text-5xl">{valeur.toLocaleString("fr-FR")}</span>{note && <span className="mt-2.5 block text-sm text-muted-foreground">{note}</span>}</>;
  const cls = "panneau block h-full p-4 sm:p-5";
  return <li>{to ? <Link to={to} className={cn(cls, "hover:border-primary/60")}>{corps}</Link> : <div className={cls}>{corps}</div>}</li>;
}
export const Indicateurs = ({ children }: { children: ReactNode }) => <ul className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{children}</ul>;

export function Carte({ titre, lien, className, children }: { titre: string; lien?: ReactNode; className?: string; children: ReactNode }) {
  return <section className={cn("panneau flex min-w-0 flex-col p-5 sm:p-6", className)}><div className="mb-4 flex items-baseline justify-between gap-4"><h2>{titre}</h2>{lien}</div>{children}</section>;
}
export const Vide = ({ children }: { children: ReactNode }) => <p className="grid flex-1 place-items-center py-8 text-center text-sm text-muted-foreground">{children}</p>;

export interface Point { jour: string; total: number }
const jourFr = (j: string, long?: boolean) => new Date(`${j}T12:00:00`).toLocaleDateString("fr-FR", long ? { weekday: "long", day: "numeric", month: "long" } : { day: "numeric", month: "short" });
/** Premier maximum « rond » au-dessus de la valeur, divisible en deux pas entiers. */
const plafond = (v: number) => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); return [2, 4, 6, 8, 10].map((k) => k * p).find((x) => x >= v)!; };

/** Courbe d'une seule série par jour, lisible à la souris, au doigt et au clavier. */
export function Courbe({ points, unite }: { points: Point[]; unite: string }) {
  const boite = useRef<HTMLDivElement>(null);
  const [l, setL] = useState(0);
  const [i, setI] = useState<number | null>(null);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setL(e.contentRect.width));
    o.observe(boite.current!);
    return () => o.disconnect();
  }, []);
  const H = 220, haut = 10, bas = 28, gauche = 36, n = points.length - 1, max = plafond(Math.max(...points.map((p) => p.total)));
  const x = (k: number) => gauche + (k / n) * (l - gauche - 8), y = (v: number) => haut + (1 - v / max) * (H - haut - bas);
  const trace = points.map((p, k) => `${k ? "L" : "M"}${x(k).toFixed(1)} ${y(p.total).toFixed(1)}`).join("");
  const viser = (e: PointerEvent) => { const r = boite.current!.getBoundingClientRect(); setI(Math.min(n, Math.max(0, Math.round(((e.clientX - r.left - gauche) / (l - gauche - 8)) * n)))); };
  const touche = (e: KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) { e.preventDefault(); setI((k) => Math.min(n, Math.max(0, (k ?? n) + d))); }
  };
  const p = i === null ? null : points[i], pas = l < 420 ? 10 : 7;
  return (
    <div>
      <div ref={boite} role="img" tabIndex={0} aria-label={`Courbe : ${unite} par jour. Flèches gauche et droite pour lire chaque jour.`} className="relative touch-pan-y rounded-lg" style={{ height: H }}
        onPointerMove={viser} onPointerDown={viser} onPointerLeave={() => setI(null)} onKeyDown={touche} onBlur={() => setI(null)}>
        {l > 0 && (
          <svg width={l} height={H} className="block" aria-hidden="true">
            {[0, max / 2, max].map((v) => <g key={v}><line x1={gauche} x2={l} y1={y(v)} y2={y(v)} className="stroke-border" /><text x={gauche - 10} y={y(v) + 4} textAnchor="end" className="fill-muted-foreground text-xs tabular-nums">{v}</text></g>)}
            {points.map((q, k) => (n - k) % pas === 0 && <text key={q.jour} x={x(k)} y={H - 6} textAnchor={k === n ? "end" : k === 0 ? "start" : "middle"} className="fill-muted-foreground text-xs">{jourFr(q.jour)}</text>)}
            <path d={`${trace}L${x(n)} ${y(0)}L${x(0)} ${y(0)}Z`} className="fill-primary/10" />
            <path d={trace} fill="none" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" className="stroke-primary" />
            {p && <><line x1={x(i!)} x2={x(i!)} y1={haut} y2={y(0)} className="stroke-muted-foreground" /><circle cx={x(i!)} cy={y(p.total)} r={5} strokeWidth={2} className="fill-primary stroke-card" /></>}
          </svg>
        )}
        {p && <p role="status" className="verre pointer-events-none absolute top-0 whitespace-nowrap rounded-2xl px-3.5 py-2 text-sm" style={i! > n / 2 ? { right: l - x(i!) + 12 } : { left: x(i!) + 12 }}><strong className="font-semibold tabular-nums">{p.total.toLocaleString("fr-FR")}</strong> {unite}<span className="block text-muted-foreground">{jourFr(p.jour, true)}</span></p>}
      </div>
      <details className="mt-3 text-sm">
        <summary className="w-fit text-muted-foreground hover:text-foreground">Voir les chiffres</summary>
        <div className="mt-2 max-h-56 overflow-y-auto"><table className="w-full tabular-nums"><tbody className="divide-y divide-border">{[...points].reverse().map((q) => <tr key={q.jour}><td className="py-2">{jourFr(q.jour, true)}</td><td className="py-2 text-right">{q.total}</td></tr>)}</tbody></table></div>
      </details>
    </div>
  );
}
