import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Mail, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/hooks/use-auth-session";
import { sendVerificationEmail } from "@/lib/firebase-auth";
import { translateAuthError } from "@/lib/auth-validation";
import { portalHead } from "@/lib/portal-head";

export const Route = createFileRoute("/verificar-email")({
  head: () => portalHead("Confirmar e-mail", "Confirme o e-mail da sua conta MouseTrap Car Race."),
  component: VerifyEmail,
});

function VerifyEmail() {
  const { session } = useAuthSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!session || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await sendVerificationEmail();
      setMessage("Solicitação enviada. Confira seu e-mail.");
    } catch (e) {
      setError(translateAuthError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout mode="none" title="Confirme seu e-mail" subtitle="MouseTrap Car Race">
      <form onSubmit={submit} className="space-y-4">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        {message && <FormAlert tone="success">{message}</FormAlert>}
        {session ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Mail aria-hidden="true" className="size-4" /> {session.user.email}
          </p>
        ) : (
          <FormAlert tone="error">
            Entre na sua conta para solicitar a confirmação do e-mail.
          </FormAlert>
        )}
        <Button type="submit" size="auth" disabled={busy || !session}>
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          Reenviar confirmação
        </Button>
      </form>
    </AuthLayout>
  );
}
