import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getCurrentUser } from "@/lib/firebase-auth";

// Signed-in area. The session lives in the browser, so this gate runs client-side
// only; signed-out visitors go to the administrative login.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const user = await getCurrentUser();
    if (!user) throw redirect({ to: "/login", replace: true });
    if (!user.emailVerified) throw redirect({ to: "/verificar-email", replace: true });
    return { user };
  },
  component: () => <Outlet />,
});
