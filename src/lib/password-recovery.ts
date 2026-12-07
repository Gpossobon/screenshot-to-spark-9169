import { confirmPasswordReset, sendPasswordResetEmail } from "firebase/auth";
import { fbAuth } from "@/integrations/firebase/client";
import { validateEmail, isPasswordValid } from "./auth-validation";

export async function requestPasswordChange(email: string) {
  const error = validateEmail(email);
  if (error) throw new Error(error);
  return sendPasswordResetEmail(fbAuth(), email.trim(), {
    url: `${window.location.origin}/reset-password`,
  });
}

export async function confirmPasswordChange(oobCode: string, newPassword: string) {
  if (!oobCode) throw new Error("Solicite um novo link para trocar sua senha.");
  if (!isPasswordValid(newPassword)) throw new Error("A senha ainda não atende aos requisitos.");
  return confirmPasswordReset(fbAuth(), oobCode, newPassword);
}
