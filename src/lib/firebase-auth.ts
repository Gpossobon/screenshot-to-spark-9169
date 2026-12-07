import {
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { fbAuth } from "@/integrations/firebase/client";

export type AppUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  user_metadata: { full_name?: string | undefined; name?: string | undefined };
};
export type AppSession = { user: AppUser };

function toAppUser(user: User): AppUser {
  return {
    id: user.uid,
    email: user.email ?? "",
    emailVerified: user.emailVerified,
    user_metadata: user.displayName ? { full_name: user.displayName } : {},
  };
}

/** Wait for Firebase to restore its persisted browser session before checking identity. */
export async function getCurrentUser(): Promise<AppUser | null> {
  if (typeof window === "undefined") return null;
  const auth = fbAuth();
  await auth.authStateReady();
  if (!auth.currentUser) return null;
  await auth.currentUser.reload();
  await auth.currentUser?.getIdToken(true);
  return auth.currentUser ? toAppUser(auth.currentUser) : null;
}

export function forgetCurrentUser() {
  /* React Query caches are cleared by the caller. */
}

export async function requireCurrentUser(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user) throw new Error("NOT_AUTHENTICATED");
  return user;
}

export async function signIn(email: string, password: string) {
  forgetCurrentUser();
  await signInWithEmailAndPassword(fbAuth(), email, password);
}

export async function sendVerificationEmail() {
  const user = fbAuth().currentUser;
  if (!user) throw new Error("NOT_AUTHENTICATED");
  await sendEmailVerification(user, {
    url: `${window.location.origin}/verificar-email`,
  });
}

export async function signOutUser() {
  await signOut(fbAuth());
  forgetCurrentUser();
}
