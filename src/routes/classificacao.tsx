import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PortalLayout, PortalSection, SectionHeading } from "@/components/portal/PortalLayout";
import { ResultsBoard } from "@/components/portal/ResultsBoard";
import { portalQueries } from "@/lib/portal-content";
import { portalHead } from "@/lib/portal-head";

export const Route = createFileRoute("/classificacao")({
  ssr: false,
  errorComponent: ApiPageError,
  notFoundComponent: ApiNotFound,
  head: () =>
    portalHead(
      "Classificação",
      "Classificação geral das equipes da MouseTrap Car Race, com pontuação por prova.",
    ),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(portalQueries.teams()),
      queryClient.ensureQueryData(portalQueries.races()),
    ]),
  component: StandingsPage,
});

function StandingsPage() {
  const { data: teams } = useSuspenseQuery(portalQueries.teams());
  const { data: races } = useSuspenseQuery(portalQueries.races());

  return (
    <PortalLayout>
      <PortalSection>
        <SectionHeading
          as="h1"
          eyebrow="Campeonato"
          title="Classificação geral"
          source={races.source}
          className="mb-8"
        />
        <p className="mb-6 text-muted-foreground">
          A pontuação geral ainda não foi divulgada. Confira as distâncias por rodada.
        </p>
        <ResultsBoard races={races.items} teams={teams.items} />
        <p className="mt-4 text-sm text-muted-foreground">
          Ordem de distância por rodada, conforme os resultados oficiais.
        </p>
      </PortalSection>
    </PortalLayout>
  );
}
