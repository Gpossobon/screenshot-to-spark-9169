import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PortalLayout, PortalSection, SectionHeading } from "@/components/portal/PortalLayout";
import { ResultsBoard } from "@/components/portal/ResultsBoard";
import { publicClassificationQueries } from "@/lib/portal-content";
import { portalHead } from "@/lib/portal-head";

const RESULTS_REFRESH_INTERVAL_MS = 2 * 60 * 1000;

const resultsPageQueries = {
  teams: () => ({
    ...publicClassificationQueries.teams(),
    refetchInterval: RESULTS_REFRESH_INTERVAL_MS,
  }),
  races: () => ({
    ...publicClassificationQueries.races(),
    refetchInterval: RESULTS_REFRESH_INTERVAL_MS,
  }),
};

export const Route = createFileRoute("/resultados")({
  ssr: false,
  errorComponent: ApiPageError,
  notFoundComponent: ApiNotFound,
  head: () =>
    portalHead("Resultados", "Tempos, distâncias e pontos de cada prova da MouseTrap Car Race."),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(resultsPageQueries.teams()),
      queryClient.ensureQueryData(resultsPageQueries.races()),
    ]),
  component: ResultsPage,
});

function ResultsPage() {
  const { data: teams } = useSuspenseQuery(resultsPageQueries.teams());
  const { data: races, dataUpdatedAt } = useSuspenseQuery(resultsPageQueries.races());

  return (
    <PortalLayout>
      <PortalSection>
        <SectionHeading
          as="h1"
          eyebrow="Pista"
          title="Resultados das provas"
          source={races.source}
          className="mb-8"
        />
        <ResultsBoard
          races={races.items}
          teams={teams.items}
          adminEditing
          refreshKey={dataUpdatedAt}
        />
      </PortalSection>
    </PortalLayout>
  );
}
