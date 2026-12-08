import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PortalLayout, PortalSection, SectionHeading } from "@/components/portal/PortalLayout";
import { ResultsBoard } from "@/components/portal/ResultsBoard";
import { publicClassificationQueries } from "@/lib/portal-content";
import { portalHead } from "@/lib/portal-head";

export const Route = createFileRoute("/resultados")({
  ssr: false,
  errorComponent: ApiPageError,
  notFoundComponent: ApiNotFound,
  head: () =>
    portalHead("Resultados", "Tempos, distâncias e pontos de cada prova da MouseTrap Car Race."),
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.ensureQueryData(publicClassificationQueries.teams()),
      queryClient.ensureQueryData(publicClassificationQueries.races()),
    ]),
  component: ResultsPage,
});

function ResultsPage() {
  const { data: teams } = useSuspenseQuery(publicClassificationQueries.teams());
  const { data: races } = useSuspenseQuery(publicClassificationQueries.races());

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
        <ResultsBoard races={races.items} teams={teams.items} adminEditing />
      </PortalSection>
    </PortalLayout>
  );
}
