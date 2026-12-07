import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser, type AppSession } from "@/lib/firebase-auth";
import { fbAuth } from "@/integrations/firebase/client";

export const authSessionKey = ["auth-session"] as const;

/** Signed-in user from the restored Firebase Auth session; null when signed out. */
export function useAuthSession(): { session: AppSession | null; loading: boolean } {
  const queryClient = useQueryClient();
  useEffect(() => {
    return onAuthStateChanged(fbAuth(), () => {
      void queryClient.invalidateQueries({ queryKey: authSessionKey });
    });
  }, [queryClient]);
  const { data, isPending } = useQuery({
    queryKey: authSessionKey,
    queryFn: async () => {
      const user = await getCurrentUser().catch(() => null);
      return user ? { user } : null;
    },
    staleTime: 60_000,
  });
  return { session: data ?? null, loading: isPending };
}
