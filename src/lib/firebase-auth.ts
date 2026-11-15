import type { User } from "firebase/auth";
import { fbAuth } from "@/integrations/firebase/client";

export type AppUser = {
  id: string;
  email: string;
  user_metadata: { full_name?: string | undefined; name?: string | undefined };
};
export type AppSession = { user: AppUser };

export function toAppUser(u: User): AppUser {
  return { id: u.uid, email: u.email ?? "", user_metadata: { full_name: u.displayName ?? undefined } };
}

/** Signed-in, e-mail-confirmed user, waiting for Firebase to restore the session. */
export async function getCurrentUser(): Promise<AppUser | null> {
  const auth = fbAuth();
  await auth.authStateReady();
  const u = auth.currentUser;
  return u && u.emailVerified ? toAppUser(u) : null;
}

export async function signOutUser() {
  const { signOut } = await import("firebase/auth");
  await signOut(fbAuth());
}

/** Firestore documents are untyped; read fields loosely. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const anyData = (s: { data(): unknown }): any => s.data() ?? {};
