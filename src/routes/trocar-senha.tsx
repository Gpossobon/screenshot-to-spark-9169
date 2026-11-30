import { createFileRoute } from "@tanstack/react-router";
import { PasswordChangeForm } from "@/components/auth/PasswordChangeForm";
import { portalHead } from "@/lib/portal-head";
export const Route = createFileRoute("/trocar-senha")({
  head: () =>
    portalHead(
      "Trocar senha",
      "Receba um link seguro para trocar a senha da sua conta MouseTrap Car Race já cadastrada.",
    ),
  component: ChangePasswordPage,
});
function ChangePasswordPage() {
  return <PasswordChangeForm />;
}
