import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Crown, GraduationCap, Loader2, Users } from "lucide-react";
import type { ReactNode } from "react";
import { DemoNotice, PortalLayout, PortalSection } from "@/components/portal/PortalLayout";
import { TeamEmblem } from "@/components/portal/TeamEmblem";
import {
  apiTeamsQueryOptions,
  portalQueries,
  standingsFrom,
  type Sourced,
  type Team,
} from "@/lib/portal-content";
import { portalHead } from "@/lib/portal-head";
import type { Race } from "@/lib/portal-rules";

export const Route = createFileRoute("/equipes/$slug")({
  head: () =>
    portalHead("Detalhes da equipe", "Integrantes, capitão e desempenho das equipes da MouseTrap Car Race."),
  loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(portalQueries.races()),
  component: TeamPage,
});

function BackLink() {
  return (
    <Link
      to="/equipes"
      className="inline-flex items-center gap-2 rounded text-sm font-bold text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ArrowLeft aria-hidden="true" className="size-4" /> Todas as equipes
    </Link>
  );
}

function TeamState({ children }: { children: ReactNode }) {
  return (
    <PortalLayout>
      <PortalSection>
        <BackLink />
        <div className="mt-6 rounded-lg border border-dashed border-border bg-card px-5 py-10 text-center text-muted-foreground">
          {children}
        </div>
      </PortalSection>
    </PortalLayout>
  );
}

function TeamPage() {
  const { slug } = Route.useParams();
  // Browser-only: the API needs the visitor's session and CSRF token.
  const { data: teams, error, isPending } = useQuery(apiTeamsQueryOptions());
  const { data: races } = useSuspenseQuery(portalQueries.races());

  if (isPending) {
    return (
      <TeamState>
        <Loader2 aria-hidden="true" className="mr-2 inline size-4 animate-spin" /> Carregando equipe…
      </TeamState>
    );
  }

  if (error) {
    return (
      <TeamState>
        {error.message === "UNAUTHENTICATED" ? (
          <>
            Faça{" "}
            <Link to="/" className="font-semibold text-primary underline underline-offset-4">
              login
            </Link>{" "}
            para ver a equipe.
          </>
        ) : (
          "Não foi possível carregar a equipe agora. Tente novamente mais tarde."
        )}
      </TeamState>
    );
  }

  const team = teams.find((item) => item.slug === slug);
  if (!team) {
    return (
      <TeamState>
        <h1 className="font-headline text-3xl text-foreground">Equipe não encontrada</h1>
        <p className="mt-3">Confira o endereço ou volte para a lista de equipes.</p>
      </TeamState>
    );
  }

  return <TeamDetails team={team} teams={teams} races={races} />;
}

function TeamDetails({ team, teams, races }: { team: Team; teams: Team[]; races: Sourced<Race[]> }) {
  const standing = standingsFrom({ source: "official", items: teams }, races).items.find((r) => r.teamSlug === team.slug);
  const raceResults = races.items
    .filter((r) => r.status === "realizada")
    .map((race) => ({ race, result: race.results.find((x) => x.teamSlug === team.slug) }));

  return (
    <PortalLayout>
      <PortalSection>
        <BackLink />
        {races.source === "demo" && <DemoNotice className="mt-4" />}

        <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:items-center">
          <TeamEmblem team={team} size="lg" />
          <div>
            <h1 className="font-headline text-[clamp(2rem,6vw,3.5rem)]">{team.name}</h1>
            {team.course && (
              <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
                <GraduationCap aria-hidden="true" className="size-4" /> {team.course}
              </p>
            )}
          </div>
          {standing && (
            <dl className="flex gap-3 sm:ml-auto">
              <div className="rounded-lg bg-ink px-5 py-3 text-center text-ink-foreground">
                <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-foreground/60">Posição</dt>
                <dd className="font-display text-3xl font-extrabold tabular-nums">{standing.position}º</dd>
              </div>
              <div className="rounded-lg border border-border bg-card px-5 py-3 text-center">
                <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Pontos</dt>
                <dd className="font-display text-3xl font-extrabold tabular-nums">{standing.points}</dd>
              </div>
            </dl>
          )}
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-border bg-card">
            <h2 className="flex items-center gap-2 border-b border-border px-5 py-4 font-display text-base font-bold uppercase tracking-wide">
              <Users aria-hidden="true" className="size-4" /> Integrantes ({team.members.length})
            </h2>
            <ul>
              {team.members.map((member) => (
                <li key={member} className="flex items-center justify-between border-b border-border px-5 py-3 last:border-b-0">
                  <span className="font-semibold">{member}</span>
                  {member === team.captain && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
                      <Crown aria-hidden="true" className="size-3" /> Capitão
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-lg border border-border bg-card">
            <h2 className="border-b border-border px-5 py-4 font-display text-base font-bold uppercase tracking-wide">
              Desempenho nas provas
            </h2>
            {raceResults.length ? (
              <ul>
                {raceResults.map(({ race, result }) => (
                  <li key={race.id} className="flex items-center justify-between gap-4 border-b border-border px-5 py-3 last:border-b-0">
                    <span>
                      <span className="font-semibold">{race.name}</span>{" "}
                      <span className="text-sm text-muted-foreground">· {race.category}</span>
                    </span>
                    {result ? (
                      <span className="text-right text-sm tabular-nums">
                        <span className="font-display text-base font-extrabold">{result.position}º</span>
                        <span className="text-muted-foreground"> · {result.mark} · {result.points} pts</span>
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">Não participou</span>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-5 py-8 text-center text-muted-foreground">Nenhuma prova realizada ainda.</p>
            )}
          </section>
        </div>
      </PortalSection>
    </PortalLayout>
  );
}
