import { createFileRoute } from "@tanstack/react-router";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";

export const Route = createFileRoute("/cadastro")({
  head: () => ({
    meta: [
      { title: "Criar conta | MouseTrap Car Race" },
      {
        name: "description",
        content:
          "Crie sua conta na MouseTrap Car Race e participe da competição de carrinhos movidos a ratoeira.",
      },
      { property: "og:title", content: "Criar conta | MouseTrap Car Race" },
      {
        property: "og:description",
        content: "Entre para a competição e faça parte da nossa comunidade de corrida.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  return <AuthUnavailable title="Entre para a competição" message="O cadastro de novas contas está temporariamente indisponível." />;
}
