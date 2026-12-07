import { createFileRoute, redirect } from "@tanstack/react-router";
import { portalHead } from "@/lib/portal-head";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/classificacao", replace: true });
  },
  head: () =>
    portalHead(
      "Classificação",
      "Classificação pública das equipes da MouseTrap Car Race, com os resultados oficiais por rodada.",
    ),
});
