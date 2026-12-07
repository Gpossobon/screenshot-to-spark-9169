import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2, Lock } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthField } from "@/components/auth/AuthField";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { FormAlert } from "@/components/auth/FormAlert";
import { PasswordRequirements } from "@/components/auth/PasswordRequirements";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/mt-api";
import { confirmPasswordChange } from "@/lib/password-recovery";
import { setApiToken } from "@/lib/api-client";
import { isPasswordValid } from "@/lib/auth-validation";

export const Route = createFileRoute("/reset-password")({
  validateSearch: (search: Record<string, unknown>) => ({
    oobCode: typeof search["oobCode"] === "string" ? search["oobCode"] : "",
  }),
  head: () => ({
    meta: [
      { title: "Nova senha | MouseTrap Car Race" },
      { name: "description", content: "Defina uma nova senha para sua conta MouseTrap Car Race." },
      { property: "og:title", content: "Nova senha | MouseTrap Car Race" },
      { property: "og:description", content: "Defina uma nova senha para sua conta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const { oobCode } = Route.useSearch();
  const ready = oobCode ? "ok" : "invalid";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const passwordOk = isPasswordValid(password);
  const confirmErr = !confirm
    ? "Confirme sua nova senha."
    : confirm !== password
      ? "As senhas não coincidem."
      : null;
  const valid = passwordOk && !confirmErr;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid || submitting) return;
    setSubmitting(true);
    setFormError("");
    try {
      await confirmPasswordChange(oobCode, password);
      setApiToken(null);
    } catch (error) {
      setSubmitting(false);
      setFormError(
        error instanceof ApiError
          ? error.message
          : "Não foi possível redefinir a senha. Tente novamente.",
      );
      return;
    }
    setSubmitting(false);
    navigate({ to: "/login", replace: true });
  }

  return (
    <AuthLayout
      mode="none"
      title="Crie uma nova senha"
      subtitle="Escolha uma senha nova para voltar à pista."
    >
      {ready === "invalid" && (
        <div className="space-y-4 short:space-y-3">
          <FormAlert tone="error">
            Este link de recuperação é inválido ou expirou. Solicite um novo link.
          </FormAlert>
          <Button asChild variant="race" size="auth">
            <Link to="/recuperar-senha">Solicitar novo link</Link>
          </Button>
        </div>
      )}

      {ready === "ok" && (
        <form noValidate onSubmit={handleSubmit} className="space-y-4 short:space-y-3">
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <AuthField
            label="Nova senha"
            icon={Lock}
            name="new-password"
            autoComplete="new-password"
            placeholder="Digite a nova senha"
            required
            revealable
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={touched && !passwordOk ? "A senha ainda não atende aos requisitos." : null}
            hint={<PasswordRequirements value={password} />}
          />
          <AuthField
            label="Confirmar nova senha"
            icon={Lock}
            name="confirm-password"
            autoComplete="new-password"
            placeholder="Digite a nova senha novamente"
            required
            revealable
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            error={touched || confirm ? confirmErr : null}
          />
          <Button
            type="submit"
            variant="race"
            size="auth"
            disabled={!valid || submitting}
            aria-busy={submitting}
          >
            {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
            {submitting ? "Salvando..." : "Salvar nova senha"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
