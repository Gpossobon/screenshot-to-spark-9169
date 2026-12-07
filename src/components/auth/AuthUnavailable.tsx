import { Link } from "@tanstack/react-router";
import { AuthLayout } from "./AuthLayout";
import { FormAlert } from "./FormAlert";
import { Button } from "@/components/ui/button";

export function AuthUnavailable({ title, message }: { title: string; message: string }) {
  return (
    <AuthLayout mode="none" title={title} subtitle="MouseTrap Car Race">
      <FormAlert tone="error">{message}</FormAlert>
      <Button asChild variant="race" size="auth" className="mt-6">
        <Link to="/login">Voltar para o login</Link>
      </Button>
    </AuthLayout>
  );
}