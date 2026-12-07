import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { apiJson, ApiError, type Raw } from "@/lib/mt-api";
import { captainNameFromMembers, mapApiTeam, mapApiStarts } from "@/lib/portal-content";
import { portalHead } from "@/lib/portal-head";
import { membersQuery, startsByTeamQuery } from "@/lib/api-endpoints";
import { PortalLayout, PortalSection } from "@/components/portal/PortalLayout";
import { TeamEmblem } from "@/components/portal/TeamEmblem";
import { ResultsBoard } from "@/components/portal/ResultsBoard";
import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
import { Crown } from "lucide-react";
const teamQuery = (id: string) =>
  queryOptions({
    queryKey: ["api-team", id],
    queryFn: async () => {
      try {
        return mapApiTeam(await apiJson<Raw>(`/equipes/${encodeURIComponent(id)}`), 0);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) throw notFound();
        throw e;
      }
    },
    retry: false,
  });
export const Route = createFileRoute("/equipes/$slug")({
  ssr: false,
  loader: async ({ params, context }) => {
    const team = await context.queryClient.ensureQueryData(teamQuery(params.slug));
    await Promise.all([
      context.queryClient.ensureQueryData(membersQuery(params.slug)),
      context.queryClient.ensureQueryData(startsByTeamQuery(params.slug)),
    ]);
    return team;
  },
  head: ({ loaderData }) =>
    portalHead(
      loaderData?.name || "Detalhes da equipe",
      "Capitão, integrantes e largadas da MouseTrap Car Race.",
    ),
  errorComponent: ApiPageError,
  notFoundComponent: ApiNotFound,
  component: TeamDetails,
});
function TeamDetails() {
  const { slug } = Route.useParams();
  const { data: team } = useSuspenseQuery(teamQuery(slug));
  const { data: rawMembers } = useSuspenseQuery(membersQuery(slug));
  const { data: starts } = useSuspenseQuery(startsByTeamQuery(slug));
  const members = rawMembers.length
    ? rawMembers.map((m) =>
        String(m["nome"] ?? m["full_name"] ?? m["user_id"] ?? m["idGoogle"] ?? m["id"] ?? ""),
      )
    : team.members;
  const captain = captainNameFromMembers(team.captain, rawMembers);
  return (
    <PortalLayout>
      <PortalSection>
        <Link to="/equipes" className="text-primary underline">
          Todas as equipes
        </Link>
        <div className="mt-6 flex items-center gap-5">
          <TeamEmblem team={team} size="lg" />
          <div className="min-w-0">
            <h1 className="break-words font-headline text-3xl sm:text-4xl">{team.name}</h1>
            <p className="mt-2 text-muted-foreground">{team.course}</p>
          </div>
        </div>
        <p className="mt-6 flex items-center gap-2">
          <Crown className="size-4 text-primary" />
          Capitão: {captain || "Não informado"}
        </p>
        <h2 className="mt-10 font-display text-xl font-bold">Integrantes ({members.length})</h2>
        <ul className="mt-4 divide-y divide-border">
          {members.map((m, i) => (
            <li key={`${m}-${i}`} className="py-3">
              {m}
            </li>
          ))}
        </ul>
        {!members.length && (
          <p className="mt-3 text-muted-foreground">Integrantes não informados.</p>
        )}
        <h2 className="mb-5 mt-10 font-display text-xl font-bold">Largadas da equipe</h2>
        <ResultsBoard races={mapApiStarts(starts)} teams={[team]} />
      </PortalSection>
    </PortalLayout>
  );
}
