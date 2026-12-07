import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { PortalLayout, PortalSection } from "./PortalLayout";
import { ApiError } from "@/lib/mt-api";
export function ApiPageError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const unauthorized = error instanceof ApiError && error.status === 401;
  return (
    <PortalLayout>
      <PortalSection>
        <h1 className="font-headline text-3xl">
          {unauthorized ? "Entre para continuar" : "Não foi possível carregar"}
        </h1>
        <p className="mt-4 text-muted-foreground">
          {unauthorized
            ? "Faça login para consultar os dados da competição."
            : error instanceof Error
              ? error.message
              : "Tente novamente em instantes."}
        </p>
        <div className="mt-6 flex gap-3">
          <Button asChild>
            <Link to="/login">Login administrativo</Link>
          </Button>
          <Button
            variant="outline"
            onClick={async () => {
              await router.invalidate();
              reset();
            }}
          >
            Tentar novamente
          </Button>
        </div>
      </PortalSection>
    </PortalLayout>
  );
}
export function ApiNotFound() {
  return (
    <PortalLayout>
      <PortalSection>
        <h1 className="font-headline text-3xl">Registro não encontrado</h1>
        <Link to="/" className="mt-4 inline-block text-primary underline">
          Voltar ao início
        </Link>
      </PortalSection>
    </PortalLayout>
  );
}
