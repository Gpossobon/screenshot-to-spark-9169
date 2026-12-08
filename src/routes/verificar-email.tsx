import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Lock, Mail, Loader2 } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthField } from "@/components/auth/AuthField";
import { FormAlert } from "@/components/auth/FormAlert";
import { Button } from "@/components/ui/button";
import { useAuthSession } from "@/hooks/use-auth-session";
import { confirmEmailVerification } from "@/lib/email-verification";
import { sendVerificationEmail } from "@/lib/firebase-auth";
import { translateAuthError } from "@/lib/auth-validation";
import { portalHead } from "@/lib/portal-head";

export const Route = createFileRoute("/verificar-email")({
  validateSearch: (search: Record<string, unknown>) => ({
    mode: typeof search["mode"] === "string" ? search["mode"] : "",
    oobCode: typeof search["oobCode"] === "string" ? search["oobCode"] : "",
  }),
  head: () => portalHead("Confirmar e-mail", "Confirme o e-mail da sua conta MouseTrap Car Race."),
  component: VerifyEmail,
});

function VerifyEmail() {
  const { mode, oobCode } = Route.useSearch();
  const { session, error: sessionError } = useAuthSession();
  const [verification, setVerification] = useState<"pending" | "success" | "error" | null>(
    oobCode ? "pending" : null,
  );
  const [verificationError, setVerificationError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const submittedCode = useRef("");

  useEffect(() => {
    if (!oobCode || submittedCode.current === oobCode) return;
    submittedCode.current = oobCode;
    if (mode !== "verifyEmail") {
      setVerification("error");
      setVerificationError("Este link não é de confirmação de e-mail.");
      return;
    }

    confirmEmailVerification(oobCode).then(
      () => setVerification("success"),
      (cause: unknown) => {
        setVerification("error");
        setVerificationError(translateAuthError(cause));
      },
    );
  }, [mode, oobCode]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!session || !password || busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await sendVerificationEmail(session.user.email, password);
      setMessage("Solicitação enviada. Confira seu e-mail.");
      setPassword("");
    } catch (e) {
      setError(translateAuthError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout mode="none" title="Confirme seu e-mail" subtitle="MouseTrap Car Race">
      {verification === "pending" && (
        <FormAlert tone="success">Confirmando seu e-mail...</FormAlert>
      )}
      {verification === "success" && (
        <div className="space-y-4">
          <FormAlert tone="success">
            E-mail confirmado pela API. Saia e entre novamente para atualizar sua sessão.
          </FormAlert>
          <Button asChild size="auth" variant="race">
            <Link to="/login">Ir para o login</Link>
          </Button>
        </div>
      )}
      {verification === "error" && <FormAlert tone="error">{verificationError}</FormAlert>}
      {verification !== "success" && (
        <form onSubmit={submit} className="space-y-4">
          {sessionError && <FormAlert tone="error">{translateAuthError(sessionError)}</FormAlert>}
          {error && <FormAlert tone="error">{error}</FormAlert>}
          {message && <FormAlert tone="success">{message}</FormAlert>}
          {session ? (
            <>
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail aria-hidden="true" className="size-4" /> {session.user.email}
              </p>
              <AuthField
                label="Senha"
                icon={Lock}
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Digite sua senha para confirmar"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </>
          ) : !sessionError ? (
            <FormAlert tone="error">
              Entre na sua conta para solicitar a confirmação do e-mail.
            </FormAlert>
          ) : null}
          <Button type="submit" size="auth" disabled={busy || !session || !password}>
            {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
            Reenviar confirmação
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
