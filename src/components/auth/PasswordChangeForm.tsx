import { Link } from "@tanstack/react-router";
import { Mail, Loader2, ArrowLeft } from "lucide-react";
import { useState, type FormEvent } from "react";
import { AuthField } from "./AuthField";
import { AuthLayout } from "./AuthLayout";
import { FormAlert } from "./FormAlert";
import { Button } from "@/components/ui/button";
import { validateEmail } from "@/lib/auth-validation";
import { requestPasswordChange } from "@/lib/password-recovery";
export function PasswordChangeForm({ recovery = false }: { recovery?: boolean }) {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (validateEmail(email) || busy) return;
    setBusy(true);
    setError("");
    setSent(false);
    try {
      await requestPasswordChange(email);
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar o link. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthLayout
      mode="password"
      title={recovery ? "Recupere sua conta" : "Troque sua senha"}
      subtitle="Informe o e-mail da sua conta para receber um link seguro e definir uma nova senha."
    >
      <form noValidate onSubmit={submit} className="space-y-4 short:space-y-3">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        {sent && (
          <FormAlert tone="success">
            Solicitação recebida. Se o e-mail estiver cadastrado, você receberá um link para definir
            sua nova senha. Confira também a caixa de spam.
          </FormAlert>
        )}
        <AuthField
          label="E-mail"
          icon={Mail}
          type="email"
          name="email"
          required
          autoComplete="email"
          inputMode="email"
          maxLength={255}
          placeholder="Digite o e-mail da sua conta"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setSent(false);
          }}
          onBlur={() => setTouched(true)}
          error={touched ? validateEmail(email) : null}
        />
        <Button type="submit" variant="race" size="auth" disabled={busy} aria-busy={busy}>
          {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
          {busy ? "Enviando..." : "Enviar link para trocar senha"}
        </Button>
      </form>
      <div className="mt-6 border-t border-border pt-4 short:mt-4 short:pt-3">
        <Link
          to="/login"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para o login
        </Link>
      </div>
    </AuthLayout>
  );
}
