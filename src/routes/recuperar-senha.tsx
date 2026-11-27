import { createFileRoute } from "@tanstack/react-router";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";

export const Route = createFileRoute("/recuperar-senha")({
  head: () => ({
    meta: [
      { title: "Recuperar senha | MouseTrap Car Race" },
      {
        name: "description",
        content: "Receba por e-mail as instruções para redefinir a senha da sua conta MouseTrap Car Race.",
      },
      { property: "og:title", content: "Recuperar senha | MouseTrap Car Race" },
      {
        property: "og:description",
        content: "Informe seu e-mail para receber as instruções de recuperação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecoverPage,
});

function RecoverPage() {
  return <AuthUnavailable title="Recupere sua conta" message="A recuperação de senha está temporariamente indisponível." />;
}
