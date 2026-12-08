import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isAdminQueryOptions } from "@/lib/captain-requests";
import type { Team } from "@/lib/portal-content";
import { latestCompletedRace, type Race } from "@/lib/portal-rules";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RoundEditorDialog } from "./RoundEditorDialog";

export function ResultsBoard({
  races,
  teams,
  adminEditing = false,
  refreshKey,
}: {
  races: Race[];
  teams: Team[];
  adminEditing?: boolean;
  refreshKey?: number;
}) {
  const [editingRound, setEditingRound] = useState<number | null>(null);
  const [selectedRound, setSelectedRound] = useState<string | undefined>();
  const { session } = useAuthSession();
  const userId = session?.user.id ?? "";
  const { data: isAdmin } = useQuery({
    ...isAdminQueryOptions(userId),
    enabled: adminEditing && !!userId,
  });
  const completed = races.filter((r) => r.status === "realizada");
  const last = latestCompletedRace(races);
  useEffect(() => {
    setSelectedRound(last?.id);
  }, [last?.id, refreshKey]);
  const byId = new Map(
    teams.flatMap((team) => [
      [team.slug, team],
      [team.firestoreId, team],
    ]),
  );
  const canEdit = adminEditing && !!isAdmin;
  const nextRound =
    Math.max(0, ...completed.map((race) => Number(race.id.replace("rodada-", "")))) + 1;
  if (!last)
    return (
      <div>
        <p className="py-10 text-center text-muted-foreground">Nenhuma largada divulgada ainda.</p>
        {canEdit && (
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => setEditingRound(nextRound)}>
              <Plus aria-hidden="true" /> Adicionar rodada
            </Button>
          </div>
        )}
        {editingRound !== null && (
          <RoundEditorDialog
            round={editingRound}
            teams={teams}
            open
            onOpenChange={(open) => {
              if (!open) setEditingRound(null);
            }}
          />
        )}
      </div>
    );
  return (
    <div className="space-y-3">
      {canEdit && (
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => setEditingRound(nextRound)}>
            <Plus aria-hidden="true" /> Adicionar rodada
          </Button>
        </div>
      )}
      <Tabs value={selectedRound ?? last.id} onValueChange={setSelectedRound} className="gap-0">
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
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
                <p className="text-sm text-muted-foreground">{race.category}</p>
                {canEdit && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingRound(Number(race.id.replace("rodada-", "")))}
                  >
                    <Pencil aria-hidden="true" /> Editar rodada
                  </Button>
                )}
              </div>
              <table className="w-full text-left">
                <caption className="sr-only">Resultados da {race.name}</caption>
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="px-5 py-3">Pos.</th>
                    <th className="py-3">Equipe</th>
                    <th className="px-5 py-3 text-right">Marca</th>
                    {race.scoringKnown !== false && (
                      <th className="px-5 py-3 text-right">Pontos</th>
                    )}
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
                          params={{ slug: byId.get(r.teamSlug)?.slug ?? r.teamSlug }}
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
      {editingRound !== null && (
        <RoundEditorDialog
          round={editingRound}
          teams={teams}
          open
          onOpenChange={(open) => {
            if (!open) setEditingRound(null);
          }}
        />
      )}
    </div>
  );
}
