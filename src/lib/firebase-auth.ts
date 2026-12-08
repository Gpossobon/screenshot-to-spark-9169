import { ApiError, apiJson, refreshCsrf } from "./mt-api";
import { apiFetch, apiLogin, getApiToken, setApiToken } from "./api-client";

export type AppUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  user_metadata: { full_name?: string | undefined; name?: string | undefined };
};
export type AppSession = { user: AppUser };

/** Read the API session restored by the browser's HttpOnly session cookie. */
export async function getCurrentUser(): Promise<AppUser | null> {
  if (typeof window === "undefined") return null;
  try {
    const result = await apiJson<{
      user: { uid: string; email: string | null; emailVerified: boolean };
    }>("/auth/me");
    if (!getApiToken() && !(await refreshCsrf())) {
      throw new Error("Não foi possível renovar o token de segurança da sessão.");
    }
    return {
      id: result.user.uid,
      email: result.user.email ?? "",
      emailVerified: result.user.emailVerified,
      user_metadata: {},
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      setApiToken(null);
      return null;
    }
    throw error;
  }
}

export async function requireCurrentUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return user;
}

export async function signIn(email: string, password: string) {
  await apiLogin(email, password);
  if (!(await refreshCsrf())) {
    throw new Error("Não foi possível iniciar a sessão com segurança. Tente novamente.");
  }
}

export async function sendVerificationEmail(email: string, password: string) {
  await apiJson("/auth/verification-email", {
    method: "POST",
    body: { email, password },
  });
}

export async function signOutUser() {
  try {
    if (!getApiToken() && !(await refreshCsrf())) {
      throw new Error("Não foi possível renovar o token de segurança da sessão.");
    }
    const response = await apiFetch("/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error(`api-logout-${response.status}`);
  } finally {
    setApiToken(null);
  }
}
