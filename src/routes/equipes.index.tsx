import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { PortalLayout, PortalSection, SectionHeading } from "@/components/portal/PortalLayout";
import { TeamCard } from "@/components/portal/TeamCard";
import { apiTeamsQueryOptions } from "@/lib/portal-content";
import { portalHead } from "@/lib/portal-head";

export const Route = createFileRoute("/equipes/")({
  head: () =>
    portalHead("Equipes", "Conheça as equipes inscritas na MouseTrap Car Race: capitães, integrantes e cursos."),
  component: TeamsPage,
});

function TeamsPage() {
  // Fetched in the browser only: the API needs the visitor's session cookie.
  const { data: teams, error, isPending } = useQuery(apiTeamsQueryOptions());
  const box = "rounded-lg border border-dashed border-border bg-card px-5 py-10 text-center text-muted-foreground";

  return (
    <PortalLayout>
      <PortalSection>
        <SectionHeading as="h1" eyebrow="Grid" title="Equipes" source="official" className="mb-8" />
        {isPending ? (
          <p className={box}>
            <Loader2 aria-hidden="true" className="mr-2 inline size-4 animate-spin" /> Carregando equipes…
          </p>
        ) : error ? (
          <p className={box}>
            {error.message === "UNAUTHENTICATED" ? (
              <>
                Faça{" "}
                <Link to="/login" className="font-semibold text-primary underline underline-offset-4">
                  login
                </Link>{" "}
                para ver as equipes.
              </>
            ) : (
              "Não foi possível carregar as equipes agora. Tente novamente mais tarde."
            )}
          </p>
        ) : teams.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((team) => (
              <TeamCard key={team.slug} team={team} />
            ))}
          </div>
        ) : (
          <p className={box}>Nenhuma equipe publicada ainda.</p>
        )}
      </PortalSection>
    </PortalLayout>
  );
}
