import { createFileRoute } from "@tanstack/react-router";
import { TeamHeader } from "@/components/team/TeamHeader";
import { InstitutionalFooter } from "@/components/auth/InstitutionalFooter";
import { CAPTAIN_APPROVAL_UNAVAILABLE } from "@/lib/captain-requests";
import { portalHead } from "@/lib/portal-head";
export const Route = createFileRoute("/_authenticated/aprovacoes")({
  head: () =>
    portalHead(
      "Aprovação de capitães",
      "Situação do serviço de aprovação de capitães da MouseTrap Car Race.",
    ),
  component: ApprovalsPage,
});
function ApprovalsPage() {
  return (
    <div className="flex min-h-viewport flex-col bg-background">
      <TeamHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        <h1 className="font-headline text-3xl">Aprovação de capitães</h1>
        <p className="mt-5 text-muted-foreground">{CAPTAIN_APPROVAL_UNAVAILABLE}</p>
      </main>
      <InstitutionalFooter />
    </div>
  );
}
