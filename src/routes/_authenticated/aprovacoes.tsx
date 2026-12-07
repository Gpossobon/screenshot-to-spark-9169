import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { collection, doc, getDocs, updateDoc } from "firebase/firestore";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { TeamHeader } from "@/components/team/TeamHeader";
import { InstitutionalFooter } from "@/components/auth/InstitutionalFooter";
import { Button } from "@/components/ui/button";
import { fbDb } from "@/integrations/firebase/client";
import { findFirestoreRow, getFirestoreRow } from "@/lib/firestore-data";
import { field } from "@/lib/mt-api";
import { portalHead } from "@/lib/portal-head";

const requestsQuery = {
  queryKey: ["captain-requests"],
  queryFn: async () => {
    const snapshot = await getDocs(collection(fbDb(), "captainRequests"));
    return Promise.all(
      snapshot.docs.map(async (item) => {
        const profile =
          (await getFirestoreRow("alunos", item.id)) ??
          (await findFirestoreRow("alunos", "idGoogle", item.id)) ??
          (await findFirestoreRow("alunos", "uid", item.id));
        return {
          id: item.id,
          status: String(item.data()["status"] ?? "pending"),
          nome: field((profile ?? {}) as Record<string, unknown>, "nome", "full_name") || item.id,
          ra: field((profile ?? {}) as Record<string, unknown>, "ra"),
        };
      }),
    );
  },
  retry: false,
};

export const Route = createFileRoute("/_authenticated/aprovacoes")({
  head: () =>
    portalHead("Aprovação de capitães", "Gerencie os pedidos de capitão da MouseTrap Car Race."),
  component: ApprovalsPage,
});

function ApprovalsPage() {
  const client = useQueryClient();
  const { data = [], isPending, error } = useQuery(requestsQuery);
  const pending = data.filter((request) => request.status === "pending");

  async function decide(id: string, status: "approved" | "rejected") {
    try {
      await updateDoc(doc(fbDb(), "captainRequests", id), { status });
      await client.invalidateQueries({ queryKey: requestsQuery.queryKey });
      toast.success(status === "approved" ? "Capitão aprovado." : "Pedido recusado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o pedido.");
    }
  }

  return (
    <div className="flex min-h-viewport flex-col bg-background">
      <TeamHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        <h1 className="font-headline text-3xl">Aprovação de capitães</h1>
        {isPending && <p className="mt-5 text-muted-foreground">Carregando pedidos…</p>}
        {error && (
          <p role="alert" className="mt-5 text-destructive">
            {error.message}
          </p>
        )}
        {!isPending && !error && pending.length === 0 && (
          <p className="mt-5 text-muted-foreground">Não há pedidos pendentes.</p>
        )}
        <ul className="mt-6 divide-y divide-border">
          {pending.map((request) => (
            <li key={request.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <p className="font-semibold">{request.nome}</p>
                <p className="text-sm text-muted-foreground">{request.ra || request.id}</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => void decide(request.id, "approved")}>
                  <Check /> Aprovar
                </Button>
                <Button variant="outline" onClick={() => void decide(request.id, "rejected")}>
                  <X /> Recusar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </main>
      <InstitutionalFooter />
    </div>
  );
}
