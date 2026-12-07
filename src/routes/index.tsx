import { createFileRoute, redirect } from "@tanstack/react-router";
import { portalHead } from "@/lib/portal-head";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/evento", replace: true });
  },
  head: () => portalHead("Evento", "Portal publico da MouseTrap Car Race."),
});