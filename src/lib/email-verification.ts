import { apiJson } from "./mt-api";

export async function confirmEmailVerification(oobCode: string) {
  if (!oobCode) throw new Error("Solicite um novo link de confirmação.");
  return apiJson("/auth/verification-email/confirm", {
    method: "POST",
    body: { oobCode },
  });
}
