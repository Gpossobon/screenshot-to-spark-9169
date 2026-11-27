import { createFileRoute } from "@tanstack/react-router";
import { AuthUnavailable } from "@/components/auth/AuthUnavailable";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Nova senha | MouseTrap Car Race" },
      { name: "description", content: "Defina uma nova senha para sua conta MouseTrap Car Race." },
      { property: "og:title", content: "Nova senha | MouseTrap Car Race" },
      { property: "og:description", content: "Defina uma nova senha para sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  return <AuthUnavailable title="Crie uma nova senha" message="A redefinição de senha está temporariamente indisponível." />;
}
