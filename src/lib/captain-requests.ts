import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";
import { queryOptions } from "@tanstack/react-query";
import { fbDb } from "@/integrations/firebase/client";
import { requireCurrentUser } from "./firebase-auth";
import { isFirestoreAdmin } from "./firestore-data";

export type CaptainStatus = "pending" | "approved" | "rejected" | null;
export const CAPTAIN_APPROVAL_UNAVAILABLE =
  "Não foi possível solicitar a aprovação de capitão. Tente novamente.";
export function canCreateTeam(status: CaptainStatus): boolean {
  return status === "approved";
}
export const CAPTAIN_STATUS_LABEL = {
  pending: "Aguardando aprovação",
  approved: "Aprovado",
  rejected: "Recusado",
};
export const myCaptainStatusKey = (userId: string) => ["captain-status", userId] as const;
export const myCaptainStatusQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: myCaptainStatusKey(userId),
    queryFn: async (): Promise<CaptainStatus> => {
      const user = await requireCurrentUser();
      if (user.id !== userId) throw new Error("NOT_AUTHORIZED");
      const snap = await getDoc(doc(fbDb(), "captainRequests", userId));
      const status = snap.data()?.["status"];
      return status === "pending" || status === "approved" || status === "rejected" ? status : null;
    },
    retry: false,
  });
export async function setCaptainRequest(wants: boolean): Promise<CaptainStatus> {
  const user = await requireCurrentUser();
  const ref = doc(fbDb(), "captainRequests", user.id);
  const current = await getDoc(ref);
  if (wants) {
    if (current.data()?.["status"] === "approved") return "approved";
    await setDoc(ref, { status: "pending", requestedAt: new Date().toISOString() });
    return "pending";
  }
  if (current.exists() && current.data()?.["status"] !== "approved") await deleteDoc(ref);
  return current.data()?.["status"] === "approved" ? "approved" : null;
}
export const isAdminQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: async () => {
      const user = await requireCurrentUser();
      if (user.id !== userId) return false;
      return isFirestoreAdmin(userId);
    },
    retry: false,
  });
