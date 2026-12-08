import { Link, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/hooks/use-auth-session";
import { isAdminQueryOptions } from "@/lib/captain-requests";

const actions = [
  { matches: (path: string) => path === "/evento", catalog: "eventos", label: "Editar evento e horários" },
  { matches: (path: string) => path.startsWith("/equipes"), catalog: "equipes", label: "Editar equipes" },
  { matches: (path: string) => path === "/classificacao" || path === "/resultados", catalog: "largadas", label: "Editar classificação e resultados" },
  { matches: (path: string) => path.startsWith("/noticias"), catalog: "noticias", label: "Editar notícias" },
] as const;

export function PortalAdminActions() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const action = actions.find((item) => item.matches(pathname));
  const { session } = useAuthSession();
  const userId = session?.user.id ?? "";
  const { data: isAdmin } = useQuery({ ...isAdminQueryOptions(userId), enabled: !!userId && !!action });

  if (!action || !isAdmin) return null;

  return (
    <div className="border-b border-border bg-brand-soft/50 px-4 py-2.5 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl justify-end">
        <Button asChild size="sm" variant="outline" className="border-brand/40 bg-background">
          <Link to="/gestao" search={{ catalog: action.catalog }}>
            <Pencil aria-hidden="true" /> {action.label}
          </Link>
        </Button>
      </div>
    </div>
  );
}
