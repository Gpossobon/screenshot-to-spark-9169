import { ApiPageError, ApiNotFound } from "@/components/portal/ApiPageError";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { PortalLayout, PortalSection, SectionHeading } from "@/components/portal/PortalLayout";
import { ResultsBoard } from "@/components/portal/ResultsBoard";
import { publicClassificationQueries } from "@/lib/portal-content";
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
      queryClient.ensureQueryData(publicClassificationQueries.teams()),
      queryClient.ensureQueryData(publicClassificationQueries.races()),
    ]),
  component: StandingsPage,
});

function StandingsPage() {
  const { data: teams } = useSuspenseQuery(publicClassificationQueries.teams());
  const { data: races } = useSuspenseQuery(publicClassificationQueries.races());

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
          {races.unavailable || teams.unavailable
            ? "Os resultados ainda não estão disponíveis para consulta pública. Nenhum login é necessário para acessar esta página."
            : "A pontuação geral ainda não foi divulgada. Confira as distâncias por rodada."}
        </p>
        <ResultsBoard races={races.items} teams={teams.items} />
        <p className="mt-4 text-sm text-muted-foreground">
          Ordem de distância por rodada, conforme os resultados oficiais.
        </p>
      </PortalSection>
    </PortalLayout>
  );
}
