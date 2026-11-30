import { createFileRoute } from "@tanstack/react-router";
import { PasswordChangeForm } from "@/components/auth/PasswordChangeForm";
import { portalHead } from "@/lib/portal-head";
export const Route = createFileRoute("/recuperar-senha")({
  head: () =>
    portalHead(
      "Recuperar senha",
      "Receba por e-mail o link de recuperação da sua conta MouseTrap Car Race.",
    ),
  component: RecoverPasswordPage,
});
function RecoverPasswordPage() {
  return <PasswordChangeForm recovery />;
}
