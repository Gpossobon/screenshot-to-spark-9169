import { validateEmail, isPasswordValid } from "./auth-validation";
import { apiJson } from "./mt-api";
/** Existing accounts only: password changes use the API email link and its oobCode. */
export async function requestPasswordChange(email: string) {
  const error = validateEmail(email);
  if (error) throw new Error(error);
  return apiJson("/auth/password-reset", { method: "POST", body: { email: email.trim() } });
}
export async function confirmPasswordChange(oobCode: string, newPassword: string) {
  if (!oobCode) throw new Error("Solicite um novo link para trocar sua senha.");
  if (!isPasswordValid(newPassword)) throw new Error("A senha ainda não atende aos requisitos.");
  return apiJson("/auth/password-reset/confirm", {
    method: "POST",
    body: { oobCode, newPassword },
  });
}
