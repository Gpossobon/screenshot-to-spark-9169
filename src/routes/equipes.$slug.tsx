import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { captainNameFromMembers, mapApiTeam, mapApiStarts } from "@/lib/portal-content";
import { getFirestoreRow, listFirestoreRows } from "@/lib/firestore-data";
import { portalHead } from "@/lib/portal-head";
import { PortalLayout, PortalSection } from "@/components/portal/PortalLayout";
import { TeamEmblem } from "@/components/portal/TeamEmblem";
import { ResultsBoard } from "@/components/portal/ResultsBoard";
import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
import { Crown } from "lucide-react";

const teamQuery = (id: string) =>
  queryOptions({
    queryKey: ["api-team", id],
    queryFn: async () => {
      const row =
        (await getFirestoreRow("equipes", id)) ??
        (await listFirestoreRows("equipes")).find(
          (item) => String(item["slug"] ?? item["id"] ?? "").trim() === id,
        );
      if (!row) throw notFound();
      return mapApiTeam(row, 0);
    },
    retry: false,
  });

const publicMembersQuery = (id: string) =>
  queryOptions({
    queryKey: ["portal-team-members", id],
    queryFn: async () => {
      const team =
        (await getFirestoreRow("equipes", id)) ??
        (await listFirestoreRows("equipes")).find(
          (item) => String(item["slug"] ?? item["id"] ?? "").trim() === id,
        );
      const values =
        team?.["integrantes"] ?? team?.["membros"] ?? team?.["members"] ?? team?.["memberIds"];
      const members = Array.isArray(values) ? [...values] : [];
      const captain = team?.["capitao"] ?? team?.["captain"] ?? team?.["captainId"];
      const captainId =
        typeof captain === "string"
          ? captain
          : captain && typeof captain === "object"
            ? String((captain as Record<string, unknown>)["idGoogle"] ?? (captain as Record<string, unknown>)["user_id"] ?? (captain as Record<string, unknown>)["uid"] ?? (captain as Record<string, unknown>)["id"] ?? "")
            : "";
      if (captain && !members.some((value) =>
        (typeof value === "string" ? value : String((value as Record<string, unknown>)?.["idGoogle"] ?? (value as Record<string, unknown>)?.["user_id"] ?? (value as Record<string, unknown>)?.["uid"] ?? (value as Record<string, unknown>)?.["id"] ?? "")) === captainId,
      )) members.unshift(captain);
      return members.map((value) => {
        const member = typeof value === "object" && value ? (value as Record<string, unknown>) : {};
        return {
          ...member,
          ...(typeof value === "string" ? { idGoogle: value } : {}),
          nome: String(member["nome"] ?? member["full_name"] ?? member["name"] ?? (typeof value === "string" && value.length < 16 ? value : "Integrante")),
        };
      });
    },
    retry: false,
  });

const publicStartsQuery = (id: string) =>
  queryOptions({
    queryKey: ["portal-team-starts", id],
    queryFn: async () =>
      (await listFirestoreRows("largadas")).filter(
        (row) => String(row["equipe"] ?? row["team_id"] ?? row["teamId"] ?? "") === id,
      ),
    retry: false,
  });
export const Route = createFileRoute("/equipes/$slug")({
  ssr: false,
  loader: async ({ params, context }) => {
    const team = await context.queryClient.ensureQueryData(teamQuery(params.slug));
    await Promise.all([
      context.queryClient.ensureQueryData(publicMembersQuery(params.slug)),
      context.queryClient.ensureQueryData(publicStartsQuery(params.slug)),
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
  const { data: rawMembers } = useSuspenseQuery(publicMembersQuery(slug));
  const { data: starts } = useSuspenseQuery(publicStartsQuery(slug));
  const members = rawMembers.length
    ? rawMembers.map((m) =>
        String(m["nome"] ?? m["full_name"] ?? m["name"] ?? "Integrante"),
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
