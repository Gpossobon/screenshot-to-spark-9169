import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Mail, Lock, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthField } from "@/components/auth/AuthField";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/button";
import { apiJson } from "@/lib/mt-api";
import { validateEmail } from "@/lib/auth-validation";
import { portalHead } from "@/lib/portal-head";
export const Route = createFileRoute("/verificar-email")({
  head: () =>
    portalHead(
      "Confirmar e-mail",
      "Solicite o e-mail de verificação da sua conta MouseTrap Car Race.",
    ),
  component: VerifyEmail,
});
function VerifyEmail() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (validateEmail(email) || !password || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await apiJson("/auth/verification-email", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      setPassword("");
      setMessage("Solicitação enviada. Confira seu e-mail.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar agora.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout mode="none" title="Confirme seu e-mail" subtitle="MouseTrap Car Race">
      <form onSubmit={submit} className="space-y-4">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        {message && <FormAlert tone="success">{message}</FormAlert>}
        <AuthField
          label="E-mail"
          icon={Mail}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <AuthField
          label="Senha"
          icon={Lock}
          revealable
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" size="auth" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}Reenviar confirmação
        </Button>
      </form>
    </AuthLayout>
  );
}
