import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/completar-cadastro")({
  beforeLoad: () => {
    throw redirect({ to: "/minha-equipe", replace: true });
  },
});