import { createFileRoute, redirect } from "@tanstack/react-router";
import { portalHead } from "@/lib/portal-head";
/** Legacy account-creation address now points to password change; accounts are provisioned externally. */
export const Route = createFileRoute("/cadastro")({
  head: () =>
    portalHead(
      "Trocar senha da conta",
      "Troque a senha da sua conta MouseTrap Car Race já cadastrada.",
    ),
  beforeLoad: () => {
    throw redirect({ to: "/trocar-senha", statusCode: 301, replace: true });
  },
});
