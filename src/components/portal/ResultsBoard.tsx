import { Link } from "@tanstack/react-router";
import type { Team } from "@/lib/portal-content";
import type { Race } from "@/lib/portal-rules";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function ResultsBoard({ races, teams }: { races: Race[]; teams: Team[] }) {
  const completed = races.filter((r) => r.status === "realizada");
  const last = completed.at(-1);
  const byId = new Map(teams.map((t) => [t.slug, t]));
  if (!last)
    return (
      <p className="py-10 text-center text-muted-foreground">Nenhuma largada divulgada ainda.</p>
    );
  return (
    <Tabs defaultValue={last.id} className="gap-0">
      <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-b-none bg-ink p-2">
        {completed.map((r) => (
          <TabsTrigger
            key={r.id}
            value={r.id}
            className="text-ink-foreground data-[state=active]:bg-ink-foreground data-[state=active]:text-ink"
          >
            {r.name}
          </TabsTrigger>
        ))}
      </TabsList>
      {completed.map((race) => (
        <TabsContent key={race.id} value={race.id} className="mt-0">
          <div className="overflow-x-auto rounded-b-lg border border-border bg-card">
            <p className="border-b border-border px-5 py-3 text-sm text-muted-foreground">
              {race.category}
            </p>
            <table className="w-full text-left">
              <caption className="sr-only">Resultados da {race.name}</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                  <th className="px-5 py-3">Pos.</th>
                  <th className="py-3">Equipe</th>
                  <th className="px-5 py-3 text-right">Marca</th>
                  {race.scoringKnown !== false && <th className="px-5 py-3 text-right">Pontos</th>}
                </tr>
              </thead>
              <tbody>
                {race.results.map((r, index) => (
                  <tr
                    key={`${r.teamSlug}-${index}`}
                    className="border-b border-border last:border-0"
                  >
                    <td className="px-5 py-4 font-bold tabular-nums">{r.position || "—"}</td>
                    <td className="min-w-0 py-4">
                      <Link
                        className="font-semibold hover:text-primary"
                        to="/equipes/$slug"
                        params={{ slug: r.teamSlug }}
                      >
                        {byId.get(r.teamSlug)?.name ?? r.teamSlug}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right font-bold tabular-nums">
                      {r.mark}
                    </td>
                    {race.scoringKnown !== false && (
                      <td className="px-5 py-4 text-right">{r.points}</td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      ))}
    </Tabs>
  );
}
