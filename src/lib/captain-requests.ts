import { queryOptions } from "@tanstack/react-query";

export type CaptainStatus = "pending" | "approved" | "rejected" | null;
export const CAPTAIN_APPROVAL_UNAVAILABLE =
  "A API ainda não oferece pedidos ou aprovação de capitães. A criação de equipes permanece bloqueada até a organização disponibilizar esse serviço.";
export function canCreateTeam(status: CaptainStatus): boolean {
  return status === "approved";
}
export const CAPTAIN_STATUS_LABEL = {
  pending: "Aguardando aprovação",
  approved: "Aprovado",
  rejected: "Recusado",
};
export const myCaptainStatusKey = (userId: string) => ["captain-status", userId] as const;
/** No approval endpoint exists. Never invent an approved status or fall back to Firestore. */
export const myCaptainStatusQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: myCaptainStatusKey(userId),
    queryFn: async (): Promise<CaptainStatus> => null,
  });
export async function setCaptainRequest(wants: boolean): Promise<CaptainStatus> {
  if (wants) throw new Error(CAPTAIN_APPROVAL_UNAVAILABLE);
  return null;
}
/** The README has no verified admin identity field; never infer privilege from email or a list response. */
export const isAdminQueryOptions = (userId: string) =>
  queryOptions({ queryKey: ["is-admin", userId], queryFn: async () => false });
