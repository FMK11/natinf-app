import { Etat } from "@/components/commun";
import { libelleNature } from "@/lib/data";
import { useBase } from "@/lib/hooks";

export function StatsPage() {
  const { data: base, ...etat } = useBase();
  if (!base) return <Etat {...etat} />;
  const compte = new Map<string, number>();
  for (const r of base.rows) { const k = libelleNature(r[1], r[2]); compte.set(k, (compte.get(k) ?? 0) + 1); }
  const lignes = [...compte].sort((a, b) => b[1] - a[1]), max = lignes[0][1];
  return (
    <div className="max-w-3xl space-y-6">
      <h1>{base.rows.length.toLocaleString("fr-FR")} infractions en vigueur</h1>
      <ul className="panneau space-y-5 p-5 text-sm sm:p-6">
        {lignes.map(([k, v]) => (
          <li key={k} className="space-y-2">
            <div className="flex justify-between"><span>{k}</span><span className="tabular-nums">{v.toLocaleString("fr-FR")}</span></div>
            <div className="h-2 rounded-sm bg-muted"><div className="h-full rounded-sm bg-primary" style={{ width: `${(v / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
